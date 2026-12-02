// The run itself: score, lives, waves, collisions and the reason for each death.

import { CORE, SCORE, SCREEN, WRIGHT } from './config.js';
import { createStream } from './random.js';
import { attachPlate, bearing, crackHalo, createHalo, polar, radiusOf, resetHalo, shortestDelta, stepHalo } from './halo.js';
import { canFire, createWright, hurtWright, markFired, resetWright, stepWright, wrightPoint } from './wright.js';
import { clearRivets, createRivetBelt, fireRivet, stepRivets } from './rivet.js';
import { isOverheated, isPeakTemper, livePlates, plateBodyHit, plateSocketHit, resetPlateIds, spawnPlate, stepPlates } from './plates.js';
import { burstSlag, clearSlag, createSlag, slagHitsWright, stepSlag } from './slag.js';
import { describeWave, restAfterWave, spawnInterval, waveHasCrossSpin, waveQuota } from './wave.js';

export function createRun(seed) {
  return resetRun(emptyRun(), seed);
}

function emptyRun() {
  return {
    seed: 1,
    stream: createStream(1),
    screen: SCREEN.TITLE,
    halo: createHalo(),
    wright: createWright(),
    rivets: createRivetBelt(),
    plates: [],
    slag: createSlag(),
    score: 0,
    lives: WRIGHT.maxLives,
    wave: 1,
    combo: 1,
    comboLeft: 0,
    bestCombo: 1,
    queued: 0,
    spawnWait: 0,
    restLeft: 0,
    pinnedThisWave: 0,
    smashedThisWave: 0,
    quota: 0,
    banner: '',
    bannerTime: 0,
    lastDeath: '',
    finalScore: 0,
    time: 0,
    started: false,
  };
}

export function resetRun(run, seed) {
  run.seed = seed;
  run.stream = createStream(seed);
  run.screen = SCREEN.TITLE;
  resetHalo(run.halo);
  resetWright(run.wright);
  clearRivets(run.rivets);
  run.plates.length = 0;
  clearSlag(run.slag);
  resetPlateIds();
  run.score = 0;
  run.lives = WRIGHT.maxLives;
  run.wave = 1;
  run.combo = 1;
  run.comboLeft = 0;
  run.bestCombo = 1;
  run.queued = 0;
  run.spawnWait = 0;
  run.restLeft = 0;
  run.pinnedThisWave = 0;
  run.smashedThisWave = 0;
  run.quota = 0;
  run.banner = '';
  run.bannerTime = 0;
  run.lastDeath = '';
  run.finalScore = 0;
  run.time = 0;
  run.started = false;
  return run;
}

export function beginPlay(run) {
  run.screen = SCREEN.PLAY;
  run.started = true;
  startWave(run, 1);
}

function startWave(run, wave) {
  run.wave = wave;
  run.quota = waveQuota(wave);
  run.queued = run.quota;
  run.spawnWait = 0.35;
  run.restLeft = 0;
  run.pinnedThisWave = 0;
  run.smashedThisWave = 0;
  raiseBanner(run, `RING ${String(wave).padStart(2, '0')}  ${describeWave(wave)}`);
}

function raiseBanner(run, text) {
  run.banner = text;
  run.bannerTime = 2.1;
}

function addScore(run, base) {
  const gained = Math.round(base * run.combo);
  run.score += gained;
  return gained;
}

function bumpCombo(run, peak) {
  if (peak) {
    run.combo = Math.min(SCORE.comboCap, run.combo + SCORE.comboStep);
    if (run.combo > run.bestCombo) run.bestCombo = run.combo;
  } else {
    run.combo = 1;
  }
  run.comboLeft = SCORE.comboWindow;
}

function loseLife(run, reason) {
  if (!hurtWright(run.wright, reason)) return;
  run.lives -= 1;
  run.lastDeath = reason;
  run.combo = 1;
  run.comboLeft = 0;
  raiseBanner(run, reason);
  if (run.lives <= 0) {
    run.lives = 0;
    run.finalScore = run.score;
    run.screen = SCREEN.OVER;
  }
}

function pinPlate(run, plate, kind) {
  plate.hits += 1;
  if (plate.hits < plate.hitsNeeded) {
    plate.temper = Math.min(plate.temper + 0.08, 1);
    raiseBanner(run, 'RIM SET — one more rivet');
    return 'set';
  }
  plate.locked = true;
  plate.linger = 0.2;
  attachPlate(run.halo, plate);
  run.pinnedThisWave += 1;
  let base = SCORE.coldPin;
  if (kind === 'dive') base = SCORE.divePin;
  else if (kind === 'peak') base = SCORE.peakPin;
  else if (kind === 'late') base = SCORE.latePin;
  if (plate.hitsNeeded > 1) base += SCORE.twinBonus;
  addScore(run, base);
  bumpCombo(run, kind === 'peak' || kind === 'dive');
  return kind;
}

