import { GAME_CONFIG, getLaneCenterX } from "./levels.js";

/**
 * Player futuristic racing car with smooth 175ms lane switching.
 */
export class Player {
  constructor() {
    this.width = 56;
    this.height = 98;
    this.y = GAME_CONFIG.logicalHeight - 135;
    this.reset();
  }

  reset() {
    this.lane = 0;
    this.x = getLaneCenterX(this.lane);
    this.startX = this.x;
    this.targetX = this.x;
    this.isSwitching = false;
    this.switchElapsedMs = 0;
    this.tiltAngle = 0;
    this.invulnerableMs = 0;
    this.thrusterPhase = 0;
  }

  /**
   * Initiates a smooth lane switch to 0 (left) or 1 (right).
   * Returns true if a switch was started.
   */
  switchLane(targetLane) {
    if (targetLane < 0 || targetLane >= GAME_CONFIG.laneCount) {
      return false;
    }
    if (this.lane === targetLane && !this.isSwitching) {
      return false;
    }
    this.lane = targetLane;
    this.startX = this.x;
    this.targetX = getLaneCenterX(targetLane);
    this.switchElapsedMs = 0;
    this.isSwitching = Math.abs(this.targetX - this.startX) > 1;
    return this.isSwitching;
  }

  triggerHitFeedback() {
    this.invulnerableMs = GAME_CONFIG.invulnerabilityDurationMs;
  }

  isInvulnerable() {
    return this.invulnerableMs > 0;
  }

  update(dt) {
    const dtMs = dt * 1000;
    this.thrusterPhase += dt * 20;

    if (this.invulnerableMs > 0) {
      this.invulnerableMs = Math.max(0, this.invulnerableMs - dtMs);
    }

    if (this.isSwitching) {
      this.switchElapsedMs += dtMs;
      const rawT = Math.min(1, this.switchElapsedMs / GAME_CONFIG.laneSwitchDurationMs);
      const easedT = 1 - Math.pow(1 - rawT, 3);
      this.x = this.startX + (this.targetX - this.startX) * easedT;

      const direction = Math.sign(this.targetX - this.startX);
      this.tiltAngle = direction * Math.sin(rawT * Math.PI) * 0.17;

      if (rawT >= 1) {
        this.x = this.targetX;
        this.isSwitching = false;
        this.tiltAngle = 0;
      }
    } else {
      this.tiltAngle *= Math.max(0, 1 - dt * 14);
    }
  }

  getHitbox() {
    const insetX = 9;
    const insetY = 11;
    return {
      x: this.x - this.width / 2 + insetX,
      y: this.y - this.height / 2 + insetY,
      width: this.width - insetX * 2,
      height: this.height - insetY * 2
    };
  }

  render(ctx) {
    const blinking = this.invulnerableMs > 0 && Math.floor(this.invulnerableMs / 80) % 2 === 0;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tiltAngle);

    if (this.invulnerableMs > 0) {
      ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 58, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (blinking) {
      ctx.globalAlpha = 0.35;
    }

    // Neon underglow
    const underglow = ctx.createRadialGradient(0, 6, 6, 0, 6, 66);
    underglow.addColorStop(0, "rgba(0, 229, 255, 0.48)");
    underglow.addColorStop(0.6, "rgba(168, 85, 247, 0.24)");
    underglow.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.fillStyle = underglow;
    ctx.beginPath();
    ctx.ellipse(0, 6, 46, 64, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin plasma thrusters
    const flameLen = 16 + Math.sin(this.thrusterPhase) * 6;
    for (const offsetX of [-13, 13]) {
      const grad = ctx.createLinearGradient(offsetX, 42, offsetX, 42 + flameLen);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, "#00e5ff");
      grad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(offsetX - 5.5, 42);
      ctx.lineTo(offsetX + 5.5, 42);
      ctx.lineTo(offsetX, 42 + flameLen);
      ctx.closePath();
      ctx.fill();
    }

    // Rear aero wing
    ctx.fillStyle = "#0b132b";
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 1.8;
    ctx.fillRect(-29, 26, 58, 9);
    ctx.strokeRect(-29, 26, 58, 9);

    // Main futuristic chassis
    ctx.fillStyle = "#111a33";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -49);
    ctx.lineTo(18, -26);
    ctx.lineTo(27, 8);
    ctx.lineTo(24, 42);
    ctx.lineTo(10, 46);
    ctx.lineTo(-10, 46);
    ctx.lineTo(-24, 42);
    ctx.lineTo(-27, 8);
    ctx.lineTo(-18, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Side neon accents
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.lineTo(-21, 32);
    ctx.moveTo(18, -14);
    ctx.lineTo(21, 32);
    ctx.stroke();

    // Reactor core glow
    ctx.fillStyle = "#00e5ff";
    ctx.beginPath();
    ctx.arc(0, 26, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Cockpit canopy
    const canopyGrad = ctx.createLinearGradient(0, -26, 0, 14);
    canopyGrad.addColorStop(0, "#4cc9f0");
    canopyGrad.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(11, -6);
    ctx.lineTo(9, 16);
    ctx.lineTo(-9, 16);
    ctx.lineTo(-11, -6);
    ctx.closePath();
    ctx.fill();

    // Front headlight beams
    ctx.fillStyle = "rgba(0, 229, 255, 0.24)";
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(-25, -100);
    ctx.lineTo(-4, -100);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(14, -44);
    ctx.lineTo(4, -100);
    ctx.lineTo(25, -100);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
