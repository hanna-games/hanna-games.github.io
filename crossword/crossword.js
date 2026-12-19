const gridEl = document.getElementById("grid");
const rows = GRID.length;
const cols = GRID[0].length;
const isOpen = (r, c) => r >= 0 && c >= 0 && r < rows && c < cols && GRID[r][c] !== ".";

const cells = [];                    // cells[r][c] = { box, input, r, c } or null
const words = { across: {}, down: {} }; // number -> [[r, c], ...]
let dir = "across";
let cur = null;
let solved = false;

// ---------- Build the grid and number the squares ----------
let num = 0;
for (let r = 0; r < rows; r++) {
  cells.push([]);
  for (let c = 0; c < cols; c++) {
    const box = document.createElement("div");
    box.className = "cell";
    gridEl.appendChild(box);
    if (!isOpen(r, c)) {
      box.classList.add("block");
      cells[r].push(null);
      continue;
    }

    const startsAcross = !isOpen(r, c - 1) && isOpen(r, c + 1);
    const startsDown = !isOpen(r - 1, c) && isOpen(r + 1, c);
    if (startsAcross || startsDown) {
      num++;
      box.insertAdjacentHTML("beforeend", `<span class="num">${num}</span>`);
      if (startsAcross) words.across[num] = collect(r, c, 0, 1);
      if (startsDown) words.down[num] = collect(r, c, 1, 0);
    }

    const input = document.createElement("input");
    input.maxLength = 2;
    input.autocomplete = "off";
    input.autocapitalize = "characters";
    input.spellcheck = false;
    input.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}`);
    box.appendChild(input);
    cells[r].push({ box, input, r, c });
  }
}

function collect(r, c, dr, dc) {
  const out = [];
  for (; isOpen(r, c); r += dr, c += dc) out.push([r, c]);
  return out;
}

// ---------- Clue lists ----------
for (const d of ["across", "down"]) {
  const ol = document.getElementById(d);
  for (const n of Object.keys(words[d])) {
    const li = document.createElement("li");
    li.dataset.key = d + n;
    li.innerHTML = `<b>${n}</b> ${CLUES[d][n] || ""}`;
    li.onclick = () => {
      dir = d;
      focusCell(...words[d][n][0]);
    };
    ol.appendChild(li);
  }
}

// ---------- Selection + highlighting ----------
function wordAt(r, c, d) {
  for (const [n, w] of Object.entries(words[d])) {
    if (w.some(([a, b]) => a === r && b === c)) return [n, w];
  }
  return null;
}

function highlight() {
  document.querySelectorAll(".cell").forEach((b) => b.classList.remove("word", "cur"));
  document.querySelectorAll(".clues li").forEach((li) => li.classList.remove("on"));
  if (!cur) return;

  if (!wordAt(cur.r, cur.c, dir)) dir = dir === "across" ? "down" : "across";
  const [n, w] = wordAt(cur.r, cur.c, dir);
  w.forEach(([r, c]) => cells[r][c].box.classList.add("word"));
  cur.box.classList.add("cur");

  document.querySelector(`[data-key="${dir}${n}"]`).classList.add("on");
  document.getElementById("clue-num").textContent = n + (dir === "across" ? "A" : "D");
  document.getElementById("clue-text").textContent = CLUES[dir][n] || "";
}

function focusCell(r, c) {
  if (isOpen(r, c)) cells[r][c].input.focus();
}

// Move forward/back within the current direction
function step(delta) {
  const [dr, dc] = dir === "across" ? [0, delta] : [delta, 0];
  focusCell(cur.r + dr, cur.c + dc);
}

// Move to the next square, or on to the next clue at the end of a word
function advance() {
  const [, w] = wordAt(cur.r, cur.c, dir);
  const i = w.findIndex(([r, c]) => r === cur.r && c === cur.c);
  if (i < w.length - 1) step(1);
  else nextWord();
}

// All clues in order: across, then down
function clueList() {
  return [
    ...Object.entries(words.across).map(([n, w]) => ["across", n, w]),
    ...Object.entries(words.down).map(([n, w]) => ["down", n, w]),
  ];
}

// The clue `offset` away from the current one (wraps around)
function otherClue(offset) {
  const list = clueList();
  const [n] = wordAt(cur.r, cur.c, dir);
  const at = list.findIndex(([d, k]) => d === dir && k === n);
  return list[(at + offset + list.length) % list.length];
}

// Jump to the next clue, landing on its first empty square
function nextWord() {
  const [d, , w] = otherClue(1);
  const target = w.find(([r, c]) => !cells[r][c].input.value) || w[0];
  dir = d;
  focusCell(...target);
  highlight(); // in case the target square was already selected
}

// Jump back to the previous clue, landing on its last square
function prevWord() {
  const [d, , w] = otherClue(-1);
  dir = d;
  focusCell(...w[w.length - 1]);
  highlight();
}

// Tapping the clue bar flips direction
document.getElementById("clue-bar").onclick = () => {
  if (!cur) return;
  dir = dir === "across" ? "down" : "across";
  highlight();
  cur.input.focus();
};

// ---------- Typing ----------
function setLetter(cell, letter) {
  if (solved) return;
  cell.input.value = letter;
  check();
  if (letter && !solved) advance();
}

cells.flat().filter(Boolean).forEach((cell) => {
  const { input, r, c } = cell;

  input.addEventListener("focus", () => {
    cur = cell;
    highlight();
  });

  // Tapping the selected square again flips direction
  input.addEventListener("pointerdown", () => {
    if (cur === cell) {
      dir = dir === "across" ? "down" : "across";
      highlight();
    }
  });

  // Phones: letters arrive through "input"
  input.addEventListener("input", () => {
    const letter = input.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
    setLetter(cell, letter);
  });

  input.addEventListener("keydown", (e) => {
    const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (/^[a-z]$/i.test(e.key) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      setLetter(cell, e.key.toUpperCase());
    } else if (moves[e.key]) {
      e.preventDefault();
      const [dr, dc] = moves[e.key];
      dir = dr ? "down" : "across";
      if (isOpen(r + dr, c + dc)) focusCell(r + dr, c + dc);
      else highlight();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!solved) nextWord();
    } else if (e.key === "Backspace") {
      e.preventDefault();
      if (solved) return;
      if (input.value) {
        input.value = "";
      } else {
        // Empty square: go back one (to the previous clue at the start of a word) and erase it
        const [, w] = wordAt(r, c, dir);
        if (w[0][0] === r && w[0][1] === c) prevWord();
        else step(-1);
        cur.input.value = "";
      }
      check();
    }
  });
});

// ---------- Checking ----------
function check() {
  const all = cells.flat().filter(Boolean);
  const full = all.every(({ input }) => input.value);
  const right = all.every(({ input, r, c }) => input.value === GRID[r][c]);
  const msg = document.getElementById("msg");

  if (full && right) {
    solved = true;
    all.forEach(({ input, box }) => {
      input.readOnly = true;
      box.classList.add("solved");
    });
    document.activeElement.blur();
    msg.textContent = "Huzzah!";
    msg.className = "msg good";
  } else if (full) {
    msg.textContent = "Not quite — something's off.";
    msg.className = "msg";
  } else {
    msg.textContent = "";
  }
}

// Start on 1-Across
focusCell(...Object.values(words.across)[0][0]);
