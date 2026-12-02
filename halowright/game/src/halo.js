// Polar helpers and the iron ring itself: cracks, attached plates, smash sectors.

import { CORE, RIM_RADIUS } from './config.js';

export function wrapAngle(angle) {
  const turn = Math.PI * 2;
  let value = angle % turn;
  if (value < 0) value += turn;
  return value;
}

export function shortestDelta(from, to) {
  let delta = wrapAngle(to - from);
  if (delta > Math.PI) delta -= Math.PI * 2;
  return delta;
}

export function polar(angle, radius, origin = CORE) {
  return {
    x: origin.x + Math.cos(angle) * radius,
    y: origin.y + Math.sin(angle) * radius,
  };
}

export function bearing(x, y, origin = CORE) {
  return Math.atan2(y - origin.y, x - origin.x);
}

export function radiusOf(x, y, origin = CORE) {
  const dx = x - origin.x;
  const dy = y - origin.y;
  return Math.hypot(dx, dy);
}

export function arcContains(centre, halfWidth, angle) {
  return Math.abs(shortestDelta(centre, angle)) <= halfWidth;
}

export function createHalo() {
  return {
    radius: RIM_RADIUS,
    cracks: [],
    attached: [],
    shake: 0,
    flash: 0,
  };
}

export function resetHalo(halo) {
  halo.cracks.length = 0;
  halo.attached.length = 0;
  halo.shake = 0;
  halo.flash = 0;
}

export function attachPlate(halo, plate) {
  halo.attached.push({
    angle: plate.angle,
    arc: plate.arc,
    patina: plate.patina,
  });
}

export function crackHalo(halo, angle, stream) {
  halo.cracks.push({
    angle: wrapAngle(angle),
    width: 0.18 + stream.float(0, 0.1),
    age: 0,
  });
  halo.shake = 1;
  halo.flash = 1;
}

export function stepHalo(halo, dt) {
  halo.shake = Math.max(0, halo.shake - dt * 3.2);
  halo.flash = Math.max(0, halo.flash - dt * 2.4);
  for (let index = 0; index < halo.cracks.length; index += 1) {
    halo.cracks[index].age += dt;
  }
}

export function isCrackedSector(halo, angle) {
  for (let index = 0; index < halo.cracks.length; index += 1) {
    const crack = halo.cracks[index];
    if (arcContains(crack.angle, crack.width * 0.55, angle)) return true;
  }
  return false;
}
