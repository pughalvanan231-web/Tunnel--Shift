import { GAME_CONFIG, getLaneCenterX } from "./levels.js";

/**
 * Tunnel barrier obstacle supporting static and moving behaviors.
 */
class Obstacle {
  constructor(lane, type = "static", yOffset = 0) {
    this.lane = lane;
    this.type = type; // "static" | "moving" | "dual"
    this.width = 112;
    this.height = 38;
    this.y = -this.height - yOffset;
    this.hit = false;
    this.passed = false;
    this.pulsePhase = Math.random() * Math.PI * 2;

    this.leftX = getLaneCenterX(0);
    this.rightX = getLaneCenterX(1);
    this.x = getLaneCenterX(lane);

    // Moving barrier oscillation state
    this.movePhase = lane === 0 ? 0 : Math.PI;
    this.moveSpeed = 2.4;
    this.prevX = this.x;
  }

  update(dt, speed) {
    const pxPerSec = speed * GAME_CONFIG.speedToPixelsPerSec;
    this.y += pxPerSec * dt;
    this.pulsePhase += dt * 7;

    if (this.type === "moving") {
      this.prevX = this.x;
      this.movePhase += dt * this.moveSpeed;
      const t = (1 - Math.cos(this.movePhase)) * 0.5; // Smooth 0..1 ping-pong
      this.x = this.leftX + (this.rightX - this.leftX) * t;
    }
  }

  getHitbox() {
    const insetX = 7;
    const insetY = 5;
    return {
      x: this.x - this.width / 2 + insetX,
      y: this.y - this.height / 2 + insetY,
      width: this.width - insetX * 2,
      height: this.height - insetY * 2
    };
  }

