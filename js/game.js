import { GAME_CONFIG, GAME_STATES, getLevelConfig } from "./levels.js";
import { Player } from "./player.js";
import { ObstacleManager } from "./obstacles.js";
import { checkPlayerObstacleCollision } from "./collision.js";
import { HUD } from "./hud.js";
import { SoundEngine } from "./audio.js";

/**
 * Core game engine for TUNNEL SHIFT (G0058) — Phase 2 (Levels 1 & 2).
 */
export class Game {
  constructor(canvas, onStateChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onStateChange = onStateChange;

    this.player = new Player();
    this.obstacles = new ObstacleManager();
    this.hud = new HUD();
    this.audio = new SoundEngine();

    this.state = GAME_STATES.MENU;
    this.currentLevel = 1;
    this.level2Unlocked = this.loadLevel2Unlock();

    this.score = 0;
    this.totalScore = 0;
    this.dodgedCount = 0;
    this.streak = 0;
    this.lives = 3;
    this.timeRemaining = 60;
    this.speed = 5;

    this.roadScrollOffset = 0;
    this.wallScrollOffset = 0;
    this.speedLines = this.createSpeedLines(22);
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTimer = 0;
    this.flashAlpha = 0;
    this.transitionTimer = 0;

    this.lastTimestamp = 0;
    this.rafId = null;

    this.resizeCanvas();
  }

  loadLevel2Unlock() {
    try {
      return localStorage.getItem("tunnel_shift_lvl2_unlocked") === "true";
    } catch {
      return false;
    }
  }

  saveLevel2Unlock() {
    this.level2Unlocked = true;
    try {
      localStorage.setItem("tunnel_shift_lvl2_unlocked", "true");
    } catch {
      // Ignore storage errors
    }
  }

  createSpeedLines(count) {
    const lines = [];
    const { logicalWidth, logicalHeight, tunnel } = GAME_CONFIG;
    const minX = tunnel.wallWidth + 12;
    const maxX = logicalWidth - tunnel.wallWidth - 12;
    for (let i = 0; i < count; i++) {
      lines.push({
        x: minX + Math.random() * (maxX - minX),
        y: Math.random() * logicalHeight,
        len: 28 + Math.random() * 52,
        alpha: 0.08 + Math.random() * 0.16
      });
    }
    return lines;
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { logicalWidth, logicalHeight } = GAME_CONFIG;
    this.canvas.width = logicalWidth * dpr;
    this.canvas.height = logicalHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  startLoop() {
    if (this.rafId !== null) {
      return;
    }
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    this.notifyStateChange();
  }

  setState(newState) {
    this.state = newState;
    if (newState === GAME_STATES.RESTART) {
      this.resetRun(this.currentLevel);
      this.state = GAME_STATES.PLAYING;
    }

    if (this.state === GAME_STATES.PLAYING) {
      this.audio.startEngine();
    } else {
      this.audio.stopEngine();
    }

    this.notifyStateChange();
  }

  notifyStateChange() {
    if (this.onStateChange) {
      this.onStateChange(this.state, {
        currentLevel: this.currentLevel,
        levelConfig: getLevelConfig(this.currentLevel),
        level2Unlocked: this.level2Unlocked,
        score: this.score,
        totalScore: this.totalScore,
        lives: this.lives,
        timeRemaining: this.timeRemaining,
        dodgedCount: this.dodgedCount,
        muted: this.audio.isMuted()
      });
    }
  }

  resetRun(levelNumber = this.currentLevel) {
    const cfg = getLevelConfig(levelNumber);
    this.currentLevel = cfg.levelNumber;
    this.score = 0;
    this.dodgedCount = 0;
    this.streak = 0;
    this.lives = cfg.playerLives;
    this.timeRemaining = cfg.durationSeconds;
    this.speed = cfg.startSpeed;
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTimer = 0;
    this.flashAlpha = 0;
    this.player.reset();
    this.obstacles.reset();
  }

  selectLevel(levelNumber) {
    if (levelNumber === 2 && !this.level2Unlocked) {
      return;
    }
    this.currentLevel = levelNumber;
    this.notifyStateChange();
  }

  goToMenu() {
    this.resetRun(this.currentLevel);
    this.setState(GAME_STATES.MENU);
  }

  goToReady(levelNumber = this.currentLevel) {
    this.audio.unlock();
    this.resetRun(levelNumber);
    this.setState(GAME_STATES.READY);
  }

  startPlaying() {
    this.audio.unlock();
    this.resetRun(this.currentLevel);
    if (this.currentLevel === 2) {
      this.transitionTimer = 1.25;
    }
    this.setState(GAME_STATES.PLAYING);
  }

  startNextLevel() {
    this.audio.unlock();
    this.saveLevel2Unlock();
    this.currentLevel = 2;
    this.resetRun(2);
    this.setState(GAME_STATES.READY);
  }

  restartGame() {
    this.audio.unlock();
    this.setState(GAME_STATES.RESTART);
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.setState(GAME_STATES.PAUSED);
    } else if (this.state === GAME_STATES.PAUSED) {
      this.audio.unlock();
      this.setState(GAME_STATES.PLAYING);
    }
  }

