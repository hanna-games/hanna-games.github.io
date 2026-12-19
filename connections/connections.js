const COLORS = ["#f9df6d", "#a0c35a", "#b0c4ef", "#ba81c5"]; // yellow, green, blue, purple

const boardEl = document.getElementById("board");
const solvedEl = document.getElementById("solved");
const msgEl = document.getElementById("msg");
const dotsEl = document.getElementById("dots");
const submitBtn = document.getElementById("submit");

// Each tile remembers which group it belongs to, so duplicate words still work
let tiles = GROUPS.flatMap((g, group) => g.words.map((word, i) => ({ word, group, id: group * 4 + i })));
let selected = new Set();
let mistakesLeft = MISTAKES_ALLOWED;
const pastGuesses = new Set();
let over = false;

function shuffleArray(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Drawing ----------
function drawBoard() {
  boardEl.innerHTML = "";
  for (const tile of tiles) {
    const btn = document.createElement("button");
    btn.className = "tile" + (selected.has(tile) ? " selected" : "");
    btn.textContent = tile.word;
    btn.disabled = over;
    btn.onclick = () => {
      if (selected.has(tile)) selected.delete(tile);
      else if (selected.size < 4) selected.add(tile);
      msgEl.textContent = "";
      drawBoard();
    };
    tile.el = btn;
    boardEl.appendChild(btn);
  }
  submitBtn.disabled = over || selected.size !== 4;
  dotsEl.innerHTML = "<span class='dot'></span>".repeat(mistakesLeft);
}

function showGroup(group) {
  const div = document.createElement("div");
  div.className = "group";
  div.style.background = COLORS[group];
  div.innerHTML = `<b>${GROUPS[group].name}</b><span>${GROUPS[group].words.join(", ")}</span>`;
  solvedEl.appendChild(div);
}

// ---------- Buttons ----------
document.getElementById("shuffle").onclick = () => {
  shuffleArray(tiles);
  drawBoard();
};

document.getElementById("deselect").onclick = () => {
  selected.clear();
  msgEl.textContent = "";
  drawBoard();
};

submitBtn.onclick = () => {
  const picks = [...selected];
  const key = picks.map((t) => t.id).sort((a, b) => a - b).join();
  if (pastGuesses.has(key)) {
    msgEl.textContent = "Already guessed!";
    return;
  }
  pastGuesses.add(key);

  // Most of the picks that share one group
  const counts = [0, 0, 0, 0];
  picks.forEach((t) => counts[t.group]++);
  const best = Math.max(...counts);

  if (best === 4) {
    const group = picks[0].group;
    tiles = tiles.filter((t) => t.group !== group);
    selected.clear();
    showGroup(group);
    msgEl.textContent = tiles.length ? "" : "Huzzah!";
    if (!tiles.length) over = true;
    drawBoard();
    return;
  }

  // Wrong: shake the picked tiles and lose a mistake
  mistakesLeft--;
  picks.forEach((t) =>
    t.el.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
      { duration: 300 }
    )
  );
  msgEl.textContent = best === 3 ? "One away..." : "";

  if (mistakesLeft === 0) {
    // Out of mistakes: lock the board (answers stay hidden)
    over = true;
    msgEl.textContent = "Next time!";
    selected.clear();
  }
  setTimeout(drawBoard, 300); // let the shake finish first
};

// ---------- Start ----------
shuffleArray(tiles);
drawBoard();
