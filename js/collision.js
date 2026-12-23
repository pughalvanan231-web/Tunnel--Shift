/**
 * Axis-Aligned Bounding Box (AABB) collision utilities.
 */

export function checkAABB(rectA, rectB) {
  return (
    rectA.x < rectB.x + rectB.width &&
    rectA.x + rectA.width > rectB.x &&
    rectA.y < rectB.y + rectB.height &&
    rectA.y + rectA.height > rectB.y
  );
}

export function checkPlayerObstacleCollision(player, obstacle) {
  if (!obstacle || obstacle.hit || player.isInvulnerable()) {
    return false;
  }
  return checkAABB(player.getHitbox(), obstacle.getHitbox());
}
