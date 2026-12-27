const listEl = document.getElementById("list");
const form = document.getElementById("guess-form");
const input = document.getElementById("guess");
const msg = document.getElementById("msg");

const SHUFFLE_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`;

// Random order of the letters that isn't the same as `avoid` (or the answer)
function scramble(letters, avoid) {
  if (new Set(letters).size < 2) return letters.slice();
  let out;
  do {
    out = letters.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  } while (out.join("") === avoid.join(""));
  return out;
}

// Put the tiles in a new order with a hop-and-slide animation
function reorder(row, newTiles) {
  const before = new Map([...row.children].map((t) => [t, t.getBoundingClientRect()]));
  row.append(...newTiles);
  newTiles.forEach((tile, i) => {
    const from = before.get(tile);
    const to = tile.getBoundingClientRect();
    const dx = from.left - to.left;
    tile.animate(
      [
        { transform: `translate(${dx}px, 0)` },
        { transform: `translate(${dx / 2}px, -18px) rotate(${dx > 0 ? -12 : 12}deg)`, offset: 0.5 },
        { transform: "none" },
      ],
      { duration: 450, delay: i * 25, easing: "ease-in-out", fill: "backwards" }
    );
  });
}

// ---------- Build one card per word ----------
const cards = WORDS.map(({ word, hint }) => {
  const answer = word.toUpperCase().replace(/[^A-Z]/g, "");
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
    <div class="row">
      <button class="icon-btn shuffle" aria-label="Shuffle letters">${SHUFFLE_ICON}</button>
      <div class="tiles"></div>
      <button class="icon-btn hint" aria-label="Show hint">?</button>
      <span class="check" aria-label="Solved">✓</span>
    </div>
    <p class="hint-text" hidden>${hint}</p>`;
  listEl.appendChild(card);

  const row = card.querySelector(".tiles");
  row.style.setProperty("--n", answer.length); // lets the CSS size letters to fit
  for (const letter of scramble([...answer], [...answer])) {
    const tile = document.createElement("span");
    tile.className = "tile";
    tile.textContent = letter;
    row.appendChild(tile);
  }

  card.querySelector(".shuffle").onclick = () => {
    const tiles = [...row.children];
    const letters = tiles.map((t) => t.textContent);
    const order = scramble(letters.map((_, i) => i), letters.map((_, i) => i));
    // Don't land on the answer by accident
    if (order.map((i) => letters[i]).join("") === answer) order.reverse();
    reorder(row, order.map((i) => tiles[i]));
  };

  card.querySelector(".hint").onclick = () => {
    card.querySelector(".hint-text").hidden = false;
  };

  return { answer, card, row, solved: false };
});

// ---------- Guessing ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const guess = input.value.toUpperCase().replace(/[^A-Z]/g, "");
  if (!guess) return;

  const hit = cards.find((c) => !c.solved && c.answer === guess);
  if (!hit) {
    msg.textContent = "Not quite!";
    msg.className = "msg";
    input.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }],
      { duration: 250 }
    );
    return;
  }

  hit.solved = true;
  input.value = "";

  // Slide the tiles into the right order, then grey the word out
  const pool = [...hit.row.children];
  const ordered = [...hit.answer].map((letter) => pool.splice(pool.findIndex((t) => t.textContent === letter), 1)[0]);
  reorder(hit.row, ordered);
  hit.card.classList.add("solved");
  hit.card.querySelectorAll("button").forEach((b) => (b.disabled = true));

  const left = cards.filter((c) => !c.solved).length;
  msg.textContent = left ? "" : "Huzzah! You got them all!";
  msg.className = "msg good";
  if (!left) {
    input.disabled = true;
    input.blur();
  }
});
