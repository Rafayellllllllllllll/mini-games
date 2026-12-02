// Halowright entry: cabinet loop, instant restart, and screenshot freeze frames.

import { MAX_FRAME, SCREEN, STEP, VIEW } from './config.js';
import { createForgeAudio } from './audio.js';
import { createInput } from './input.js';
import { drawFrame, forceCabinetSize, resizeCabinet } from './render.js';
import { beginPlay, createRun, resetRun, stepRun } from './sim.js';
import { readShotQuery, stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createForgeAudio();
const input = createInput(canvas, VIEW);
const query = readShotQuery(location.search);
const shotMode = Boolean(query.name);

const run = createRun(query.seed);
let residual = 0;
let lastStamp = performance.now();
let frozen = false;
window.__shotReady = false;

function announce() {
  if (!status) return;
  if (run.screen === SCREEN.TITLE) {
    status.textContent = 'Halowright. Click or press Enter to forge.';
  } else if (run.screen === SCREEN.OVER) {
    status.textContent = `Halo broken. Final score ${run.finalScore}. Press R or click to forge again.`;
  } else {
    status.textContent = `Score ${run.score}, lives ${run.lives}, ring ${run.wave}.`;
  }
}

function beginOrRestart() {
  // Live runs vary the seed so each forge is a new orbit; shot hooks stay fixed.
  const seed = shotMode ? query.seed : ((Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0) || 1;
  resetRun(run, seed);
  beginPlay(run);
  if (!shotMode) audio.startDrone();
  announce();
}

function tick(stamp) {
  const raw = Math.min(MAX_FRAME, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!frozen) {
    residual += raw;
    const frame = input.snapshot();
    if (run.screen === SCREEN.TITLE && (frame.start || frame.fire || frame.restart)) {
      audio.unlock();
      beginOrRestart();
    } else if (run.screen === SCREEN.OVER && frame.restart) {
      audio.unlock();
      beginOrRestart();
    } else if (run.screen === SCREEN.PLAY) {
      if (frame.fire) audio.unlock();
      const before = { lives: run.lives, score: run.score, screen: run.screen, pinned: run.pinnedThisWave };
      while (residual >= STEP) {
        stepRun(run, frame, STEP);
        residual -= STEP;
      }
      if (run.score > before.score) audio.pin(run.combo > 1);
      else if (frame.fire) audio.rivet();
      if (run.lives < before.lives) audio.hurt();
      if (run.screen === SCREEN.OVER && before.screen !== SCREEN.OVER) audio.over();
    } else {
      residual = 0;
    }
  }

  const ratio = shotMode ? 1 : resizeCabinet(canvas, VIEW);
  if (shotMode) forceCabinetSize(canvas, VIEW.width, VIEW.height, 1);
  drawFrame(ctx, run, ratio, lastAim.x, lastAim.y);
  announce();
  if (!frozen) requestAnimationFrame(tick);
}

const lastAim = { x: VIEW.width * 0.5, y: VIEW.height * 0.2 };

// Keep the live cursor without draining click edges twice in one frame.
const originalSnapshot = input.snapshot;
input.snapshot = () => {
  const frame = originalSnapshot();
  lastAim.x = frame.aimX;
  lastAim.y = frame.aimY;
  return frame;
};

if (shotMode) {
  audio.mute(true);
  stageShot(query.name, run, query.seed);
  forceCabinetSize(canvas, VIEW.width, VIEW.height, 1);
  const aim = liveAimFromRun();
  lastAim.x = aim.x;
  lastAim.y = aim.y;
  drawFrame(ctx, run, 1, aim.x, aim.y);
  frozen = true;
  window.__shotReady = true;
  announce();
} else {
  resizeCabinet(canvas, VIEW);
  window.addEventListener('resize', () => resizeCabinet(canvas, VIEW));
  requestAnimationFrame(tick);
}

function liveAimFromRun() {
  if (run.plates.length > 0) {
    const plate = run.plates[0];
    const point = { x: 640 + Math.cos(plate.angle) * plate.radius, y: 404 + Math.sin(plate.angle) * plate.radius };
    return point;
  }
  return { x: VIEW.width * 0.5, y: 160 };
}
