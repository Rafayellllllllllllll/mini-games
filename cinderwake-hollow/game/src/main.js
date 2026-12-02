// Boot and the one loop: input, a fixed 1/60 s step, and the painter. ?shot= stages a still.
import { BEST_KEY, STEP } from './config.js';
import { ACTION_CANCEL, ACTION_CONFIRM, ACTION_CRAFT, ACTION_GATHER, ACTION_LANTERN, ACTION_PAUSE, ACTION_SWING, ACTION_USE, createInput } from './input.js';
import { createWorld, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, confirmPlace, nearestResource, tryCraft, useOrStoke } from './world.js';
import { createRenderer, craftHit, inventoryHit } from './render.js';
import { createAudio } from './audio.js';
import { recipes } from './craft.js';
import { GATHER_RANGE } from './config.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private windows may refuse storage; the best then lasts this visit only.
  }
}

function announce(message) {
  if (status) status.textContent = message;
}

function toWorld(cssX, cssY, cssW, cssH) {
  return renderer.toWorld(cssX, cssY, cssW, cssH);
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, Math.max(1, world.nightsLived));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toWorld);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.reset();
    world.screen = SCREEN_PLAY;
    accumulator = 0;
    audio.start();
    announce('Cinderwake Hollow. Gather by day. Keep a light through the night.');
  }

  function endIfNeeded() {
    if (world.screen === SCREEN_OVER) {
      if (world.nightsLived > best) {
        best = world.nightsLived;
        saveBest(best);
      }
      audio.setNight(false);
      announce(`The watch ends. Nights kept ${world.nightsLived}. Score ${world.score}.`);
    }
  }

  function handle(ui, dt) {
    const flags = ui.flags;
    const mouse = input.mouse;
    world.ghostX = mouse.wx;
    world.ghostY = mouse.wy;

    if (flags & ACTION_CONFIRM && (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (world.screen === SCREEN_TITLE) {
      if (ui.clicked) startGame();
      return;
    }
    if (flags & ACTION_PAUSE && world.screen === SCREEN_PLAY) {
      world.screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (world.screen === SCREEN_PAUSED && (flags & (ACTION_PAUSE | ACTION_CONFIRM))) {
      world.screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (world.screen !== SCREEN_PLAY) return;

    if (flags & ACTION_CRAFT) {
      world.craftOpen = !world.craftOpen;
      world.placing = null;
    }
    if (flags & ACTION_CANCEL) {
      world.craftOpen = false;
      world.placing = null;
    }
    if (flags & ACTION_LANTERN) {
      if (world.player.fuel > 0) world.player.lanternOn = !world.player.lanternOn;
    }
    if (flags & ACTION_USE) useOrStoke(world, audio);

    if (ui.slot >= 0) world.inventory.selected = ui.slot;

    if (ui.clicked) {
      const view = hitView(mouse, canvas);
      const inv = inventoryHit(view.x, view.y);
      if (inv >= 0) {
        world.inventory.selected = inv;
        return;
      }
      if (world.craftOpen) {
        const recipeIndex = craftHit(view.x, view.y);
        if (recipeIndex >= 0) {
          tryCraft(world, recipes()[recipeIndex], mouse.wx, mouse.wy, audio);
          return;
        }
      }
      if (world.placing) {
        confirmPlace(world, mouse.wx, mouse.wy, audio);
        return;
      }
      const node = nearestResource(world, world.player.x, world.player.y, GATHER_RANGE + 10);
      const clickNode = nearestResource(world, mouse.wx, mouse.wy, 28);
      if (clickNode && node === clickNode) {
        // gathering is held below while the button stays down
      } else if (Math.hypot(mouse.wx - world.player.x, mouse.wy - world.player.y) < 70) {
        if (world.player.swing <= 0) {
          world.player.swing = 0.34;
          audio.swing();
        }
      }
    }
    if (ui.rightClicked && world.placing) world.placing = null;

    if ((flags & ACTION_SWING) && world.player.swing <= 0 && !world.craftOpen) {
      world.player.swing = 0.34;
      audio.swing();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const ui = input.takeActions();
    handle(ui);
    if (world.screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const gathering = input.mouse.down || input.held('e') || ui.flags & ACTION_GATHER;
        world.step(STEP, {
          axis: input.axis(),
          slot: -1,
          gathering,
          onGather: () => audio.gather(),
        });
        accumulator -= STEP;
        endIfNeeded();
        if (world.screen !== SCREEN_PLAY) break;
      }
      audio.setNight(world.phase.name === 'night' || world.phase.name === 'dusk');
    } else {
      accumulator = 0;
      if (world.screen === SCREEN_TITLE) {
        world.animTime += STEP;
        world.time += STEP * 0.25;
        world.phase = { ...world.phase };
      }
    }
    renderer.draw(world, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.screen === SCREEN_PLAY) {
      world.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Cinderwake Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

function hitView(mouse, target) {
  const rect = target.getBoundingClientRect();
  const dprX = 1;
  const scale = renderer.view.scale || 1;
  const ox = renderer.view.ox || 0;
  const oy = renderer.view.oy || 0;
  const cssW = rect.width;
  const cssH = rect.height;
  const bw = target.width;
  const bh = target.height;
  const sx = (mouse.x / cssW) * bw;
  const sy = (mouse.y / cssH) * bh;
  return { x: (sx - ox) / scale, y: (sy - oy) / scale, dprX };
}

if (shot) runShot(shot);
else runGame();
