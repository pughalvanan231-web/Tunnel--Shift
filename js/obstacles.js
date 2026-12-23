import { GAME_CONFIG, LEVEL_1_CONFIG, getLaneCenterX } from "./levels.js";

class Obstacle {
  constructor(lane) {
    this.lane = lane;
    this.x = getLaneCenterX(lane);
    this.width = 112;
    this.height = 38;
    this.y = -this.height;
    this.hit = false;
    this.passed = false;
  }

  update(dt, speed) {
    this.y += speed * GAME_CONFIG.speedToPixelsPerSec * dt;
  }

  getHitbox() {
    return {
      x: this.x - this.width / 2 + 6,
      y: this.y - this.height / 2 + 4,
      width: this.width - 12,
      height: this.height - 8
    };
  }

  render(ctx) {
    const left = this.x - this.width / 2;
    const top = this.y - this.height / 2;
    ctx.save();
    ctx.fillStyle = "#be185d";
    ctx.strokeStyle = "#ff4d9e";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(left, top, this.width, this.height, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export class ObstacleManager {
  constructor() {
    this.activeObstacle = null;
    this.spawnCooldownSec = 0.45;
  }

  reset() {
    this.activeObstacle = null;
    this.spawnCooldownSec = 0.45;
  }

  update(dt, speed, playerBottomY, onObstacleDodged) {
    if (this.activeObstacle) {
      this.activeObstacle.update(dt, speed);
      if (!this.activeObstacle.passed && !this.activeObstacle.hit &&
          this.activeObstacle.y - this.activeObstacle.height / 2 > playerBottomY) {
        this.activeObstacle.passed = true;
        if (onObstacleDodged) onObstacleDodged();
      }
      if (this.activeObstacle.y - this.activeObstacle.height / 2 > GAME_CONFIG.logicalHeight) {
        this.activeObstacle = null;
        this.spawnCooldownSec = LEVEL_1_CONFIG.minReactionDelaySec;
      }
      return;
    }
    this.spawnCooldownSec -= dt;
    if (this.spawnCooldownSec <= 0) {
      this.activeObstacle = new Obstacle(Math.random() < 0.5 ? 0 : 1);
    }
  }

  render(ctx) {
    if (this.activeObstacle) this.activeObstacle.render(ctx);
  }
}
