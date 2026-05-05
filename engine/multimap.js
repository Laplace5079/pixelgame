// Multi-map switching — load a new map JSON, rebuild the camera/minimap state,
// place the player at a named exit. Designed to be called from `tickEvents`
// when an event of type 'transition' fires.
//
// Map JSON adds a new `exits` field (optional):
//   "exits": { "city_gate": { "tx": 12, "ty": 30 }, ... }
// Transition events take target = { map, exit }.

import { loadMap } from './loader.js';
import { resetEvents } from './events.js';
import { resetRegions } from './regions.js';
import { buildMinimapBuffer } from './minimap.js';
import { showBanner } from './banner.js';

let resolveQueued = null;
let pendingTransition = null;

// Called from tickEvents when transition fires; main.js awaits.
export function queueTransition(target) {
  pendingTransition = target;
}
export function consumeTransition() {
  const t = pendingTransition;
  pendingTransition = null;
  return t;
}

export async function performTransition(target, ctx) {
  const { mapDir = './assets/maps' } = {};
  const url = `${mapDir}/${target.map}.json`;
  const next = await loadMap(url);
  // Resolve exit
  const exit = next.source.exits?.[target.exit];
  if (!exit) throw new Error(`map "${target.map}" has no exit "${target.exit}"`);
  ctx.loaded = next;
  ctx.regionByName = new Map();
  for (const r of next.regions) ctx.regionByName.set(r.name, r);
  // Reset transient
  resetEvents();
  resetRegions();
  ctx.mm = buildMinimapBuffer(next);
  // Place player
  const ts = next.tilemap.tileSize;
  ctx.player.x = exit.tx * ts - 8 + ts / 2;
  ctx.player.y = exit.ty * ts - 12;
  showBanner(next.name === 'tingen' ? '回到廷根' : `进入 · ${next.name}`, target.exit);
  return next;
}
