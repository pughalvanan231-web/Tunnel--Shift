import { GAME_CONFIG } from "./levels.js";

/**
 * Renders the in-game neon HUD onto the Canvas.
 */
export class HUD {
  render(ctx, { score, streak, timeRemaining, lives, maxLives, speed, startSpeed, maxSpeed, level }) {
    const width = GAME_CONFIG.logicalWidth;
    const barX = 14;
    const barY = 12;
    const barW = width - 28;
    const barH = 68;

    ctx.save();

    // Translucent HUD bar
    ctx.fillStyle = "rgba(6, 10, 26, 0.85)";
    ctx.strokeStyle = level === 2 ? "rgba(168, 85, 247, 0.6)" : "rgba(0, 229, 255, 0.48)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 12);
    ctx.fill();
    ctx.stroke();

    // Level & streak badge (left)
    ctx.fillStyle = level === 2 ? "#c084fc" : "#00e5ff";
    ctx.font = "800 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`LVL ${level}`, barX + 14, barY + 21);

    if (streak >= 2) {
      const mult = Math.min(4, 1 + Math.floor(streak / 3));
      ctx.fillStyle = "#22ffa8";
      ctx.font = "800 10px Consolas, monospace";
      ctx.fillText(`x${mult} STREAK`, barX + 54, barY + 21);
    }

    // Score
    ctx.fillStyle = "#93a4c3";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.fillText("SCORE", barX + 14, barY + 38);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px Consolas, monospace";
    ctx.fillText(String(score).padStart(5, "0"), barX + 14, barY + 58);

    // Countdown timer (center)
    const clampedTime = Math.max(0, timeRemaining);
    const urgent = clampedTime <= 10;
    ctx.textAlign = "center";
    ctx.fillStyle = "#93a4c3";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.fillText("TIME LEFT", width / 2, barY + 21);

    ctx.fillStyle = urgent ? "#ff4d9e" : "#00e5ff";
    ctx.font = "800 24px Consolas, monospace";
    ctx.fillText(`${clampedTime.toFixed(1)}s`, width / 2, barY + 51);

    // Lives (top right)
    const rightEdge = barX + barW - 14;
    ctx.textAlign = "right";
    ctx.fillStyle = "#93a4c3";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.fillText("LIVES", rightEdge, barY + 20);

    for (let i = 0; i < maxLives; i++) {
      const pipX = rightEdge - (maxLives - 1 - i) * 20 - 7;
      const pipY = barY + 31;
      const active = i < lives;

      ctx.fillStyle = active ? "#22ffa8" : "rgba(147, 164, 195, 0.2)";
      ctx.strokeStyle = active ? "#22ffa8" : "rgba(147, 164, 195, 0.4)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pipX, pipY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Speed readout + mini gauge (bottom right)
    ctx.fillStyle = "#eef6ff";
    ctx.font = "700 11px Consolas, monospace";
    ctx.fillText(`SPD ${speed.toFixed(1)}`, rightEdge - 56, barY + 57);

    const gaugeW = 48;
    const gaugeH = 6;
    const gaugeX = rightEdge - gaugeW;
    const gaugeY = barY + 50;
    const speedRatio = Math.min(1, Math.max(0, (speed - startSpeed) / (maxSpeed - startSpeed)));

    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);

    const gaugeGrad = ctx.createLinearGradient(gaugeX, gaugeY, gaugeX + gaugeW, gaugeY);
    gaugeGrad.addColorStop(0, "#00e5ff");
    gaugeGrad.addColorStop(1, level === 2 ? "#ff2a85" : "#a855f7");
    ctx.fillStyle = gaugeGrad;
    ctx.fillRect(gaugeX, gaugeY, gaugeW * speedRatio, gaugeH);

    ctx.restore();
  }
}
