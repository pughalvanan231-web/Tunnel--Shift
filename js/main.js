import { GAME_CONFIG, GAME_STATES } from "./levels.js";
import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const game = new Game(canvas, () => {});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "ArrowLeft" || event.code === "KeyA") game.moveLeft();
  if (event.code === "ArrowRight" || event.code === "KeyD") game.moveRight();
});

window.addEventListener("resize", () => game.resizeCanvas());
game.startLoop();
