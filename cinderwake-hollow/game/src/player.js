// The lantern-tender: walking, swinging light, hunger, warmth and a held lantern's fuel.
import { PLAYER_RADIUS, PLAYER_SPEED, STAT, TILE, TILE_KIND } from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 1,
    radius: PLAYER_RADIUS,
    health: STAT.healthMax,
    hunger: STAT.hungerMax,
    fuel: 72,
    lanternOn: true,
    swing: 0,
    gather: 0,
    invuln: 0,
    hurtFlash: 0,
    stepPhase: 0,
  };
}

export function tileWalkSpeed(kind) {
  if (kind === TILE_KIND.brine || kind === TILE_KIND.seam) return 0;
  if (kind === TILE_KIND.pool) return 0.58;
  if (kind === TILE_KIND.ash) return 0.86;
  if (kind === TILE_KIND.salt) return 0.94;
  return 1;
}

export function movePlayer(world, player, axis, dt) {
  const speed = PLAYER_SPEED * tileWalkSpeed(world.tileAt(player.x, player.y));
  let vx = axis.x * speed;
  let vy = axis.y * speed;
  const nextX = player.x + vx * dt;
  const nextY = player.y + vy * dt;
  if (walkable(world, nextX, player.y, player.radius)) player.x = nextX;
  else vx = 0;
  if (walkable(world, player.x, nextY, player.radius)) player.y = nextY;
  else vy = 0;
  player.vx = vx;
  player.vy = vy;
  if (Math.abs(vx) > 8) player.facing = vx < 0 ? -1 : 1;
  const moving = Math.hypot(vx, vy) > 4;
  player.stepPhase = moving ? player.stepPhase + dt * 7 : 0;
  const pad = player.radius + 4;
  player.x = clamp(player.x, pad, world.map.w * TILE - pad);
  player.y = clamp(player.y, pad, world.map.h * TILE - pad);
}

export function walkable(world, x, y, radius) {
  const points = [
    [x, y],
    [x - radius, y],
    [x + radius, y],
    [x, y - radius],
    [x, y + radius * 0.7],
  ];
  for (const [px, py] of points) {
    if (tileWalkSpeed(world.tileAt(px, py)) <= 0) return false;
  }
  for (const building of world.buildings) {
    if (building.kind !== 'windbreak') continue;
    if (Math.hypot(building.x - x, building.y - y) < radius + 16) return false;
  }
  return true;
}

export function hurt(player, amount) {
  if (player.invuln > 0 || player.health <= 0) return false;
  player.health = Math.max(0, player.health - amount);
  player.invuln = 0.55;
  player.hurtFlash = 0.28;
  return true;
}

export function eatRoast(player, inv) {
  const slot = inv.slots[inv.selected];
  if (!slot || slot.id !== 'roastedKelp' || player.hunger >= STAT.hungerMax - 0.5) return false;
  slot.count -= 1;
  if (slot.count <= 0) inv.slots[inv.selected] = null;
  player.hunger = Math.min(STAT.hungerMax, player.hunger + STAT.roastHunger);
  return true;
}

export function stokeLantern(player, inv) {
  const slot = inv.slots[inv.selected];
  if (!slot || slot.id !== 'wick' || player.fuel >= STAT.fuelMax - 0.5) return false;
  slot.count -= 1;
  if (slot.count <= 0) inv.slots[inv.selected] = null;
  player.fuel = Math.min(STAT.fuelMax, player.fuel + STAT.wickFuel);
  player.lanternOn = true;
  return true;
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
