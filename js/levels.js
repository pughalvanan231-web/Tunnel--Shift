/**
 * Centralized configuration and Level 1 parameters for TUNNEL SHIFT (G0058).
 */

export const GAME_CONFIG = {
  logicalWidth: 520,
  logicalHeight: 840,
  laneCount: 2,
  laneSwitchDurationMs: 175,
  invulnerabilityDurationMs: 1100,
  speedToPixelsPerSec: 95,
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

export const GAME_STATES = {
  MENU: "MENU",
  READY: "READY",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  VICTORY: "VICTORY",
  GAME_OVER: "GAME_OVER",
  RESTART: "RESTART"
};

export function getLaneCenterX(laneIndex) {
  const { logicalWidth, tunnel } = GAME_CONFIG;
  const roadLeft = tunnel.wallWidth;
  const roadWidth = logicalWidth - tunnel.wallWidth * 2;
  const laneWidth = roadWidth / GAME_CONFIG.laneCount;
  return roadLeft + laneWidth * laneIndex + laneWidth / 2;
}
