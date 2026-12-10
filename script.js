// Сложно сосредоточиться — тема, таймер фокуса, намерение и чек-лист

const root = document.documentElement;
const themeButton = document.getElementById("theme-toggle");
const themeIcon = themeButton.querySelector(".theme-toggle__icon");
const themeText = themeButton.querySelector(".theme-toggle__text");

const THEME_KEY = "focus-theme";

function applyTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === "dark";
  themeButton.setAttribute("aria-pressed", String(isDark));
  themeIcon.textContent = isDark ? "☾" : "☀";
  themeText.textContent = isDark ? "тёмная" : "светлая";
}

function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "dark" || value === "light") return value;
  } catch {
    /* ignore */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

applyTheme(savedTheme());

themeButton.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* приватный режим */
  }
});

/* Таймер */

const MODES = {
  focus: { seconds: 25 * 60, label: "фокус", next: "short" },
  short: { seconds: 5 * 60, label: "короткая пауза", next: "focus" },
  long: { seconds: 15 * 60, label: "длинная пауза", next: "focus" },
};

const RING_LENGTH = 2 * Math.PI * 96;

const timeDisplay = document.getElementById("time-display");
const modeLabel = document.getElementById("mode-label");
const ringProgress = document.getElementById("ring-progress");
const startPause = document.getElementById("start-pause");
const resetButton = document.getElementById("reset");
const skipButton = document.getElementById("skip");
const sessionCount = document.getElementById("session-count");
const timerTip = document.getElementById("timer-card__tip") || document.getElementById("timer-tip");

let mode = "focus";
let total = MODES[mode].seconds;
let remaining = total;
let running = false;
let intervalId = null;
let sessions = Number(localStorage.getItem("focus-sessions") || 0) || 0;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateRing() {
  const progress = total === 0 ? 0 : remaining / total;
  ringProgress.style.strokeDashoffset = String(RING_LENGTH * (1 - progress));
}

function updateUi() {
  timeDisplay.textContent = formatTime(remaining);
  updateRing();
  startPause.textContent = running ? "Пауза" : remaining === total ? "Начать" : "Продолжить";
  modeLabel.textContent = MODES[mode].label;
  sessionCount.textContent = `сессий: ${sessions}`;

  document.querySelectorAll(".mode").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });

  document.title = running
    ? `${formatTime(remaining)} — ${MODES[mode].label}`
    : "Сложно сосредоточиться — таймер фокуса";
}

function stopTicker() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  running = false;
}

function finishInterval() {
  stopTicker();

  if (mode === "focus") {
    sessions += 1;
    try {
      localStorage.setItem("focus-sessions", String(sessions));
    } catch {
      /* ignore */
    }
    timerTip.textContent = "Интервал закрыт. Пять минут паузы — и снова в дело.";
  } else {
    timerTip.textContent = "Пауза закончилась. Возвращайтесь к одной задаче.";
  }

  mode = MODES[mode].next;
  total = MODES[mode].seconds;
  remaining = total;
  updateUi();
}

function tick() {
  remaining -= 1;

  if (remaining <= 0) {
    remaining = 0;
    updateUi();
    finishInterval();
    return;
  }

  updateUi();
}

function start() {
  if (running) return;
  running = true;
  intervalId = setInterval(tick, 1000);
  updateUi();
}

function pause() {
  stopTicker();
  updateUi();
}

function setMode(nextMode) {
  stopTicker();
  mode = nextMode;
  total = MODES[mode].seconds;
  remaining = total;
  updateUi();
}

startPause.addEventListener("click", () => {
  if (running) {
    pause();
  } else {
    start();
  }
});

resetButton.addEventListener("click", () => {
  stopTicker();
  remaining = total;
  updateUi();
});

skipButton.addEventListener("click", () => {
  if (mode === "focus") {
    sessions += 1;
    try {
      localStorage.setItem("focus-sessions", String(sessions));
    } catch {
      /* ignore */
    }
  }
  stopTicker();
  mode = MODES[mode].next;
  total = MODES[mode].seconds;
  remaining = total;
  updateUi();
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
  event.preventDefault();
  running ? pause() : start();
});

updateUi();

/* Намерение */

const intentionForm = document.getElementById("intention-form");
const intentionInput = document.getElementById("intention");
const intentionHint = document.getElementById("intention-hint");
const INTENTION_KEY = "focus-intention";

try {
  intentionInput.value = localStorage.getItem(INTENTION_KEY) || "";
} catch {
  /* ignore */
}

intentionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = intentionInput.value.trim();

  if (value.length < 2) {
    intentionHint.textContent = "Опишите задачу хотя бы двумя словами.";
    return;
  }

  try {
    localStorage.setItem(INTENTION_KEY, value);
  } catch {
    /* ignore */
  }

  intentionHint.textContent = `Задача на интервал: ${value}`;
});

/* Чек-лист */

const checklist = document.getElementById("checklist");

function saveChecklist() {
  const state = {};
  checklist.querySelectorAll("input[data-plan]").forEach((input) => {
    state[input.dataset.plan] = input.checked;
  });
  try {
    localStorage.setItem("focus-plan", JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function loadChecklist() {
  try {
    const state = JSON.parse(localStorage.getItem("focus-plan") ?? "{}");
    checklist.querySelectorAll("input[data-plan]").forEach((input) => {
      input.checked = Boolean(state[input.dataset.plan]);
    });
  } catch {
    /* ignore */
  }
}

checklist.addEventListener("change", saveChecklist);
loadChecklist();
