// The hollow itself: a seeded tidal shelf, the day-night clock, gathering, and the step that ties every system together.
import {
  CYCLE,
  GATHER_RANGE,
  GATHER_TIME,
  HEARTH_LIGHT,
  ITEM,
  LANTERN_LIGHT,
  MAP_H,
  MAP_W,
  PHASES,
  RESOURCE,
  STAT,
  STEP,
  SWING_TIME,
  TILE,
  TILE_KIND,
} from './config.js';
import { createRandom, fbm, hash2 } from './random.js';
import { addItem, createInventory, selectedItem } from './inventory.js';
import { canMake, craftItem, placeBuilding, placementClear, recipes } from './craft.js';
import { createPlayer, eatRoast, hurt, movePlayer, stokeLantern } from './player.js';
import { spawnThreats, stepThreats, swingHits } from './threats.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function phaseAt(time) {
  const t = ((time % CYCLE) + CYCLE) % CYCLE;
  let name = 'day';
  if (t >= PHASES.dusk.start && t < PHASES.dusk.end) name = 'dusk';
  else if (t >= PHASES.night.start && t < PHASES.night.end) name = 'night';
  else if (t >= PHASES.dawn.start) name = 'dawn';
  const ambient =
    name === 'day' ? 1 :
    name === 'dusk' ? 0.52 - ((t - PHASES.dusk.start) / (PHASES.dusk.end - PHASES.dusk.start)) * 0.16 :
    name === 'night' ? 0.16 :
    0.34 + ((t - PHASES.dawn.start) / (PHASES.dawn.end - PHASES.dawn.start)) * 0.5;
  const tide =
    name === 'day' ? 0.08 :
    name === 'dusk' ? 0.35 + (t - PHASES.dusk.start) * 0.02 :
    name === 'night' ? 0.78 :
    0.45;
  return { name, time: t, ambient: clamp(ambient, 0.12, 1), tide: clamp(tide, 0, 1) };
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRandom(seed),
    map: { w: MAP_W, h: MAP_H, tiles: new Uint8Array(MAP_W * MAP_H) },
    resources: [],
    buildings: [],
    threats: [],
    floats: [],
    inventory: createInventory(),
    player: createPlayer(0, 0),
    time: 8,
    animTime: 0,
    days: 0,
    nightsLived: 0,
    sawNight: false,
    score: 0,
    gathered: 0,
    built: 0,
    phase: phaseAt(8),
    spawnCool: { crab: 1, moth: 2 },
    camera: { x: 0, y: 0 },
    screen: SCREEN_TITLE,
    overReason: '',
    craftOpen: false,
    placing: null,
    gatherTarget: null,
    messages: [],
    hint: '',
    seedSpecial: seed,
  };

  function tileIndex(col, row) {
    if (col < 0 || row < 0 || col >= MAP_W || row >= MAP_H) return -1;
    return row * MAP_W + col;
  }

  world.tileAt = function tileAt(x, y) {
    const col = Math.floor(x / TILE);
    const row = Math.floor(y / TILE);
    const index = tileIndex(col, row);
    return index < 0 ? TILE_KIND.brine : world.map.tiles[index];
  };

  world.lightAt = function lightAt(x, y) {
    let light = world.phase.ambient;
    const player = world.player;
    if (player.lanternOn && player.fuel > 0) {
      const d = Math.hypot(player.x - x, player.y - 8 - y);
      light = Math.max(light, smoothLight(d, LANTERN_LIGHT) * (0.7 + 0.3 * Math.min(1, player.fuel / 30)));
    }
    for (const building of world.buildings) {
      if (building.kind !== 'hearth' || !building.lit) continue;
      const d = Math.hypot(building.x - x, building.y - y);
      light = Math.max(light, smoothLight(d, HEARTH_LIGHT));
    }
    return clamp(light, 0, 1);
  };

  world.nearHearth = function nearHearth(range) {
    const player = world.player;
    for (const building of world.buildings) {
      if (building.kind === 'hearth' && building.lit && Math.hypot(building.x - player.x, building.y - player.y) <= range) {
        return building;
      }
    }
    return null;
  };

  world.warmth = function warmth() {
    return world.lightAt(world.player.x, world.player.y) >= 0.4 || world.nearHearth(90) !== null;
  };

  world.float = function float(x, y, text, color) {
    world.floats.push({ x, y, text, color: color || '#f4efe4', life: 1.1 });
  };

  world.reset = function reset() {
    world.rng = createRandom(seed);
    generate(world);
    world.resources = [];
    scatterResources(world);
    world.buildings = [];
    world.threats = [];
    world.floats = [];
    world.inventory = createInventory({ wick: 1, emberkelp: 1 });
    world.player = createPlayer(world.spawn.x, world.spawn.y);
    world.time = 8;
    world.animTime = 0;
    world.days = 0;
    world.nightsLived = 0;
    world.sawNight = false;
    world.score = 0;
    world.gathered = 0;
    world.built = 0;
    world.phase = phaseAt(8);
    world.spawnCool = { crab: 2, moth: 3 };
    world.camera.x = world.player.x - 640;
    world.camera.y = world.player.y - 400;
    world.overReason = '';
    world.craftOpen = false;
    world.placing = null;
    world.gatherTarget = null;
    world.hint = 'Gather emberkelp and drift-ash before the dusk tide.';
  };

  world.step = function step(dt, input) {
    const player = world.player;
    const lastName = world.phase.name;
    world.time += dt;
    world.animTime += dt;
    world.phase = phaseAt(world.time);
    if (world.phase.name === 'night') world.sawNight = true;
    if (lastName === 'night' && world.phase.name === 'dawn') {
      world.nightsLived += 1;
      world.days += 1;
      world.score += 100;
      world.float(player.x, player.y - 36, `Dawn ${world.nightsLived}`, '#f2d36b');
      world.hint = 'A night kept. Restoke the hearth and eat.';
    }

    if (input.slot >= 0) world.inventory.selected = input.slot;

    player.invuln = Math.max(0, player.invuln - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    if (player.swing > 0) {
      player.swing -= dt;
      if (player.swing <= SWING_TIME * 0.45 && player.swing + dt > SWING_TIME * 0.45) {
        const hits = swingHits(world);
        if (hits) world.score += hits * 5;
      }
    }

    movePlayer(world, player, input.axis, dt);
    const lookX = player.x + player.facing * 28;
    const lookY = player.y;
    const follow = 6 * dt;
    const wantX = lookX - 640;
    const wantY = lookY - 400;
    world.camera.x += (wantX - world.camera.x) * Math.min(1, follow);
    world.camera.y += (wantY - world.camera.y) * Math.min(1, follow);

    tickNeeds(world, dt);
    spawnThreats(world, dt);
    stepThreats(world, dt);
    tickHearths(world, dt);
    tickGather(world, dt, input);
    tickFloats(world, dt);

    if (player.health <= 0) {
      player.health = 0;
      world.screen = SCREEN_OVER;
      world.overReason = player.hunger <= 0 ? 'Hunger took the last of your strength.' : 'The hollow grew cold.';
    }
  };

  world.reset();
  return world;
}

