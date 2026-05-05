// Player state — RPG numbers + Ruen-currency wallet + Beyonder pathway.
// Lord-of-the-Mysteries flavoured:
//   HP    体力 — drained by combat / region tick effects, restored by food / lodging.
//   MP    灵力 — Beyonder pool, gained from study / divination / chapels.
//   SAN   理智 — sanity, lost in the East District / Backstreets / black market.
//   wallet 鲁恩货币 — stored as PENCE (1 镑 = 20 先令 = 240 便士).
//   pathway / sequence — chosen at character creation; sequence 10 = mortal,
//                        sequence 9 = first Beyonder rung, etc.
//   inventory — see inventory.js. Recipes are kept as a separate Set on
//               player_state once "学会".
//
// Reward / cost bags accept any of the keys above. For backward compat with
// older event JSON, `gp` is treated as a synonym for `pence`.

import { makeInventory } from './inventory.js';

export const PENCE_PER_SHILLING = 12;
export const SHILLINGS_PER_POUND = 20;
export const PENCE_PER_POUND = PENCE_PER_SHILLING * SHILLINGS_PER_POUND; // 240

export function makePlayerState(opts = {}) {
  return {
    name:    opts.name    ?? '',          // set by character.js
    pathway: opts.pathway ?? null,        // 'seer' | 'sailor' | ...
    sequence:opts.sequence?? 10,          // 10 = mortal, 9 = first Beyonder
    digestion: 0,                          // 0..100 % towards next-seq brew (canon)
    hpMax:  opts.hpMax  ?? 100,
    hp:     opts.hp     ?? 100,
    mpMax:  opts.mpMax  ?? 50,
    mp:     opts.mp     ?? 50,
    sanMax: opts.sanMax ?? 100,
    san:    opts.san    ?? 100,
    pence:  opts.pence  ?? 72,
    inventory: opts.inventory ?? makeInventory(),
    recipes: new Set(),                    // learned recipe item ids
    tags: new Set(),                       // arbitrary flags (pathway_seer_9 etc.)
    weapon: null,                          // equipped weapon item id (null = fists)
    _stamina: 0,
    floats: [],
    lastChange: null,
  };
}

// Apply a reward bag {hp, mp, san, pence|gp} (positive or negative).
export function applyReward(state, reward) {
  if (!reward) return;
  if (reward.hp)  applyDelta(state, 'hp',  reward.hp);
  if (reward.mp)  applyDelta(state, 'mp',  reward.mp);
  if (reward.san) applyDelta(state, 'san', reward.san);
  // Money: support both `pence` and legacy `gp` keys.
  const coin = (reward.pence || 0) + (reward.gp || 0);
  if (coin) applyDelta(state, 'pence', coin);
  if (reward.hpMax)  state.hpMax  += reward.hpMax;
  if (reward.mpMax)  state.mpMax  += reward.mpMax;
  if (reward.sanMax) state.sanMax += reward.sanMax;
  state.lastChange = { ...reward, t: 0 };
}

function applyDelta(state, key, delta) {
  if (key === 'pence') {
    state.pence = Math.max(0, state.pence + delta);
    state.floats.push({ kind: 'pence', amount: delta, t: 0 });
    return;
  }
  const cap = state[key + 'Max'];
  state[key] = Math.max(0, Math.min(cap, state[key] + delta));
  state.floats.push({ kind: key, amount: delta, t: 0 });
}

// Per-frame upkeep. Walking does NOT cost HP — that's reserved for region
// tick effects (smoggy East District, polluted South, etc.) and event costs.
// We still take the walked-distance argument so callers don't need to know.
export function tickStamina(state, _walkedPx, dt) {
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.4);
  if (state.lastChange) {
    state.lastChange.t += dt;
    if (state.lastChange.t > 0.6) state.lastChange = null;
  }
}

export function canAfford(state, cost) {
  if (!cost) return true;
  const coin = (cost.pence || 0) + (cost.gp || 0);
  if (coin && state.pence < coin) return false;
  if (cost.mp  && state.mp  < cost.mp)  return false;
  if (cost.hp  && state.hp  < cost.hp)  return false;
  if (cost.san && state.san < cost.san) return false;
  return true;
}

// Format pence as "X£ Ys Zd" — Ruen Kingdom currency style.
//   72   -> "6s"
//   245  -> "1£ 0s 5d"
//   3    -> "3d"
// Components with zero are omitted unless the entire amount is < 1d.
export function formatMoney(pence) {
  if (pence < 0) return '-' + formatMoney(-pence);
  const pounds = Math.floor(pence / PENCE_PER_POUND);
  const rem    = pence - pounds * PENCE_PER_POUND;
  const shill  = Math.floor(rem / PENCE_PER_SHILLING);
  const d      = rem - shill * PENCE_PER_SHILLING;
  const parts = [];
  if (pounds) parts.push(pounds + '£');
  if (shill || pounds) parts.push(shill + 's');
  parts.push(d + 'd');
  return parts.join(' ');
}
