/**
 * Centralized configuration and Level 1 & Level 2 parameters for TUNNEL SHIFT (G0058).
 */

export const GAME_CONFIG = {
  logicalWidth: 520,
  logicalHeight: 840,
  laneCount: 2,
  laneSwitchDurationMs: 175, // Smooth lane switch within 150-200ms
  invulnerabilityDurationMs: 1100, // Brief grace period after collision
  speedToPixelsPerSec: 95, // Maps game speed to vertical px/sec
  swipeThresholdPx: 32,
  tunnel: {
    wallWidth: 54,
    stripeSpacing: 76,
    stripeLength: 36,
    wallSegmentHeight: 84
  }
};

export const LEVEL_1_CONFIG = {
  levelNumber: 1,
  name: "SECTOR ALPHA",
  durationSeconds: 60,
  playerLives: 3,
  startSpeed: 5,
  maxSpeed: 8,
  maxActiveObstacles: 1,
  minReactionDelaySec: 0.28,
  maxReactionDelaySec: 0.52,
  staticObstaclesOnly: true,
  baseDodgeScore: 100
};

export const LEVEL_2_CONFIG = {
  levelNumber: 2,
  name: "SECTOR OMEGA",
  durationSeconds: 90,
  playerLives: 3,
  startSpeed: 7,
  maxSpeed: 12,
  maxActiveObstacles: 2,
  minReactionDelaySec: 0.16,
  maxReactionDelaySec: 0.34,
  staticObstaclesOnly: false,
  baseDodgeScore: 150
};

export const LEVELS = {
  1: LEVEL_1_CONFIG,
  2: LEVEL_2_CONFIG
};

export function getLevelConfig(levelNumber) {
  return LEVELS[levelNumber] || LEVEL_1_CONFIG;
}

export const GAME_STATES = {
  MENU: "MENU",
  READY: "READY",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_1_VICTORY: "LEVEL_1_VICTORY",
  FINAL_VICTORY: "FINAL_VICTORY",
  GAME_OVER: "GAME_OVER",
  RESTART: "RESTART"
};

/**
 * Returns the X center coordinate for a given lane index (0 = left, 1 = right).
 */
export function getLaneCenterX(laneIndex) {
  const { logicalWidth, tunnel } = GAME_CONFIG;
  const roadLeft = tunnel.wallWidth;
  const roadWidth = logicalWidth - tunnel.wallWidth * 2;
  const laneWidth = roadWidth / GAME_CONFIG.laneCount;
  return roadLeft + laneWidth * laneIndex + laneWidth / 2;
}
