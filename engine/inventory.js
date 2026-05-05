// Inventory — flat list of slots ({ id, count }). Stacking respects the per-
// item `stack` cap from items.js. Recipes are also stored on the player as a
// learned set (player_state.recipes), independent of the inventory; learning
// a recipe consumes the inventory entry.

import { getItem, ITEMS } from './items.js';

export const SLOT_CAP = 30;

export function makeInventory() {
  return { slots: [] };
}

export function add(inv, id, count = 1) {
  const def = getItem(id);
  let remaining = count;
  // Stack into existing
  for (const s of inv.slots) {
    if (s.id !== id) continue;
    const free = def.stack - s.count;
    if (free <= 0) continue;
    const move = Math.min(free, remaining);
    s.count += move;
    remaining -= move;
    if (remaining === 0) return true;
  }
  // New slots
  while (remaining > 0) {
    if (inv.slots.length >= SLOT_CAP) return false;
    const move = Math.min(def.stack, remaining);
    inv.slots.push({ id, count: move });
    remaining -= move;
  }
  return true;
}

export function remove(inv, id, count = 1) {
  let remaining = count;
  for (let i = inv.slots.length - 1; i >= 0; i--) {
    const s = inv.slots[i];
    if (s.id !== id) continue;
    const take = Math.min(s.count, remaining);
    s.count -= take;
    remaining -= take;
    if (s.count === 0) inv.slots.splice(i, 1);
    if (remaining === 0) return true;
  }
  return remaining === 0;
}

export function has(inv, id, count = 1) {
  let total = 0;
  for (const s of inv.slots) if (s.id === id) total += s.count;
  return total >= count;
}

export function countOf(inv, id) {
  let total = 0;
  for (const s of inv.slots) if (s.id === id) total += s.count;
  return total;
}

// Returns one slot per item id (merged). Useful for UI grouping.
export function summary(inv) {
  const map = new Map();
  for (const s of inv.slots) map.set(s.id, (map.get(s.id) || 0) + s.count);
  return [...map.entries()].map(([id, count]) => ({ id, count, def: ITEMS[id] }));
}

export function totalUsed(inv) {
  return inv.slots.length;
}