  render(ctx) {
    const pulse = 0.72 + Math.sin(this.pulsePhase) * 0.28;
    const left = this.x - this.width / 2;
    const top = this.y - this.height / 2;

    ctx.save();

    // Color theme by obstacle type
    let auraColor = "rgba(255, 42, 133, 0.78)";
    let gradStart = "#3b0764";
    let gradMid = "#be185d";
    let borderColor = "#ff4d9e";
    let coreColor = `rgba(255, 220, 238, ${0.7 + pulse * 0.3})`;

    if (this.type === "moving") {
      auraColor = "rgba(245, 158, 11, 0.8)";
      gradStart = "#451a03";
      gradMid = "#d97706";
      borderColor = "#fbbf24";
      coreColor = `rgba(254, 243, 199, ${0.75 + pulse * 0.25})`;
    } else if (this.type === "dual") {
      auraColor = "rgba(168, 85, 247, 0.85)";
      gradStart = "#1e1b4b";
      gradMid = "#7e22ce";
      borderColor = "#c084fc";
      coreColor = `rgba(233, 213, 255, ${0.75 + pulse * 0.25})`;
    }

    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 18 * pulse;

    const bodyGrad = ctx.createLinearGradient(left, top, left + this.width, top + this.height);
    bodyGrad.addColorStop(0, gradStart);
    bodyGrad.addColorStop(0.5, gradMid);
    bodyGrad.addColorStop(1, gradStart);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.roundRect(left, top, this.width, this.height, 8);
    ctx.fill();
    ctx.stroke();

    // Energy core strip
    ctx.shadowBlur = 0;
    ctx.fillStyle = coreColor;
    ctx.fillRect(left + 14, this.y - 4, this.width - 28, 8);

    // Side anchor pylons
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1.6;
    ctx.fillRect(left + 2, top + 3, 10, this.height - 6);
    ctx.strokeRect(left + 2, top + 3, 10, this.height - 6);
    ctx.fillRect(left + this.width - 12, top + 3, 10, this.height - 6);
    ctx.strokeRect(left + this.width - 12, top + 3, 10, this.height - 6);

    // Directional indicator for moving barriers
    if (this.type === "moving") {
      const dir = Math.sign(this.x - this.prevX) || 1;
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.moveTo(this.x + dir * 16, this.y);
      ctx.lineTo(this.x + dir * 5, this.y - 6);
      ctx.lineTo(this.x + dir * 5, this.y + 6);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Manages obstacle spawning for Level 1 (single static) and Level 2 (simultaneous & dynamic).
 */
export class ObstacleManager {
  constructor() {
    this.obstacles = [];
    this.spawnCooldownSec = 0.45;
    this.lastLane = -1;
    this.warningBannerTimer = 0;
    this.warningLabel = "";
  }

  reset() {
    this.obstacles = [];
    this.spawnCooldownSec = 0.45;
    this.lastLane = -1;
    this.warningBannerTimer = 0;
    this.warningLabel = "";
  }

  getActiveObstacles() {
    return this.obstacles;
  }

  update(dt, speed, playerBottomY, levelConfig, onObstacleDodged, onHazardWarning) {
    if (this.warningBannerTimer > 0) {
      this.warningBannerTimer = Math.max(0, this.warningBannerTimer - dt);
    }

    // Update existing obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.update(dt, speed);

      if (!obs.passed && !obs.hit && obs.y - obs.height / 2 > playerBottomY) {
        obs.passed = true;
        if (onObstacleDodged) {
          onObstacleDodged();
        }
      }

      if (obs.y - obs.height / 2 > GAME_CONFIG.logicalHeight) {
        this.obstacles.splice(i, 1);
        if (this.obstacles.length === 0) {
          const { minReactionDelaySec, maxReactionDelaySec } = levelConfig;
          this.spawnCooldownSec =
            minReactionDelaySec + Math.random() * (maxReactionDelaySec - minReactionDelaySec);
        }
      }
    }

    // Check if we can spawn a new obstacle while respecting maxActiveObstacles and fair spacing
    if (this.obstacles.length >= levelConfig.maxActiveObstacles) {
      return;
    }

    // Ensure minimum vertical clearance from the highest obstacle on screen
    const minSpacingPx = Math.max(255, speed * GAME_CONFIG.speedToPixelsPerSec * 0.36);
    for (const obs of this.obstacles) {
      if (obs.y < minSpacingPx) {
        return;
      }
    }

    this.spawnCooldownSec -= dt;
    if (this.spawnCooldownSec <= 0) {
      this.spawnNext(speed, levelConfig, onHazardWarning);
      const { minReactionDelaySec, maxReactionDelaySec } = levelConfig;
      this.spawnCooldownSec =
        minReactionDelaySec + Math.random() * (maxReactionDelaySec - minReactionDelaySec);
    }
  }

  spawnNext(speed, levelConfig, onHazardWarning) {
    const lane = this.pickNextLane();

    if (levelConfig.staticObstaclesOnly) {
      this.obstacles.push(new Obstacle(lane, "static"));
      return;
    }

    // Level 2 obstacle mix
    const roll = Math.random();
    if (roll < 0.42) {
      this.obstacles.push(new Obstacle(lane, "static"));
    } else if (roll < 0.74) {
      this.obstacles.push(new Obstacle(lane, "moving"));
      this.triggerWarning("MOVING BARRIER", onHazardWarning);
    } else if (this.obstacles.length === 0) {
      // Dual-lane staggered chicane (2 linked barriers with guaranteed fair reaction gap)
      const safeGapY = Math.max(265, speed * GAME_CONFIG.speedToPixelsPerSec * 0.37);
      this.obstacles.push(new Obstacle(lane, "dual", 0));
      this.obstacles.push(new Obstacle(1 - lane, "dual", safeGapY));
      this.lastLane = 1 - lane;
      this.triggerWarning("DUAL-LANE CHICANE", onHazardWarning);
    } else {
      this.obstacles.push(new Obstacle(lane, "static"));
    }
  }

  triggerWarning(label, onHazardWarning) {
    this.warningLabel = label;
    this.warningBannerTimer = 1.1;
    if (onHazardWarning) {
      onHazardWarning(label);
    }
  }

  pickNextLane() {
    let lane = Math.random() < 0.5 ? 0 : 1;
    if (lane === this.lastLane && Math.random() < 0.35) {
      lane = 1 - lane;
    }
    this.lastLane = lane;
    return lane;
  }

  render(ctx) {
    for (const obs of this.obstacles) {
      obs.render(ctx);
    }

    // Subtle top-of-tunnel warning indicator for Level 2 hazards
    if (this.warningBannerTimer > 0) {
      const alpha = Math.min(1, this.warningBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(255, 191, 36, 0.16)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = 1.5;
      const boxW = 210;
      const boxH = 26;
      const boxX = (GAME_CONFIG.logicalWidth - boxW) / 2;
      const boxY = 88;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fde68a";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`▲ ${this.warningLabel} ▲`, GAME_CONFIG.logicalWidth / 2, boxY + 17);
      ctx.restore();
    }
  }
}
