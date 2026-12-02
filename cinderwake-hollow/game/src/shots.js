// Deterministic screenshot tableaux for ?shot=cover|day-gather|build|night-threat (and seed).
import { CYCLE, PHASES } from './config.js';
import { addItem, createInventory } from './inventory.js';
import { makeCrab, makeMoth } from './threats.js';
import { SCREEN_PLAY } from './world.js';

const SHOT_TIME = 1.25;

export function shotNames() {
  return ['cover', 'day-gather', 'build', 'night-threat'];
}

export function normalizeShot(name) {
  const raw = String(name || 'cover').toLowerCase();
  if (raw === '1-cover' || raw === 'start' || raw === 'cover') return 'cover';
  if (raw === '2-day-gather' || raw === 'day' || raw === 'day-gather' || raw === 'gather') return 'day-gather';
  if (raw === '3-build' || raw === 'build' || raw === 'craft') return 'build';
  if (raw === '4-night-threat' || raw === 'night' || raw === 'night-threat' || raw === 'end') return 'night-threat';
  return 'cover';
}

/**
 * Stage a named still using the real world, items, buildings and threats so the official
 * frames show a character, day or night, health and hunger, inventory, a gathered pile,
 * a built hearth or windbreak, and a threat — all from this game's own draw path.
 */
export function stageShot(name, world) {
  const shot = normalizeShot(name);
  world.reset();
  world.screen = SCREEN_PLAY;
  world.craftOpen = false;
  world.placing = null;
  world.animTime = SHOT_TIME;
  world.floats = [];
  const spawn = world.spawn;
  const player = world.player;
  player.x = spawn.x + 20;
  player.y = spawn.y + 10;
  player.facing = 1;
  player.lanternOn = true;
  player.stepPhase = 1.2;
  player.swing = 0;
  player.gather = 0;
  player.invuln = 0;
  player.hurtFlash = 0;

  if (shot === 'day-gather') stageDayGather(world, spawn);
  else if (shot === 'build') stageBuild(world, spawn);
  else if (shot === 'night-threat') stageNight(world, spawn);
  else stageCover(world, spawn);

  world.phase = {
    ...world.phase,
    time: ((world.time % CYCLE) + CYCLE) % CYCLE,
  };
  centerCamera(world, player.x, player.y);
  world.hint = '';
  return shot;
}

function stageCover(world, spawn) {
  world.time = PHASES.dusk.start + 8;
  world.phase = Object.assign(world.phase, { name: 'dusk', ambient: 0.42, tide: 0.52, time: world.time });
  const p = world.player;
  p.health = 78;
  p.hunger = 64;
  p.fuel = 58;
  p.facing = 1;
  p.x = spawn.x + 36;
  p.y = spawn.y + 18;
  fillPack(world, { emberkelp: 4, driftAsh: 3, driftwood: 3, stone: 3, wick: 2, roastedKelp: 1 });
  world.inventory.selected = 0;
  world.buildings = [
    { kind: 'hearth', x: spawn.x - 86, y: spawn.y + 6, fuel: 70, lit: true, life: 1 },
    { kind: 'windbreak', x: spawn.x - 128, y: spawn.y - 28, fuel: 0, lit: false, life: 1 },
  ];
  world.built = 2;
  world.gathered = 14;
  world.nightsLived = 1;
  world.score = 186;
  world.threats = [
    makeCrab(spawn.x + 150, spawn.y + 86, world.rng),
  ];
  world.threats[0].alert = 1;
  world.threats[0].sidle = 0.8;
  world.floats = [{ x: spawn.x + 70, y: spawn.y + 70, text: 'Emberkelp', color: '#f4efe4', life: 0.9 }];
  world.hint = '';
}

