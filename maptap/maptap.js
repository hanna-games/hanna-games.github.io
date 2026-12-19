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
  $("prompt").textContent = `Where is ${PLACES[round].name}?`;
  map.setView([30, 0], 2);
}

map.on("click", (e) => {
  if (guessed) return;
  guessed = true;

  const place = PLACES[round];
  const answer = L.latLng(place.lat, place.lng);
  const km = e.latlng.wrap().distanceTo(answer) / 1000;
  const score = Math.round(100 * Math.exp(-km / SCORE_DISTANCE_KM));
  total += score;

  // Curved shortest-route line from the guess to the answer
  const path = greatCircle(e.latlng, answer);
  L.polyline(path, { color: "#121212", weight: 3, dashArray: "6 6" }).addTo(layer);
  L.circleMarker(e.latlng, { radius: 7, color: "#fff", weight: 2, fillColor: "#e05252", fillOpacity: 1 }).addTo(layer);
  L.circleMarker(path[path.length - 1], { radius: 8, color: "#fff", weight: 2, fillColor: "#2e9e4f", fillOpacity: 1 }).addTo(layer);

  // Leave room at the bottom for the result card
  map.fitBounds(L.latLngBounds(path), {
    paddingTopLeft: [40, 40],
    paddingBottomRight: [40, $("result").offsetHeight || 260],
    maxZoom: 8,
  });

  showResult(place, score, km);
});

function showResult(place, score, km) {
  $("result-img").hidden = !place.image;
  $("result-img").src = place.image;
  $("result-score").textContent = `${score} / 100`;
  $("result-distance").textContent = `${Math.round(km).toLocaleString()} km away`;
  $("result-message").textContent = place.message;
  $("next-btn").textContent = round === PLACES.length - 1 ? "See final score" : "Next";
  $("result").hidden = false;
}

$("next-btn").onclick = () => {
  round++;
  if (round < PLACES.length) return startRound();

  $("result").hidden = true;
  $("final-score").textContent = `${total} / ${PLACES.length * 100}`;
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
