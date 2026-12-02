// Sizes, day-night timings, item catalogue, recipes and palette for Cinderwake Hollow.
export const VIEW = Object.freeze({ width: 1280, height: 720 });

export const TILE = 40;
export const MAP_W = 56;
export const MAP_H = 56;

/** Full day-night loop in seconds of game time. */
export const CYCLE = 140;
export const PHASES = Object.freeze({
  day: { start: 0, end: 52 },
  dusk: { start: 52, end: 70 },
  night: { start: 70, end: 122 },
  dawn: { start: 122, end: 140 },
});

export const STEP = 1 / 60;
export const PLAYER_SPEED = 118;
export const PLAYER_RADIUS = 13;
export const GATHER_RANGE = 36;
export const GATHER_TIME = 0.42;
export const SWING_TIME = 0.34;
export const SWING_RANGE = 54;
export const LANTERN_LIGHT = 168;
export const HEARTH_LIGHT = 210;
export const INVENTORY_SIZE = 8;

export const STAT = Object.freeze({
  healthMax: 100,
  hungerMax: 100,
  fuelMax: 100,
  hungerDay: 0.42,
  hungerNight: 0.95,
  hungerColdBonus: 0.55,
  starveDps: 6,
  coldDps: 3.2,
  mothDps: 7.5,
  crabDamage: 14,
  roastHunger: 36,
  wickFuel: 38,
});

export const TILE_KIND = Object.freeze({
  brine: 1,
  pool: 2,
  salt: 3,
  basalt: 4,
  warm: 5,
  seam: 6,
  ash: 7,
});

export const ITEM = Object.freeze({
  emberkelp: { id: 'emberkelp', name: 'Emberkelp', stack: 16 },
  driftAsh: { id: 'driftAsh', name: 'Drift-ash', stack: 16 },
  driftwood: { id: 'driftwood', name: 'Driftwood', stack: 12 },
  stone: { id: 'stone', name: 'Stone', stack: 16 },
  wick: { id: 'wick', name: 'Wick', stack: 8 },
  roastedKelp: { id: 'roastedKelp', name: 'Roasted kelp', stack: 8 },
});

export const RESOURCE = Object.freeze({
  emberkelp: { item: 'emberkelp', stock: 3, radius: 16 },
  driftAsh: { item: 'driftAsh', stock: 3, radius: 14 },
  driftwood: { item: 'driftwood', stock: 2, radius: 15 },
  stone: { item: 'stone', stock: 3, radius: 13 },
});

export const BUILD = Object.freeze({
  windbreak: { id: 'windbreak', name: 'Windbreak', radius: 22, block: true },
  hearth: { id: 'hearth', name: 'Wick-hearth', radius: 26, light: HEARTH_LIGHT },
});

export const RECIPE = Object.freeze([
  {
    id: 'wick',
    name: 'Wick',
    kind: 'item',
    item: 'wick',
    needs: { driftAsh: 1, emberkelp: 1 },
    hint: 'Lantern fuel, or a hearth heart.',
  },
  {
    id: 'roastedKelp',
    name: 'Roasted kelp',
    kind: 'item',
    item: 'roastedKelp',
    needs: { emberkelp: 1 },
    near: 'hearth',
    hint: 'Cook at a lit wick-hearth to stay fed.',
  },
  {
    id: 'windbreak',
    name: 'Windbreak',
    kind: 'build',
    build: 'windbreak',
    needs: { driftwood: 2, stone: 2 },
    hint: 'Turns the night wind and slows glass-crabs.',
  },
  {
    id: 'hearth',
    name: 'Wick-hearth',
    kind: 'build',
    build: 'hearth',
    needs: { stone: 3, driftwood: 2, wick: 1 },
    hint: 'Warmth, cooking, and a light moths will not cross.',
  },
]);

export const COLOR = Object.freeze({
  health: '#e35a4a',
  hunger: '#e0a24a',
  fuel: '#f2d36b',
  hudInk: '#f4efe4',
  hudDim: '#cbbfa8',
  hudStone: '#2b241f',
  hudEdge: '#8a7054',
});

export const BEST_KEY = 'cinderwake-hollow-best-nights';