function stageDayGather(world, spawn) {
  world.time = 18;
  world.phase = Object.assign(world.phase, { name: 'day', ambient: 1, tide: 0.08, time: 18 });
  const p = world.player;
  p.health = 96;
  p.hunger = 82;
  p.fuel = 80;
  p.lanternOn = true;
  p.x = spawn.x + 64;
  p.y = spawn.y + 78;
  p.facing = 1;
  p.gather = 0.3;
  fillPack(world, { emberkelp: 3, driftAsh: 1, driftwood: 1, stone: 2 });
  world.inventory.selected = 0;
  world.gathered = 7;
  world.nightsLived = 0;
  world.score = 14;
  const kelp = world.resources.find((n) => n.kind === 'emberkelp' && n.stock > 0 && Math.hypot(n.x - p.x, n.y - p.y) < 160)
    || world.resources.find((n) => n.kind === 'emberkelp' && n.stock > 0);
  if (kelp) {
    kelp.x = p.x + 26;
    kelp.y = p.y + 10;
    kelp.stock = 2;
    world.gatherTarget = kelp;
  }
  world.buildings = [];
  world.threats = [];
  world.floats = [{ x: p.x + 20, y: p.y - 28, text: 'Emberkelp', color: '#f4efe4', life: 1 }];
  world.hint = 'Gather emberkelp while the tide is out.';
}

function stageBuild(world, spawn) {
  world.time = 40;
  world.phase = Object.assign(world.phase, { name: 'day', ambient: 0.92, tide: 0.16, time: 40 });
  const p = world.player;
  p.health = 88;
  p.hunger = 70;
  p.fuel = 66;
  p.x = spawn.x + 8;
  p.y = spawn.y + 28;
  p.facing = -1;
  fillPack(world, { emberkelp: 2, driftAsh: 2, driftwood: 2, stone: 4, wick: 1, roastedKelp: 1 });
  world.inventory.selected = 4;
  world.gathered = 12;
  world.built = 1;
  world.nightsLived = 0;
  world.score = 52;
  world.buildings = [
    { kind: 'windbreak', x: spawn.x - 70, y: spawn.y - 36, fuel: 0, lit: false, life: 1 },
  ];
  world.threats = [];
  world.placing = null;
  world.craftOpen = false;
  // A freshly raised hearth, still named on the stone, with a leftover ghost of work.
  world.buildings.push({ kind: 'hearth', x: spawn.x - 40, y: spawn.y + 8, fuel: 80, lit: true, life: 1 });
  world.floats = [{ x: spawn.x - 40, y: spawn.y - 22, text: 'Wick-hearth raised', color: '#f2d36b', life: 1 }];
  world.hint = 'The hearth will keep ash-moths back while it burns.';
}

function stageNight(world, spawn) {
  world.time = PHASES.night.start + 16;
  world.phase = Object.assign(world.phase, { name: 'night', ambient: 0.16, tide: 0.78, time: world.time });
  const p = world.player;
  p.health = 54;
  p.hunger = 38;
  p.fuel = 44;
  p.lanternOn = true;
  p.facing = 1;
  p.x = spawn.x + 24;
  p.y = spawn.y + 16;
  p.swing = 0.18;
  p.hurtFlash = 0.08;
  fillPack(world, { emberkelp: 1, wick: 2, roastedKelp: 2, stone: 1, driftwood: 1 });
  world.inventory.selected = 1;
  world.nightsLived = 1;
  world.gathered = 16;
  world.built = 2;
  world.score = 210;
  world.sawNight = true;
  world.buildings = [
    { kind: 'hearth', x: spawn.x - 90, y: spawn.y - 4, fuel: 36, lit: true, life: 1 },
    { kind: 'windbreak', x: spawn.x - 132, y: spawn.y - 34, fuel: 0, lit: false, life: 1 },
  ];
  const crab = makeCrab(spawn.x + 128, spawn.y + 70, world.rng);
  crab.alert = 1;
  crab.sidle = 1.1;
  const mothA = makeMoth(spawn.x + 80, spawn.y - 70, world.rng);
  mothA.flutter = 1.3;
  mothA.alert = 1;
  const mothB = makeMoth(spawn.x + 40, spawn.y - 110, world.rng);
  mothB.flutter = 2.1;
  world.threats = [crab, mothA, mothB];
  world.floats = [{ x: p.x, y: p.y - 30, text: 'Pinched!', color: '#e35a4a', life: 0.8 }];
  world.hint = 'Keep the light. Swing the lantern.';
}

function fillPack(world, items) {
  world.inventory = createInventory();
  for (const [id, count] of Object.entries(items)) addItem(world.inventory.slots, id, count);
}

function centerCamera(world, x, y) {
  world.camera.x = x - 640;
  world.camera.y = y - 390;
}