export function useOrStoke(world, audio) {
  const player = world.player;
  const held = selectedItem(world.inventory);
  if (held?.id === 'roastedKelp' && eatRoast(player, world.inventory)) {
    world.float(player.x, player.y - 26, '+Hunger', '#e0a24a');
    audio?.eat();
    return;
  }
  if (held?.id === 'wick' && stokeLantern(player, world.inventory)) {
    world.float(player.x, player.y - 26, 'Lantern fed', '#f2d36b');
    audio?.craft();
    return;
  }
  const hearth = world.nearHearth(70);
  if (hearth && held?.id === 'wick') {
    if (world.inventory.slots[world.inventory.selected].count > 0) {
      world.inventory.slots[world.inventory.selected].count -= 1;
      if (world.inventory.slots[world.inventory.selected].count <= 0) {
        world.inventory.slots[world.inventory.selected] = null;
      }
      hearth.fuel = Math.min(120, hearth.fuel + 45);
      hearth.lit = true;
      world.float(hearth.x, hearth.y - 30, 'Hearth stoked', '#f2d36b');
      audio?.craft();
    }
  }
}

export function tryCraft(world, recipe, x, y, audio) {
  const near = world.nearHearth(80) !== null;
  if (recipe.kind === 'item') {
    if (craftItem(recipe, world.inventory.slots, near)) {
      world.float(world.player.x, world.player.y - 28, recipe.name, '#f4efe4');
      audio?.craft();
      if (recipe.item === 'wick' || recipe.item === 'roastedKelp') world.score += 8;
      return true;
    }
    if (recipe.near === 'hearth' && !near) world.hint = 'Roast emberkelp at a lit wick-hearth.';
    else world.hint = `Need more for ${recipe.name}.`;
    return false;
  }
  if (!canMake(recipe, world.inventory.slots, false)) {
    world.hint = `Need more for ${recipe.name}.`;
    return false;
  }
  world.placing = recipe;
  world.craftOpen = false;
  world.hint = `Place the ${recipe.name} with a click. Right click cancels.`;
  if (x !== undefined && placementClear(world, recipe.build, x, y)) {
    // leave ghost under the cursor; placement happens on the next confirmed click
  }
  return true;
}

