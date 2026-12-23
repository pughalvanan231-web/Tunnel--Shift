import { GAME_CONFIG, LEVEL_1_CONFIG, GAME_STATES } from "./levels.js";
import { Player } from "./player.js";
import { ObstacleManager } from "./obstacles.js";
import { checkPlayerObstacleCollision } from "./collision.js";
import { HUD } from "./hud.js";

export class Game {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onStateChange = onStateChange;
    this.player = new Player();
    this.obstacles = new ObstacleManager();
    this.hud = new HUD();
    this.state = GAME_STATES.MENU;
    this.score = 0;
    this.lives = LEVEL_1_CONFIG.playerLives;
    this.timeRemaining = LEVEL_1_CONFIG.durationSeconds;
    this.speed = LEVEL_1_CONFIG.startSpeed;
    this.roadScrollOffset = 0;
    this.lastTimestamp = 0;
    this.rafId = null;
    this.resizeCanvas();
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = GAME_CONFIG.logicalWidth * dpr;
    this.canvas.height = GAME_CONFIG.logicalHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  moveLeft() { if (this.state === GAME_STATES.PLAYING) this.player.switchLane(0); }
  moveRight() { if (this.state === GAME_STATES.PLAYING) this.player.switchLane(1); }

  update(dt) {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    const progress = (LEVEL_1_CONFIG.durationSeconds - this.timeRemaining) / LEVEL_1_CONFIG.durationSeconds;
    this.speed = LEVEL_1_CONFIG.startSpeed + (LEVEL_1_CONFIG.maxSpeed - LEVEL_1_CONFIG.startSpeed) * progress;
    if (this.timeRemaining <= 0) { this.state = GAME_STATES.VICTORY; return; }
    this.player.update(dt);
    this.obstacles.update(dt, this.speed, this.player.y + this.player.height / 2, () => {
      this.score += LEVEL_1_CONFIG.baseDodgeScore;
    });
    if (checkPlayerObstacleCollision(this.player, this.obstacles.activeObstacle)) {
      this.obstacles.activeObstacle.hit = true;
      this.lives = Math.max(0, this.lives - 1);
      this.player.triggerHitFeedback();
      if (this.lives <= 0) this.state = GAME_STATES.GAME_OVER;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.fillStyle = "#0b0f26";
    ctx.fillRect(0, 0, GAME_CONFIG.logicalWidth, GAME_CONFIG.logicalHeight);
    this.obstacles.render(ctx);
    this.player.render(ctx);
    if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
      this.hud.render(ctx, {
        score: this.score,
        timeRemaining: this.timeRemaining,
        lives: this.lives,
        speed: this.speed,
        level: 1
      });
    }
  }
}