  toggleMute() {
    this.audio.unlock();
    this.audio.toggleMute();
    if (!this.audio.isMuted() && this.state === GAME_STATES.PLAYING) {
      this.audio.startEngine();
    }
    this.notifyStateChange();
  }

  handleSpace() {
    this.audio.unlock();
    switch (this.state) {
      case GAME_STATES.MENU:
        this.goToReady(this.currentLevel);
        break;
      case GAME_STATES.READY:
        this.startPlaying();
        break;
      case GAME_STATES.LEVEL_1_VICTORY:
        this.startNextLevel();
        break;
      case GAME_STATES.FINAL_VICTORY:
        this.totalScore = 0;
        this.goToReady(1);
        break;
      case GAME_STATES.GAME_OVER:
        this.restartGame();
        break;
      default:
        break;
    }
  }

  moveLeft() {
    if (this.state === GAME_STATES.PLAYING) {
      this.audio.unlock();
      if (this.player.switchLane(0)) {
        this.audio.playLaneSwitch();
      }
    }
  }

  moveRight() {
    if (this.state === GAME_STATES.PLAYING) {
      this.audio.unlock();
      if (this.player.switchLane(1)) {
        this.audio.playLaneSwitch();
      }
    }
  }

  update(dt) {
    const levelCfg = getLevelConfig(this.currentLevel);

    const bgSpeed =
      this.state === GAME_STATES.PLAYING
        ? this.speed
        : this.state === GAME_STATES.MENU || this.state === GAME_STATES.READY
          ? 2.4
          : 0;

    if (bgSpeed > 0) {
      const pxPerSec = bgSpeed * GAME_CONFIG.speedToPixelsPerSec;
      this.roadScrollOffset = (this.roadScrollOffset + pxPerSec * dt) % GAME_CONFIG.tunnel.stripeSpacing;
      this.wallScrollOffset =
        (this.wallScrollOffset + pxPerSec * dt) % GAME_CONFIG.tunnel.wallSegmentHeight;

      for (const line of this.speedLines) {
        line.y += pxPerSec * 1.4 * dt;
        if (line.y > GAME_CONFIG.logicalHeight) {
          line.y = -line.len;
        }
      }
    }

    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    if (this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - dt);
    }

    // Countdown timer & gradual speed ramp
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    const elapsed = levelCfg.durationSeconds - this.timeRemaining;
    const progress = Math.min(1, elapsed / levelCfg.durationSeconds);
    this.speed = levelCfg.startSpeed + (levelCfg.maxSpeed - levelCfg.startSpeed) * progress;
    this.audio.updateEngine(this.speed, levelCfg.startSpeed, levelCfg.maxSpeed);

