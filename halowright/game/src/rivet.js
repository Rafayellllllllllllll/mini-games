// Rivets in flight: short-lived bolts from the wright toward the cursor.

import { RIVET } from './config.js';
import { radiusOf } from './halo.js';

export function createRivetBelt() {
  return [];
}

export function clearRivets(belt) {
  belt.length = 0;
}

export function fireRivet(belt, x, y, aimX, aimY) {
  if (belt.length >= RIVET.maxInFlight) return null;
  const dx = aimX - x;
  const dy = aimY - y;
  const length = Math.hypot(dx, dy) || 1;
  const rivet = {
    x,
    y,
    vx: (dx / length) * RIVET.speed,
    vy: (dy / length) * RIVET.speed,
    life: RIVET.life,
    spent: false,
  };
  belt.push(rivet);
  return rivet;
}

export function stepRivets(belt, dt) {
  for (let index = belt.length - 1; index >= 0; index -= 1) {
    const rivet = belt[index];
    rivet.x += rivet.vx * dt;
    rivet.y += rivet.vy * dt;
    rivet.life -= dt;
    const away = radiusOf(rivet.x, rivet.y);
    if (rivet.life <= 0 || rivet.spent || away > 560) {
      belt.splice(index, 1);
    }
  }
}
