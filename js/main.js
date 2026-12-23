import { GAME_CONFIG, GAME_STATES } from "./levels.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const gameFrame = document.getElementById("game-frame");
const btnMute = document.getElementById("btn-mute");

const overlays = {
  [GAME_STATES.MENU]: document.getElementById("overlay-menu"),
  [GAME_STATES.READY]: document.getElementById("overlay-ready"),
  [GAME_STATES.PAUSED]: document.getElementById("overlay-paused"),
  [GAME_STATES.LEVEL_1_VICTORY]: document.getElementById("overlay-level1-victory"),
  [GAME_STATES.FINAL_VICTORY]: document.getElementById("overlay-final-victory"),
  [GAME_STATES.GAME_OVER]: document.getElementById("overlay-gameover")
};

function syncUI(state, stats) {
  const activeEl = document.activeElement;
  for (const [key, element] of Object.entries(overlays)) {
    const isActive = key === state;
    if (!isActive && activeEl && element.contains(activeEl) && typeof activeEl.blur === "function") {
      activeEl.blur();
    }
    element.classList.toggle("active", isActive);
    element.setAttribute("aria-hidden", String(!isActive));
  }

  // Mute button state
  btnMute.textContent = stats.muted ? "🔇" : "🔊";
  btnMute.setAttribute("aria-label", stats.muted ? "Unmute Audio" : "Mute Audio");
  btnMute.classList.toggle("muted", stats.muted);

  // Level selector cards on Main Menu
  const lvl1Card = document.getElementById("btn-select-lvl1");
  const lvl2Card = document.getElementById("btn-select-lvl2");
  const lvl2Status = document.getElementById("lvl2-status");

  lvl1Card.classList.toggle("selected", stats.currentLevel === 1);
  lvl2Card.classList.toggle("selected", stats.currentLevel === 2);
  lvl2Card.classList.toggle("locked", !stats.level2Unlocked);
  lvl2Card.disabled = !stats.level2Unlocked;
  lvl2Status.textContent = stats.level2Unlocked ? "UNLOCKED" : "LOCKED";

  // Ready overlay dynamic text
  if (state === GAME_STATES.READY) {
    const cfg = stats.levelConfig;
    document.getElementById("ready-badge").textContent = `LEVEL ${cfg.levelNumber} // ${cfg.name}`;
    document.getElementById("ready-duration").textContent = `${cfg.durationSeconds} seconds`;
    document.getElementById("ready-speed").textContent = `${cfg.startSpeed}.0 to ${cfg.maxSpeed}.0`;
    document.getElementById("ready-hazards").textContent =
      cfg.levelNumber === 1
        ? "Static neon barriers — 1 at a time"
        : "Static, moving & dual-lane chicane hazards";
  }

  // Level 1 Victory stats
  if (state === GAME_STATES.LEVEL_1_VICTORY) {
    document.getElementById("lvl1-victory-score").textContent = String(stats.score);
    document.getElementById("lvl1-victory-lives").textContent = String(stats.lives);
    document.getElementById("lvl1-victory-dodged").textContent = String(stats.dodgedCount);
  }

  // Final Victory stats
  if (state === GAME_STATES.FINAL_VICTORY) {
    document.getElementById("final-victory-score").textContent = String(stats.totalScore);
    document.getElementById("final-victory-lives").textContent = String(stats.lives);
    document.getElementById("final-victory-dodged").textContent = String(stats.dodgedCount);
  }

  // Game Over stats
  if (state === GAME_STATES.GAME_OVER) {
    document.getElementById("gameover-badge").textContent = `LEVEL ${stats.currentLevel} // HULL BREACHED`;
    document.getElementById("gameover-score").textContent = String(stats.score);
    document.getElementById("gameover-time").textContent = `${stats.timeRemaining.toFixed(1)}s`;
    document.getElementById("gameover-dodged").textContent = String(stats.dodgedCount);
    document.getElementById("btn-gameover-restart").textContent = `RETRY LEVEL ${stats.currentLevel}`;
  }
}

const game = new Game(canvas, syncUI);

// UI Button bindings
btnMute.addEventListener("click", () => game.toggleMute());
document.getElementById("btn-select-lvl1").addEventListener("click", () => game.selectLevel(1));
document.getElementById("btn-select-lvl2").addEventListener("click", () => game.selectLevel(2));
document.getElementById("btn-to-ready").addEventListener("click", () => game.goToReady());
document.getElementById("btn-start-game").addEventListener("click", () => game.startPlaying());
document.getElementById("btn-resume").addEventListener("click", () => game.togglePause());
document.getElementById("btn-pause-restart").addEventListener("click", () => game.restartGame());
document.getElementById("btn-pause-menu").addEventListener("click", () => game.goToMenu());
document.getElementById("btn-next-level").addEventListener("click", () => game.startNextLevel());
document.getElementById("btn-lvl1-menu").addEventListener("click", () => game.goToMenu());
document.getElementById("btn-final-restart").addEventListener("click", () => {
  game.totalScore = 0;
  game.goToReady(1);
});
document.getElementById("btn-final-menu").addEventListener("click", () => game.goToMenu());
document.getElementById("btn-gameover-restart").addEventListener("click", () => game.restartGame());
document.getElementById("btn-gameover-menu").addEventListener("click", () => game.goToMenu());

// Keyboard controls
window.addEventListener("keydown", (event) => {
  if (event.repeat) {
    return;
  }

  switch (event.code) {
    case "ArrowLeft":
    case "KeyA":
      event.preventDefault();
      game.moveLeft();
      break;
    case "ArrowRight":
    case "KeyD":
      event.preventDefault();
      game.moveRight();
      break;
    case "KeyP":
      event.preventDefault();
      game.togglePause();
      break;
    case "KeyM":
      event.preventDefault();
      game.toggleMute();
      break;
    case "Space":
      event.preventDefault();
      game.handleSpace();
      break;
    default:
      break;
  }
});

// Mobile swipe controls (left / right)
let touchStartX = null;
let touchStartY = null;

gameFrame.addEventListener(
  "touchstart",
  (event) => {
    if (event.touches.length > 0) {
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    }
  },
  { passive: true }
);

gameFrame.addEventListener(
  "touchend",
  (event) => {
    if (touchStartX === null || event.changedTouches.length === 0) {
      return;
    }
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;

    if (Math.abs(dx) >= GAME_CONFIG.swipeThresholdPx && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        game.moveLeft();
      } else {
        game.moveRight();
      }
    }
  },
  { passive: true }
);

window.addEventListener("resize", () => game.resizeCanvas());

game.startLoop();
