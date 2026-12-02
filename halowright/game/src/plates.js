// Drift-plates on the outer orbit. They temper as they wait, then dive
// at the rim if they are not pinned in time.

import { ORBIT_RADIUS, PLATE, RIM_RADIUS } from './config.js';
import { arcContains, wrapAngle } from './halo.js';

let nextId = 1;

export function resetPlateIds() {
  nextId = 1;
}

export function spawnPlate(stream, wave, overrides = {}) {
  const twin = overrides.twin ?? (wave >= 3 && stream.next() < Math.min(0.12 + wave * 0.03, 0.42));
  const clockwise = overrides.spin ?? stream.sign() * stream.float(0.42, 0.78 + Math.min(wave, 8) * 0.05);
  const plate = {
    id: nextId,
    angle: overrides.angle ?? stream.float(0, Math.PI * 2),
    radius: overrides.radius ?? ORBIT_RADIUS + stream.float(-8, 10),
    spin: clockwise,
    arc: overrides.arc ?? PLATE.arc * stream.float(0.9, 1.12),
    socketArc: PLATE.socketArc,
    temper: overrides.temper ?? stream.float(0, 0.2),
    patience: overrides.patience ?? PLATE.patience - Math.min(wave, 10) * 0.28,
    age: 0,
    diving: false,
    locked: false,
    smashed: false,
    hitsNeeded: twin ? 2 : 1,
    hits: 0,
    patina: stream.float(0, 1),
    warning: 0,
  };
  nextId += 1;
  return plate;
}

export function plateSocketHit(plate, angle, radius) {
  if (plate.locked || plate.smashed) return false;
  const onArc = arcContains(plate.angle, plate.arc * 0.5, angle);
  if (!onArc) return false;
  const near = Math.abs(radius - plate.radius) <= PLATE.thickness * 1.6;
  if (!near) return false;
  return arcContains(plate.angle, plate.socketArc * 0.5, angle);
}

export function plateBodyHit(plate, angle, radius) {
  if (plate.locked || plate.smashed) return false;
  if (!arcContains(plate.angle, plate.arc * 0.55, angle)) return false;
  return Math.abs(radius - plate.radius) <= PLATE.thickness * 1.8;
}

export function isPeakTemper(plate) {
  return plate.temper >= PLATE.peakStart && plate.temper <= PLATE.peakEnd;
}

export function isOverheated(plate) {
  return plate.temper > PLATE.peakEnd;
}

export function stepPlates(plates, dt) {
  for (let index = 0; index < plates.length; index += 1) {
    const plate = plates[index];
    if (plate.locked || plate.smashed) continue;
    plate.age += dt;
    if (!plate.diving) {
      plate.angle = wrapAngle(plate.angle + plate.spin * dt);
      plate.temper = Math.min(PLATE.overheat, plate.temper + PLATE.temperRise * dt);
      if (plate.age >= plate.patience) {
        plate.diving = true;
        plate.warning = 1;
      }
    } else {
      plate.radius -= PLATE.diveSpeed * dt;
      plate.warning = Math.min(1, plate.warning + dt * 2);
      if (plate.radius <= RIM_RADIUS + 8) {
        plate.smashed = true;
      }
    }
  }
}

export function livePlates(plates) {
  const live = [];
  for (let index = 0; index < plates.length; index += 1) {
    const plate = plates[index];
    if (!plate.locked && !plate.smashed) live.push(plate);
  }
  return live;
}

export function sweepResolved(plates) {
  for (let index = plates.length - 1; index >= 0; index -= 1) {
    const plate = plates[index];
    if (plate.locked || plate.smashed) plates.splice(index, 1);
  }
}
