// Deterministic screenshot hooks. Each named shot runs the real simulation
// from a seed, steered by a simple wright autopilot, then freezes the frame.

import { CORE, RIM_RADIUS, SCREEN, STEP, VIEW } from './config.js';
import { polar, shortestDelta } from './halo.js';
import { isPeakTemper, livePlates, spawnPlate } from './plates.js';
import { beginPlay, resetRun, stepRun } from './sim.js';

const COVER_SECONDS = 18;
const MID_SECONDS = 36;
const THREAT_SECONDS = 48;
const OVER_SECONDS = 90;

function autopilot(run) {
  const plates = livePlates(run.plates);
  let target = null;
  let best = 999;
  for (let index = 0; index < plates.length; index += 1) {
    const plate = plates[index];
    const error = Math.abs(shortestDelta(run.wright.angle, plate.angle));
    let cost = error;
    if (plate.diving) cost -= 1.5;
    else if (isPeakTemper(plate)) cost -= 0.8;
    if (cost < best) {
      best = cost;
      target = plate;
    }
  }
  if (!target) {
    return { walk: 0, fire: false, aimX: CORE.x, aimY: CORE.y - 200, start: false, restart: false };
  }
  const delta = shortestDelta(run.wright.angle, target.angle);
  const walk = delta > 0.05 ? 1 : delta < -0.05 ? -1 : 0;
  const aim = polar(target.angle, target.radius);
  const lined = Math.abs(delta) < 0.16;
  return { walk, fire: lined, aimX: aim.x, aimY: aim.y, start: false, restart: false };
}

function playFor(run, seconds) {
  playSeek(run, seconds, seconds, () => false);
}

function playSeek(run, minSeconds, maxSeconds, wanted) {
  const min = Math.floor(minSeconds / STEP);
  const max = Math.floor(maxSeconds / STEP);
  let found = false;
  for (let index = 0; index < max; index += 1) {
    const status = stepRun(run, autopilot(run), STEP);
    if (index >= min && wanted(run)) {
      found = true;
      break;
    }
    if (status === 'over') break;
  }
  return found;
}

function countLive(run) {
  return livePlates(run.plates).length;
}

function countDive(run) {
  let total = 0;
  for (let index = 0; index < run.plates.length; index += 1) {
    if (run.plates[index].diving && !run.plates[index].smashed) total += 1;
  }
  return total;
}

function countPeak(run) {
  let total = 0;
  const plates = livePlates(run.plates);
  for (let index = 0; index < plates.length; index += 1) {
    if (isPeakTemper(plates[index])) total += 1;
  }
  return total;
}

function forceDive(run) {
  let plate = livePlates(run.plates)[0];
  if (!plate) {
    plate = spawnPlate(run.stream, run.wave, {
      angle: run.wright.angle + 0.42,
      temper: 1.14,
      radius: RIM_RADIUS + 78,
    });
    run.plates.push(plate);
  }
  plate.diving = true;
  plate.warning = 1;
  plate.temper = Math.max(plate.temper, 1.12);
  plate.radius = Math.min(plate.radius, RIM_RADIUS + 86);
}

function forceOver(run, score, wave, reason) {
  run.screen = SCREEN.OVER;
  run.lives = 0;
  run.score = score;
  run.finalScore = score;
  run.wave = wave;
  run.lastDeath = reason;
  run.bestCombo = Math.max(run.bestCombo, 2.25);
  run.banner = '';
}

export function readShotQuery(search) {
  const params = new URLSearchParams(search);
  const name = params.get('shot') || '';
  const seedValue = Number(params.get('seed') || '4');
  const seed = Number.isFinite(seedValue) && seedValue !== 0 ? seedValue : 4;
  return { name, seed };
}

export function stageShot(name, run, seed) {
  resetRun(run, seed);
  beginPlay(run);
  if (name === 'midplay' || name === 'play') {
    playSeek(run, 20, MID_SECONDS, (state) => (
      countLive(state) >= 3 && state.wave >= 2 && (countPeak(state) >= 1 || state.halo.attached.length >= 6)
    ));
  } else if (name === 'threat') {
    const found = playSeek(run, 16, THREAT_SECONDS, (state) => (
      state.screen !== SCREEN.OVER && countDive(state) >= 1 && state.halo.cracks.length >= 1
    ));
    if (run.screen !== SCREEN.OVER && countDive(run) === 0) forceDive(run);
    if (run.screen !== SCREEN.OVER && run.lives > 1) run.lives = 1;
    void found;
  } else if (name === 'over' || name === 'end') {
    playFor(run, OVER_SECONDS);
    if (run.screen !== SCREEN.OVER) {
      forceOver(run, Math.max(run.score, 1480), Math.max(run.wave, 3), 'SMASHED BY A DIVING PLATE');
    }
  } else {
    playSeek(run, 10, COVER_SECONDS, (state) => (
      countLive(state) >= 2 && state.lives === 3 && state.halo.attached.length >= 2
    ));
  }
  return {
    screen: run.screen,
    score: run.score,
    view: VIEW,
  };
}
