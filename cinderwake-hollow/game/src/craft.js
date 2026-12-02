// Recipes that turn a day's gathering into wicks, supper, a windbreak or a wick-hearth.
import { BUILD, RECIPE, TILE, TILE_KIND } from './config.js';
import { hasNeeds, spendNeeds, addItem } from './inventory.js';

export function recipes() {
  return RECIPE;
}

export function canMake(recipe, slots, nearHearth) {
  if (!hasNeeds(slots, recipe.needs)) return false;
  if (recipe.near === 'hearth' && !nearHearth) return false;
  return true;
}

export function craftItem(recipe, slots, nearHearth) {
  if (recipe.kind !== 'item' || !canMake(recipe, slots, nearHearth)) return false;
  if (!spendNeeds(slots, recipe.needs)) return false;
  addItem(slots, recipe.item, 1);
  return true;
}

export function placementClear(world, kind, x, y) {
  const def = BUILD[kind];
  if (!def) return false;
  const min = def.radius + 6;
  const tile = world.tileAt(x, y);
  if (tile === TILE_KIND.brine || tile === TILE_KIND.pool || tile === TILE_KIND.seam) return false;
  const col = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);
  if (col < 2 || row < 2 || col >= world.map.w - 2 || row >= world.map.h - 2) return false;
  for (const building of world.buildings) {
    if (Math.hypot(building.x - x, building.y - y) < min + (BUILD[building.kind]?.radius ?? 16)) return false;
  }
  if (Math.hypot(world.player.x - x, world.player.y - y) < min + 12) return false;
  for (const node of world.resources) {
    if (node.stock > 0 && Math.hypot(node.x - x, node.y - y) < min) return false;
  }
  return true;
}

export function placeBuilding(world, recipe, x, y) {
  if (recipe.kind !== 'build' || !canMake(recipe, world.inventory.slots, false)) return false;
  if (!placementClear(world, recipe.build, x, y)) return false;
  if (!spendNeeds(world.inventory.slots, recipe.needs)) return false;
  const building = {
    kind: recipe.build,
    x,
    y,
    fuel: recipe.build === 'hearth' ? 80 : 0,
    lit: recipe.build === 'hearth',
    life: 1,
  };
  world.buildings.push(building);
  return building;
}
