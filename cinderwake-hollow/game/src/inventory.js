// A small stacked inventory: eight pockets for what the lantern-tender gathers and crafts.
import { INVENTORY_SIZE, ITEM } from './config.js';

export function createInventory(start) {
  const slots = Array.from({ length: INVENTORY_SIZE }, () => null);
  if (start) {
    for (const [id, count] of Object.entries(start)) addItem(slots, id, count);
  }
  return {
    slots,
    selected: 0,
  };
}

export function addItem(slots, id, count) {
  const def = ITEM[id];
  if (!def) return 0;
  let left = count;
  for (const slot of slots) {
    if (slot && slot.id === id && slot.count < def.stack) {
      const room = def.stack - slot.count;
      const take = Math.min(room, left);
      slot.count += take;
      left -= take;
      if (left === 0) return count;
    }
  }
  for (let i = 0; i < slots.length && left > 0; i += 1) {
    if (!slots[i]) {
      const take = Math.min(def.stack, left);
      slots[i] = { id, count: take };
      left -= take;
    }
  }
  return count - left;
}

export function removeItem(slots, id, count) {
  let need = count;
  for (let i = slots.length - 1; i >= 0 && need > 0; i -= 1) {
    const slot = slots[i];
    if (!slot || slot.id !== id) continue;
    const take = Math.min(slot.count, need);
    slot.count -= take;
    need -= take;
    if (slot.count <= 0) slots[i] = null;
  }
  return need === 0;
}

export function countItem(slots, id) {
  let total = 0;
  for (const slot of slots) {
    if (slot && slot.id === id) total += slot.count;
  }
  return total;
}

export function hasNeeds(slots, needs) {
  for (const [id, amount] of Object.entries(needs)) {
    if (countItem(slots, id) < amount) return false;
  }
  return true;
}

export function spendNeeds(slots, needs) {
  if (!hasNeeds(slots, needs)) return false;
  for (const [id, amount] of Object.entries(needs)) removeItem(slots, id, amount);
  return true;
}

export function selectedItem(inv) {
  return inv.slots[inv.selected] ?? null;
}