export function confirmPlace(world, x, y, audio) {
  const recipe = world.placing;
  if (!recipe) return false;
  const building = placeBuilding(world, recipe, x, y);
  if (building) {
    world.placing = null;
    world.built += 1;
    world.score += 40;
    world.float(x, y - 28, building.kind === 'hearth' ? 'Wick-hearth raised' : 'Windbreak raised', '#f2d36b');
    world.hint = building.kind === 'hearth' ? 'The hearth will keep ash-moths back while it burns.' : 'Glass-crabs lose their line through a windbreak.';
    audio?.craft();
    return true;
  }
  world.hint = 'Find a clear, dry patch to build.';
  return false;
}

function generate(world) {
  const seed = world.seed;
  const cx = (MAP_W - 1) / 2;
  const cy = (MAP_H - 1) / 2 - 2;
  for (let row = 0; row < MAP_H; row += 1) {
    for (let col = 0; col < MAP_W; col += 1) {
      const nx = (col - cx) / (MAP_W * 0.48);
      const ny = (row - cy) / (MAP_H * 0.46);
      const dist = Math.hypot(nx, ny * 1.05);
      const n = fbm(col * 0.09, row * 0.09, seed);
      const ridge = fbm(col * 0.17 + 8, row * 0.17, seed + 7);
      let height = 0.64 - dist * 0.7 + n * 0.28 - (row / MAP_H) * 0.16;
      let kind;
      if (height < 0.12) kind = TILE_KIND.brine;
      else if (height < 0.2) kind = TILE_KIND.pool;
      else if (height < 0.3) kind = TILE_KIND.salt;
      else if (height > 0.62 && ridge > 0.55 && dist < 0.55) kind = TILE_KIND.seam;
      else if (height > 0.5 && ridge > 0.42 && dist < 0.72) kind = TILE_KIND.warm;
      else if (ridge < 0.32 && height > 0.34 && height < 0.55) kind = TILE_KIND.ash;
      else kind = TILE_KIND.basalt;
      if (col < 1 || row < 1 || col >= MAP_W - 1 || row >= MAP_H - 1) kind = TILE_KIND.brine;
      world.map.tiles[row * MAP_W + col] = kind;
    }
  }
  // A gentle clearing near the south of the shelf so early shots read as a hollow, not a maze.
  const spawnCol = Math.round(cx);
  const spawnRow = Math.round(cy + 4);
  for (let row = spawnRow - 2; row <= spawnRow + 2; row += 1) {
    for (let col = spawnCol - 3; col <= spawnCol + 3; col += 1) {
      const index = row * MAP_W + col;
      if (index >= 0 && index < world.map.tiles.length) {
        const ring = Math.max(Math.abs(row - spawnRow), Math.abs(col - spawnCol));
        world.map.tiles[index] = ring >= 3 ? TILE_KIND.salt : TILE_KIND.basalt;
      }
    }
  }
  world.spawn = { x: (spawnCol + 0.5) * TILE, y: (spawnRow + 0.5) * TILE };
}