    if (this.timeRemaining <= 0) {
      this.handleLevelWin();
      return;
    }

    this.player.update(dt);
    const playerBottomY = this.player.y + this.player.height / 2;

    this.obstacles.update(
      dt,
      this.speed,
      playerBottomY,
      levelCfg,
      () => this.handleObstacleDodged(levelCfg),
      () => this.audio.playWarning()
    );

    // Collision check against all active obstacles
    for (const obstacle of this.obstacles.getActiveObstacles()) {
      if (checkPlayerObstacleCollision(this.player, obstacle)) {
        obstacle.hit = true;
        this.handleCollision(obstacle);
        break;
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  handleObstacleDodged(levelCfg) {
    this.dodgedCount += 1;
    this.streak += 1;
    const multiplier = Math.min(4, 1 + Math.floor(this.streak / 3));
    const points = levelCfg.baseDodgeScore * multiplier;
    this.score += points;

    this.floatingTexts.push({
      x: this.player.x,
      y: this.player.y - 58,
      text: multiplier > 1 ? `+${points} x${multiplier}` : `+${points}`,
      color: multiplier > 1 ? "#22ffa8" : "#00e5ff",
      life: 0.75,
      maxLife: 0.75
    });
  }

  handleLevelWin() {
    if (this.currentLevel === 1) {
      this.totalScore = this.score;
      this.saveLevel2Unlock();
      this.audio.playLevelComplete();
      this.setState(GAME_STATES.LEVEL_1_VICTORY);
    } else {
      this.totalScore += this.score;
      this.audio.playVictory();
      this.setState(GAME_STATES.FINAL_VICTORY);
    }
  }

  handleCollision(obstacle) {
    this.lives = Math.max(0, this.lives - 1);
    this.streak = 0;
    this.player.triggerHitFeedback();
    this.audio.playCollision();
    this.shakeTimer = 0.32;
    this.flashAlpha = 0.48;
    this.spawnImpactParticles(this.player.x, (this.player.y + obstacle.y) / 2);

    if (this.lives <= 0) {
      this.audio.playGameOver();
      this.setState(GAME_STATES.GAME_OVER);
    }
  }

  spawnImpactParticles(x, y) {
    const colors = ["#ff2a85", "#00e5ff", "#a855f7", "#fbbf24", "#ffffff"];
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 100 + Math.random() * 280;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.8,
        color: colors[i % colors.length]
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const { logicalWidth, logicalHeight } = GAME_CONFIG;
    const levelCfg = getLevelConfig(this.currentLevel);

    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.32) * 10;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.renderTunnel(ctx, logicalWidth, logicalHeight);
    this.obstacles.render(ctx);
    this.player.render(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 42, 133, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);
    }

    if (this.transitionTimer > 0) {
      this.renderTransitionBanner(ctx, logicalWidth, logicalHeight);
    }

    ctx.restore();

    if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
      this.hud.render(ctx, {
        score: this.score,
        streak: this.streak,
        timeRemaining: this.timeRemaining,
        lives: this.lives,
        maxLives: levelCfg.playerLives,
        speed: this.speed,
        startSpeed: levelCfg.startSpeed,
        maxSpeed: levelCfg.maxSpeed,
        level: this.currentLevel
      });
    }
  }

  renderTunnel(ctx, width, height) {
    const { wallWidth, stripeSpacing, stripeLength, wallSegmentHeight } = GAME_CONFIG.tunnel;
    const roadLeft = wallWidth;
    const roadRight = width - wallWidth;
    const roadWidth = roadRight - roadLeft;
    const isLevel2 = this.currentLevel === 2;

    // Road base gradient
    const roadGrad = ctx.createLinearGradient(roadLeft, 0, roadRight, 0);
    roadGrad.addColorStop(0, isLevel2 ? "#110926" : "#0b0f26");
    roadGrad.addColorStop(0.5, isLevel2 ? "#1a103d" : "#111638");
    roadGrad.addColorStop(1, isLevel2 ? "#110926" : "#0b0f26");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(roadLeft, 0, roadWidth, height);

    // Subtle longitudinal perspective lines
    ctx.strokeStyle = isLevel2 ? "rgba(192, 132, 252, 0.08)" : "rgba(0, 229, 255, 0.07)";
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.75]) {
      const gx = roadLeft + roadWidth * frac;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }

    // Moving road chevrons / speed lines
    ctx.lineWidth = 1.6;
    for (const line of this.speedLines) {
      ctx.strokeStyle = isLevel2
        ? `rgba(192, 132, 252, ${line.alpha})`
        : `rgba(0, 229, 255, ${line.alpha})`;
      ctx.beginPath();
      ctx.moveTo(line.x, line.y);
      ctx.lineTo(line.x, line.y + line.len);
      ctx.stroke();
    }

    // Center lane divider (dashed neon)
    const centerX = width / 2;
    ctx.fillStyle = isLevel2 ? "rgba(192, 132, 252, 0.78)" : "rgba(0, 229, 255, 0.72)";
    for (let y = this.roadScrollOffset - stripeSpacing; y < height; y += stripeSpacing) {
      ctx.fillRect(centerX - 3, y, 6, stripeLength);
    }

    // Left & right tunnel walls
    const leftWallGrad = ctx.createLinearGradient(0, 0, wallWidth, 0);
    leftWallGrad.addColorStop(0, "#05030f");
    leftWallGrad.addColorStop(1, isLevel2 ? "#2b0d48" : "#1b0e38");
    ctx.fillStyle = leftWallGrad;
    ctx.fillRect(0, 0, wallWidth, height);

    const rightWallGrad = ctx.createLinearGradient(roadRight, 0, width, 0);
    rightWallGrad.addColorStop(0, isLevel2 ? "#2b0d48" : "#1b0e38");
    rightWallGrad.addColorStop(1, "#05030f");
    ctx.fillStyle = rightWallGrad;
    ctx.fillRect(roadRight, 0, wallWidth, height);

    // Animated neon ribs along tunnel walls
    for (let y = this.wallScrollOffset - wallSegmentHeight; y < height; y += wallSegmentHeight) {
      ctx.fillStyle = isLevel2 ? "rgba(255, 42, 133, 0.42)" : "rgba(168, 85, 247, 0.45)";
      ctx.fillRect(8, y, wallWidth - 14, 10);
      ctx.fillStyle = "rgba(0, 229, 255, 0.78)";
      ctx.fillRect(wallWidth - 10, y, 6, 10);

      ctx.fillStyle = isLevel2 ? "rgba(255, 42, 133, 0.42)" : "rgba(168, 85, 247, 0.45)";
      ctx.fillRect(roadRight + 6, y, wallWidth - 14, 10);
      ctx.fillStyle = "rgba(0, 229, 255, 0.78)";
      ctx.fillRect(roadRight + 4, y, 6, 10);
    }

    // Glowing inner tunnel rails
    ctx.strokeStyle = isLevel2 ? "#c084fc" : "#00e5ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(roadLeft, 0);
    ctx.lineTo(roadLeft, height);
    ctx.moveTo(roadRight, 0);
    ctx.lineTo(roadRight, height);
    ctx.stroke();
  }

  renderParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = "800 15px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  renderTransitionBanner(ctx, width, height) {
    const alpha = Math.min(1, this.transitionTimer * 1.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(168, 85, 247, 0.22)";
    ctx.fillRect(0, height * 0.38, width, 86);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 22px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LEVEL 2 // SECTOR OMEGA", width / 2, height * 0.38 + 40);
    ctx.fillStyle = "#00e5ff";
    ctx.font = "700 13px Consolas, monospace";
    ctx.fillText("MOVING & DUAL-LANE HAZARDS DETECTED", width / 2, height * 0.38 + 64);
    ctx.restore();
  }
}
