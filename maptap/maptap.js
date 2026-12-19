// ---------- Setup ----------
const map = L.map("map", { worldCopyJump: true, minZoom: 2 }).setView([30, 0], 2);

// Map tiles without labels, so place names aren't given away.
// Stadia Maps needs no API key: it allows localhost automatically, and
// allows the live site once the domain is added in the Stadia dashboard.
L.tileLayer("https://tiles.stadiamaps.com/tiles/stamen_terrain_background/{z}/{x}/{y}{r}.png", {
  attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://stamen.com/">Stamen Design</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 18,
}).addTo(map);

const layer = L.layerGroup().addTo(map); // holds markers + line for the current round
const $ = (id) => document.getElementById(id);

let round = 0;
let total = 0;
let guessed = false;

// ---------- Game flow ----------
function startRound() {
  guessed = false;
  layer.clearLayers();
  $("result").hidden = true;
  $("round").textContent = `Round ${round + 1} of ${PLACES.length}`;
  $("prompt").textContent = PLACES[round].name;
  map.flyTo([30, 0], 2, { duration: 1.5 });
}

// ---------- Press and hold to lock in a guess ----------
const HOLD_MS = 1000;
const HOLD_MOVE_PX = 10; // moving more than this cancels (they're dragging the map)
const pointers = new Set();
let hold = null; // { timer, marker, x, y }

const mapEl = map.getContainer();
mapEl.addEventListener("pointerdown", (e) => {
  pointers.add(e.pointerId);
  if (guessed || pointers.size > 1 || e.button !== 0) return cancelHold(); // ignore pinches

  const latlng = map.mouseEventToLatLng(e);
  const marker = L.marker(latlng, {
    icon: L.divIcon({ className: "", html: '<div class="hold-ring"></div>', iconSize: [70, 70] }),
    interactive: false,
  }).addTo(map);
  hold = {
    x: e.clientX,
    y: e.clientY,
    marker,
    timer: setTimeout(() => {
      cancelHold();
      makeGuess(latlng);
    }, HOLD_MS),
  };
}, true);

mapEl.addEventListener("pointermove", (e) => {
  if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > HOLD_MOVE_PX) cancelHold();
}, true);

for (const type of ["pointerup", "pointercancel"]) {
  window.addEventListener(type, (e) => {
    pointers.delete(e.pointerId);
    cancelHold();
  });
}
mapEl.addEventListener("pointerleave", cancelHold);

mapEl.addEventListener("contextmenu", (e) => e.preventDefault()); // no long-press menu

function cancelHold() {
  if (!hold) return;
  clearTimeout(hold.timer);
  hold.marker.remove();
  hold = null;
}

function makeGuess(latlng) {
  if (guessed) return;
  guessed = true;

  const place = PLACES[round];
  const answer = L.latLng(place.lat, place.lng);
  const km = latlng.wrap().distanceTo(answer) / 1000;
  const base = Math.round(100 * Math.exp(-Math.pow(km / SCORE_DISTANCE_KM, 1.5)));
  const mult = place.multiplier || 1;
  const score = base * mult;
  total += score;

  // Curved shortest-route line from the guess to the answer
  const path = greatCircle(latlng, answer);
  L.polyline(path, { color: "#121212", weight: 3, dashArray: "6 6" }).addTo(layer);
  L.circleMarker(latlng, { radius: 7, color: "#fff", weight: 2, fillColor: "#e05252", fillOpacity: 1 }).addTo(layer);
  L.circleMarker(path[path.length - 1], { radius: 8, color: "#fff", weight: 2, fillColor: "#2e9e4f", fillOpacity: 1 }).addTo(layer);

  // Keep the line in the top part of the map, above the result card
  map.flyToBounds(L.latLngBounds(path), {
    paddingTopLeft: [40, 30],
    paddingBottomRight: [40, map.getSize().y * 0.55],
    maxZoom: 8,
    duration: 2, // seconds; bigger = slower
  });

  showResult(place, base, mult, score, km);
}

function showResult(place, base, mult, score, km) {
  const photos = $("result-photos");
  photos.innerHTML = "";
  for (const src of place.images || []) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = place.name;
    photos.appendChild(img);
  }
  photos.hidden = !photos.children.length;
  $("result-score").textContent = `${base} / 100`;
  $("result-distance").textContent = `${Math.round(km).toLocaleString()} km away`;
  $("result-message").textContent = place.message;
  $("next-btn").textContent = round === PLACES.length - 1 ? "See final score" : "Next";
  $("result").hidden = false;
}

$("next-btn").onclick = () => {
  round++;
  if (round < PLACES.length) return startRound();

  $("result").hidden = true;
  const max = PLACES.reduce((sum, p) => sum + 100 * (p.multiplier || 1), 0);
  $("final-score").textContent = `${total} / ${max}`;
  $("final").hidden = false;
};

$("again-btn").onclick = () => {
  round = 0;
  total = 0;
  $("final").hidden = true;
  startRound();
};

// ---------- Great-circle (shortest route) line ----------
function greatCircle(a, b, steps = 64) {
  const rad = Math.PI / 180;
  const lat1 = a.lat * rad, lon1 = a.lng * rad;
  const lat2 = b.lat * rad, lon2 = b.lng * rad;
  const d = a.wrap().distanceTo(b) / 6371008.8; // angle between points
  if (d < 1e-6) return [a, b];

  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    let lng = Math.atan2(y, x) / rad;
    // Keep the line continuous instead of jumping across the map edge
    if (pts.length) {
      const prev = pts[pts.length - 1][1];
      while (lng - prev > 180) lng -= 360;
      while (lng - prev < -180) lng += 360;
    } else {
      lng = a.lng; // start exactly where they clicked
    }
    pts.push([Math.atan2(z, Math.hypot(x, y)) / rad, lng]);
  }
  return pts;
}

startRound();
