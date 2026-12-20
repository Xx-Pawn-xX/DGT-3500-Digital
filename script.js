
const whiteClock = document.getElementById("whiteClock");
const blackClock = document.getElementById("blackClock");

const whiteTimeEl = document.getElementById("whiteTime");
const blackTimeEl = document.getElementById("blackTime");

const whiteHint = document.getElementById("whiteHint");
const blackHint = document.getElementById("blackHint");

const statusEl = document.getElementById("status");
const statusDot = document.getElementById("statusDot");
const timeControlLabel = document.getElementById("timeControlLabel");

const pauseBtn = document.getElementById("pauseBtn");
const pauseText = document.getElementById("pauseText");
const pauseIcon = document.getElementById("pauseIcon");
const resetBtn = document.getElementById("resetBtn");

const preset = document.getElementById("preset");
const customSettings = document.getElementById("customSettings");
const minutesInput = document.getElementById("minutes");
const incrementInput = document.getElementById("increment");
const applySettings = document.getElementById("applySettings");

let initialTime = 300;
let increment = 0;

let whiteTime = initialTime;
let blackTime = initialTime;

let activePlayer = null;
let running = false;
let paused = false;
let gameOver = false;

let lastFrame = null;
let animationId = null;

function formatTime(seconds) {
  seconds = Math.max(0, seconds);

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  if (seconds < 10) {
    const decimal = Math.floor((seconds % 1) * 10);
    return `${minutes}:${String(remaining).padStart(2, "0")}.${decimal}`;
  }

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function render() {
  whiteTimeEl.textContent = formatTime(whiteTime);
  blackTimeEl.textContent = formatTime(blackTime);

  whiteClock.classList.toggle(
    "active",
    running && activePlayer === "white"
  );

  blackClock.classList.toggle(
    "active",
    running && activePlayer === "black"
  );

  whiteClock.classList.toggle(
    "flagged",
    whiteTime <= 0
  );

  blackClock.classList.toggle(
    "flagged",
    blackTime <= 0
  );

  whiteHint.textContent =
    whiteTime <= 0
      ? "TIME EXPIRED"
      : running && activePlayer === "white"
        ? "YOUR TURN"
        : "WHITE";

  blackHint.textContent =
    blackTime <= 0
      ? "TIME EXPIRED"
      : running && activePlayer === "black"
        ? "YOUR TURN"
        : "BLACK";

  if (gameOver) {
    statusEl.textContent =
      whiteTime <= 0 ? "BLACK WINS" : "WHITE WINS";
  } else if (paused) {
    statusEl.textContent = "PAUSED";
  } else if (running) {
    statusEl.textContent =
      activePlayer === "white" ? "WHITE TO MOVE" : "BLACK TO MOVE";
  } else {
    statusEl.textContent = "READY";
  }

  statusDot.classList.toggle("running", running && !paused);

  pauseIcon.textContent = paused ? "▶" : "Ⅱ";
  pauseText.textContent = paused ? "RESUME" : "PAUSE";

  timeControlLabel.textContent =
    `${initialTime / 60} MIN · +${increment} SEC`;
}

function tick(timestamp) {
  if (!running || paused || gameOver) {
    return;
  }

  if (lastFrame === null) {
    lastFrame = timestamp;
  }

  const elapsed = (timestamp - lastFrame) / 1000;
  lastFrame = timestamp;

  if (activePlayer === "white") {
    whiteTime -= elapsed;
  } else {
    blackTime -= elapsed;
  }

  if (whiteTime <= 0) {
    whiteTime = 0;
    gameOver = true;
    running = false;
  }

  if (blackTime <= 0) {
    blackTime = 0;
    gameOver = true;
    running = false;
  }

  render();

  if (running) {
    animationId = requestAnimationFrame(tick);
  }
}

function startClock(player) {
  if (gameOver) return;

  activePlayer = player;
  running = true;
  paused = false;
  lastFrame = null;

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(tick);

  render();
}

function switchClock(player) {
  if (gameOver) return;

  // First press starts the selected player's clock.
  if (!running && !paused) {
    startClock(player);
    return;
  }

  // While running, only the player whose clock is
  // active can press to hand over the turn.
  if (paused || activePlayer !== player) return;

  // Fischer increment is awarded after the move.
  if (player === "white") {
    whiteTime += increment;
  } else {
    blackTime += increment;
  }

  activePlayer = player === "white" ? "black" : "white";

  lastFrame = null;

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(tick);

  render();
}

whiteClock.addEventListener("click", () => {
  switchClock("white");
});

blackClock.addEventListener("click", () => {
  switchClock("black");
});

pauseBtn.addEventListener("click", () => {
  if (gameOver) return;

  if (!running && !paused) return;

  paused = !paused;

  if (paused) {
    running = true;
    cancelAnimationFrame(animationId);
  } else {
    lastFrame = null;
    animationId = requestAnimationFrame(tick);
  }

  render();
});

function resetClock() {
  cancelAnimationFrame(animationId);

  whiteTime = initialTime;
  blackTime = initialTime;

  activePlayer = null;
  running = false;
  paused = false;
  gameOver = false;

  lastFrame = null;

  render();
}

resetBtn.addEventListener("click", resetClock);

preset.addEventListener("change", () => {
  if (preset.value === "custom") {
    customSettings.classList.add("visible");
    return;
  }

  customSettings.classList.remove("visible");

  const [minutes, seconds] = preset.value.split(",").map(Number);

  initialTime = minutes * 60;
  increment = seconds;

  resetClock();
});

applySettings.addEventListener("click", () => {
  const minutes = Number(minutesInput.value);
  const seconds = Number(incrementInput.value);

  if (
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds) ||
    minutes < 1 ||
    minutes > 180 ||
    seconds < 0 ||
    seconds > 60
  ) {
    return;
  }

  initialTime = minutes * 60;
  increment = seconds;

  resetClock();
});

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;

  // Don't intercept space while editing a setting.
  if (
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLSelectElement
  ) {
    return;
  }

  event.preventDefault();

  if (gameOver) return;

  if (!running && !paused) {
    // White starts by default.
    startClock("white");
  } else if (!paused && activePlayer) {
    switchClock(activePlayer);
  }
});

render();
