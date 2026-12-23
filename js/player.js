import { GAME_CONFIG, getLaneCenterX } from "./levels.js";

export class Player {
  constructor() {
    this.width = 56;
    this.height = 96;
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

  switchLane(targetLane) {
    if (targetLane < 0 || targetLane >= GAME_CONFIG.laneCount) return false;
    if (this.lane === targetLane && !this.isSwitching) return false;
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
    this.thrusterPhase += dt * 18;
    if (this.invulnerableMs > 0) {
      this.invulnerableMs = Math.max(0, this.invulnerableMs - dtMs);
    }
    if (this.isSwitching) {
      this.switchElapsedMs += dtMs;
      const rawT = Math.min(1, this.switchElapsedMs / GAME_CONFIG.laneSwitchDurationMs);
      const easedT = 1 - Math.pow(1 - rawT, 3);
      this.x = this.startX + (this.targetX - this.startX) * easedT;
      this.tiltAngle = Math.sign(this.targetX - this.startX) * Math.sin(rawT * Math.PI) * 0.16;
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
    const insetX = 8;
    const insetY = 10;
    return {
      x: this.x - this.width / 2 + insetX,
      y: this.y - this.height / 2 + insetY,
      width: this.width - insetX * 2,
      height: this.height - insetY * 2
    };
  }
}
