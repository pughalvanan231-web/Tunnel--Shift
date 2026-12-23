import { GAME_CONFIG, LEVEL_1_CONFIG } from "./levels.js";

export class HUD {
  render(ctx, { score, timeRemaining, lives, speed, level }) {
    const width = GAME_CONFIG.logicalWidth;
    ctx.save();
    ctx.fillStyle = "rgba(6, 10, 26, 0.82)";
    ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 12, width - 28, 66, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`LVL ${level}  SCORE ${score}`, 28, 44);
    ctx.textAlign = "center";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText(`${Math.max(0, timeRemaining).toFixed(1)}s`, width / 2, 44);
    ctx.textAlign = "right";
    ctx.fillStyle = "#22ffa8";
    ctx.fillText(`LIVES ${lives}/${LEVEL_1_CONFIG.playerLives}  SPD ${speed.toFixed(1)}`, width - 28, 44);
    ctx.restore();
  }
}
