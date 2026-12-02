// The ringwright who walks the inner rim and throws rivets outward.

import { WRIGHT, WRIGHT_RADIUS } from './config.js';
import { polar, wrapAngle } from './halo.js';

export function createWright() {
  return {
    angle: -Math.PI / 2,
    radius: WRIGHT_RADIUS,
    cooldown: 0,
    invuln: 0,
    kick: 0,
    lastHurt: '',
  };
}

export function resetWright(wright) {
  wright.angle = -Math.PI / 2;
  wright.cooldown = 0;
  wright.invuln = 0;
  wright.kick = 0;
  wright.lastHurt = '';
}

export function wrightPoint(wright) {
  return polar(wright.angle, wright.radius);
}

export function stepWright(wright, walk, dt) {
  wright.angle = wrapAngle(wright.angle + walk * WRIGHT.walkSpeed * dt);
  wright.cooldown = Math.max(0, wright.cooldown - dt);
  wright.invuln = Math.max(0, wright.invuln - dt);
  wright.kick = Math.max(0, wright.kick - dt * 4);
}

export function canFire(wright) {
  return wright.cooldown <= 0;
}

export function markFired(wright) {
  wright.cooldown = WRIGHT.fireCooldown;
  wright.kick = 1;
}

export function hurtWright(wright, reason) {
  if (wright.invuln > 0) return false;
  wright.invuln = WRIGHT.invulnTime;
  wright.kick = 1;
  wright.lastHurt = reason;
  return true;
}
