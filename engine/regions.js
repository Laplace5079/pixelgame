// Regions — named rectangular zones over the tile grid. Each frame the
// current region is computed from the player's center tile, and on change
// a banner toast is shown + an optional once-per-entry effect applied.
//
// JSON shape (per entry in loaded.regions):
//   { name, sub, x, y, w, h, banner: true|false, enter: { hp, mp, san, gp } }
//
// `enter` fires the first time the player crosses into the region per
// session (resetEvents() also clears these). Use it sparingly — passive
// `tick` effects can drive long-term sanity drain etc.

import { showBanner } from './banner.js';
import { applyReward } from './player_state.js';
import { notifyRegionEnter } from './quests.js';

const enteredOnce = new Set();
let current = null;

export function resetRegions() {
  enteredOnce.clear();
  current = null;
}

export function tickRegions(loaded, player, state, dt) {
  if (!loaded.regions || loaded.regions.length === 0) return;
  const ts = loaded.tilemap.tileSize;
  const tx = Math.floor((player.x + player.cx + player.cw / 2) / ts);
  const ty = Math.floor((player.y + player.cy + player.ch / 2) / ts);

  let next = null;
  for (const r of loaded.regions) {
    if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) {
      next = r;
      break;
    }
  }

  // Passive tick effect (per second) for the current region.
  if (next && next.tick) {
    state._regionTick = (state._regionTick || 0) + dt;
    while (state._regionTick >= 1) {
      state._regionTick -= 1;
      applyReward(state, next.tick);
    }
  } else {
    state._regionTick = 0;
  }

  if (next === current) return;

  current = next;
  if (current) {
    if (current.banner !== false) {
      showBanner(current.name, current.sub || '');
    }
    if (current.enter && !enteredOnce.has(current.name)) {
      enteredOnce.add(current.name);
      applyReward(state, current.enter);
    }
    // Tell the quest engine — it'll mark visited + auto-complete any
    // matching unlocked quest + chain-unlock follow-ups.
    notifyRegionEnter(current.name, state);
  }
}

export function currentRegion() { return current; }
