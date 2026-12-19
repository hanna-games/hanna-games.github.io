const img = document.getElementById("photo");
const missing = document.getElementById("missing");
const count = document.getElementById("count");
const form = document.getElementById("guess-form");
const input = document.getElementById("guess");
const msg = document.getElementById("msg");
const skipBtn = document.getElementById("skip");
const nextBtn = document.getElementById("next");

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
let i = 0;

// If a photo file isn't there yet, show a grey placeholder box instead
img.onerror = () => {
  img.hidden = true;
  missing.hidden = false;
};
img.onload = () => {
  img.hidden = false;
  missing.hidden = true;
};

function show() {
  img.src = PHOTOS[i].image;
  count.textContent = `${i + 1} of ${PHOTOS.length}`;
  if (i + 1 < PHOTOS.length) new Image().src = PHOTOS[i + 1].image; // preload the next one
}

// Swap between "guessing" (box + Skip) and "got it" (Next button)
function guessing(on) {
  form.hidden = !on;
  skipBtn.hidden = !on;
  nextBtn.hidden = on;
}

function next() {
  input.value = "";
  msg.textContent = "";
  if (i + 1 === PHOTOS.length) {
    guessing(false);
    nextBtn.hidden = true;
    msg.textContent = "Huzzah! You got them all!";
    msg.className = "msg good";
    return;
  }
  i++;
  show();
  guessing(true);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const guess = norm(input.value);
  if (!guess) return;

  if (PHOTOS[i].answers.some((a) => guess.includes(norm(a)))) {
    msg.textContent = "Correct!";
    msg.className = "msg good";
    input.blur(); // put the phone keyboard away
    nextBtn.textContent = i + 1 === PHOTOS.length ? "Finish" : "Next";
    guessing(false);
  } else {
    msg.textContent = "Not quite!";
    msg.className = "msg";
    input.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }],
      { duration: 250 }
    );
  }
});

skipBtn.onclick = next;
nextBtn.onclick = next;

show();
