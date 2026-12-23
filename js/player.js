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
    this.invulnerableMs = 0;
  }

  triggerHitFeedback() {
    this.invulnerableMs = GAME_CONFIG.invulnerabilityDurationMs;
  }

  isInvulnerable() {
    return this.invulnerableMs > 0;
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