function scatterResources(world) {
  const counts = { emberkelp: 0, driftAsh: 0, driftwood: 0, stone: 0 };
  const want = { emberkelp: 28, driftAsh: 20, driftwood: 18, stone: 22 };
  let guard = 0;
  while (guard < 4000 && (counts.emberkelp < want.emberkelp || counts.driftAsh < want.driftAsh || counts.driftwood < want.driftwood || counts.stone < want.stone)) {
    guard += 1;
    const col = 2 + world.rng.int(MAP_W - 4);
    const row = 2 + world.rng.int(MAP_H - 4);
    const kind = world.map.tiles[row * MAP_W + col];
    const x = (col + 0.3 + world.rng.next() * 0.4) * TILE;
    const y = (row + 0.3 + world.rng.next() * 0.4) * TILE;
    if (Math.hypot(x - world.spawn.x, y - world.spawn.y) < 50) continue;
    if (tooClose(world.resources, x, y, 30)) continue;
    let type = null;
    if ((kind === TILE_KIND.salt || kind === TILE_KIND.pool) && counts.emberkelp < want.emberkelp) type = 'emberkelp';
    else if ((kind === TILE_KIND.ash || kind === TILE_KIND.warm) && counts.driftAsh < want.driftAsh) type = 'driftAsh';
    else if ((kind === TILE_KIND.salt || kind === TILE_KIND.basalt) && row > MAP_H * 0.45 && counts.driftwood < want.driftwood) type = 'driftwood';
    else if ((kind === TILE_KIND.basalt || kind === TILE_KIND.warm) && counts.stone < want.stone) type = 'stone';
    if (!type) continue;
    world.resources.push({
      kind: type,
      x,
      y,
      stock: RESOURCE[type].stock,
      wobble: hash2(col, row, world.seed) * Math.PI * 2,
    });
    counts[type] += 1;
  }
  // Guarantee a readable cluster just south-east of spawn for early play and the day-gather shot.
  plantCluster(world, world.spawn.x + 70, world.spawn.y + 86, 'emberkelp', 5, 34);
  plantCluster(world, world.spawn.x - 110, world.spawn.y + 40, 'driftwood', 3, 36);
  plantCluster(world, world.spawn.x - 70, world.spawn.y - 70, 'stone', 4, 32);
  plantCluster(world, world.spawn.x + 120, world.spawn.y - 50, 'driftAsh', 3, 34);
}

function plantCluster(world, cx, cy, kind, count, spread) {
  for (let i = 0; i < count; i += 1) {
    const ang = (i / count) * Math.PI * 2 + 0.3;
    const x = cx + Math.cos(ang) * spread * (0.4 + (i % 3) * 0.2);
    const y = cy + Math.sin(ang) * spread * 0.7;
    if (world.tileAt(x, y) === TILE_KIND.brine) continue;
    if (tooClose(world.resources, x, y, 22)) continue;
    world.resources.push({ kind, x, y, stock: RESOURCE[kind].stock, wobble: i });
  }
}

function tooClose(list, x, y, min) {
  for (const node of list) {
    if (Math.hypot(node.x - x, node.y - y) < min) return true;
  }
  return false;
}

function tickNeeds(world, dt) {
  const player = world.player;
  const night = world.phase.name === 'night' || world.phase.name === 'dusk';
  let drain = night ? STAT.hungerNight : STAT.hungerDay;
  const warm = world.warmth();
  if (night && !warm) drain += STAT.hungerColdBonus;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  // Starve and chill are slow drains; they must not trip the combat invulnerability timer.
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - STAT.starveDps * dt);
  }
  if (night && !warm) {
    player.health = Math.max(0, player.health - STAT.coldDps * dt);
  }
  if (player.lanternOn && (night || world.phase.name === 'dawn')) {
    player.fuel = Math.max(0, player.fuel - 1.6 * dt);
    if (player.fuel <= 0) player.lanternOn = false;
  }
}

function tickHearths(world, dt) {
  for (const building of world.buildings) {
    if (building.kind !== 'hearth') continue;
    if (building.lit) {
      building.fuel = Math.max(0, building.fuel - 0.7 * dt);
      if (building.fuel <= 0) building.lit = false;
    }
  }
}

function tickGather(world, dt, input) {
  const player = world.player;
  const wanted = nearestResource(world, player.x, player.y, GATHER_RANGE + 8);
  if (input.gathering && wanted) {
    world.gatherTarget = wanted;
    player.gather += dt;
    if (player.gather >= GATHER_TIME) {
      player.gather = 0;
      wanted.stock -= 1;
      const added = addItem(world.inventory.slots, RESOURCE[wanted.kind].item, 1);
      if (added) {
        world.gathered += 1;
        world.score += 2;
        world.float(wanted.x, wanted.y - 18, ITEM[RESOURCE[wanted.kind].item].name, '#f4efe4');
        if (input.onGather) input.onGather();
      }
      if (wanted.stock <= 0) world.gatherTarget = null;
    }
  } else {
    player.gather = 0;
    world.gatherTarget = wanted && Math.hypot(wanted.x - player.x, wanted.y - player.y) < GATHER_RANGE + 8 ? wanted : null;
  }
}

function tickFloats(world, dt) {
  for (const f of world.floats) {
    f.life -= dt;
    f.y -= 18 * dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
}

export function nearestResource(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const node of world.resources) {
    if (node.stock <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      best = node;
      bestD = d;
    }
  }
  return best;
}

function smoothLight(dist, radius) {
  if (dist >= radius) return 0;
  const t = 1 - dist / radius;
  return t * t;
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

export { recipes };