function smashPlate(run, plate) {
  plate.smashed = true;
  run.smashedThisWave += 1;
  crackHalo(run.halo, plate.angle, run.stream);
  burstSlag(run.slag, plate.angle, run.halo.radius, run.stream, 10, true);
  const wright = wrightPoint(run.wright);
  const smashAt = polar(plate.angle, run.halo.radius);
  const near = Math.hypot(wright.x - smashAt.x, wright.y - smashAt.y) < 64
    || Math.abs(shortestDelta(run.wright.angle, plate.angle)) < 0.38;
  if (near) loseLife(run, 'SMASHED BY A DIVING PLATE');
  else raiseBanner(run, 'THE RIM TAKES A CRACK');
}

function collideRivets(run) {
  let result = '';
  for (let index = 0; index < run.rivets.length; index += 1) {
    const rivet = run.rivets[index];
    if (rivet.spent) continue;
    const angle = bearing(rivet.x, rivet.y, CORE);
    const radius = radiusOf(rivet.x, rivet.y, CORE);
    for (let p = 0; p < run.plates.length; p += 1) {
      const plate = run.plates[p];
      if (plateSocketHit(plate, angle, radius)) {
        rivet.spent = true;
        const kind = plate.diving ? 'dive' : isPeakTemper(plate) ? 'peak' : isOverheated(plate) ? 'late' : 'cold';
        result = pinPlate(run, plate, kind);
        if (isOverheated(plate)) burstSlag(run.slag, plate.angle, plate.radius, run.stream, 6, true);
        break;
      }
      if (plateBodyHit(plate, angle, radius)) {
        rivet.spent = true;
        burstSlag(run.slag, angle, radius, run.stream, 3, true);
        result = 'glance';
        break;
      }
    }
  }
  return result;
}

function maybeSpawn(run, dt) {
  if (run.restLeft > 0) {
    run.restLeft -= dt;
    if (run.restLeft <= 0) startWave(run, run.wave + 1);
    return;
  }
  if (run.queued <= 0) {
    if (livePlates(run.plates).length === 0) {
      addScore(run, SCORE.waveClear);
      if (run.smashedThisWave === 0) addScore(run, SCORE.perfectRing);
      raiseBanner(run, run.smashedThisWave === 0 ? 'PERFECT RING' : 'RING HELD');
      run.restLeft = restAfterWave(run.wave);
    }
    return;
  }
  run.spawnWait -= dt;
  if (run.spawnWait > 0) return;
  const options = { };
  if (waveHasCrossSpin(run.wave) && run.queued % 2 === 0) {
    options.spin = (run.queued % 4 === 0 ? 1 : -1) * run.stream.float(0.5, 0.9 + run.wave * 0.03);
  }
  if (run.plates.length > 0) {
    const last = run.plates[run.plates.length - 1];
    options.angle = last.angle + run.stream.float(0.7, 2.1) * (last.spin >= 0 ? 1 : -1);
  }
  run.plates.push(spawnPlate(run.stream, run.wave, options));
  run.queued -= 1;
  run.spawnWait = spawnInterval(run.wave);
}

export function stepRun(run, input, dt) {
  if (run.screen === SCREEN.TITLE) return 'idle';
  if (run.screen === SCREEN.OVER) return 'over';

  run.time += dt;
  run.bannerTime = Math.max(0, run.bannerTime - dt);
  if (run.bannerTime <= 0) run.banner = '';
  if (run.comboLeft > 0) {
    run.comboLeft -= dt;
    if (run.comboLeft <= 0) run.combo = 1;
  }

  stepWright(run.wright, input.walk, dt);
  if (input.fire && canFire(run.wright)) {
    const origin = wrightPoint(run.wright);
    const muzzle = polar(run.wright.angle, run.wright.radius + 20);
    fireRivet(run.rivets, muzzle.x, muzzle.y, input.aimX, input.aimY);
    markFired(run.wright);
  }

  stepRivets(run.rivets, dt);
  const pin = collideRivets(run);
  stepPlates(run.plates, dt);
  for (let index = 0; index < run.plates.length; index += 1) {
    const plate = run.plates[index];
    if (plate.smashed && plate.radius <= run.halo.radius + 10 && !plate.smashHandled) {
      plate.smashHandled = true;
      plate.linger = 0.45;
      smashPlate(run, plate);
    }
    if ((plate.smashed || plate.locked) && plate.linger !== undefined) {
      plate.linger -= dt;
    }
    if (!plate.locked && !plate.smashed && isOverheated(plate) && !plate.diving && run.stream.next() < dt * 0.7) {
      burstSlag(run.slag, plate.angle, plate.radius, run.stream, 1, true);
    }
  }
  stepSlag(run.slag, dt);
  stepHalo(run.halo, dt);

  const body = wrightPoint(run.wright);
  if (run.screen === SCREEN.PLAY && slagHitsWright(run.slag, body, WRIGHT.bodyRadius)) {
    loseLife(run, 'BURNED BY SLAG');
  }

  maybeSpawn(run, dt);
  dropResolvedPlates(run.plates);
  return run.screen === SCREEN.OVER ? 'over' : 'play';
}

function dropResolvedPlates(plates) {
  for (let index = plates.length - 1; index >= 0; index -= 1) {
    const plate = plates[index];
    const lingering = plate.linger !== undefined && plate.linger > 0;
    if ((plate.locked || plate.smashed) && !lingering) plates.splice(index, 1);
  }
}

export function aimAtCursor(run, aimX, aimY) {
  return { x: aimX, y: aimY, from: wrightPoint(run.wright) };
}
