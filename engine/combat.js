// Simple turn-based combat — DOM modal panel. Triggered by interacting with
// a `combat` event in the wilderness map.
//
// Event shape on the map:
//   { type:'combat', tx, ty, trigger:'interact', monster:'thunderbird' }
//
// Monster registry below. Each has hp, atk, atkVar, drops (table), bounty.
// Player damage = (weaponAtk + 1) + rand(1, 6); without a weapon use 3.
// Monster damage = atk + rand(0, atkVar). Defend halves incoming.
// Run = 50% success.

import { applyReward, canAfford } from './player_state.js';
import { add } from './inventory.js';
import { getItem, ITEMS } from './items.js';
import { showBanner } from './banner.js';

export const MONSTERS = {
  thunderbird: {
    name: '雷鸟',     hp: 28, atk: 7, atkVar: 4, sanHit: 2,
    drops: [{ id: 'mat_thunderbird_feather', chance: 0.85 }, { id: 'mat_thunder_copper', chance: 0.4 }],
    bounty: 24,                                    // 2s
    flavour: '一只巴掌大的灰蓝色禽鸟，翅尖噼啪冒着电光。',
  },
  mist_wraith: {
    name: '雾魂',     hp: 22, atk: 5, atkVar: 3, sanHit: 6,
    drops: [{ id: 'mat_grey_mist_grass', chance: 0.9 }, { id: 'mat_seer_finger', chance: 0.15 }],
    bounty: 18,
    flavour: '半透明的人形灰雾，触到便觉头晕。',
  },
  flame_bull: {
    name: '战炎牛',   hp: 60, atk: 12, atkVar: 5, sanHit: 0,
    drops: [{ id: 'mat_war_horn', chance: 0.8 }, { id: 'mat_steel_blood', chance: 0.5 }],
    bounty: 48,
    flavour: '八英尺长的赤毛公牛，鼻孔喷着火星。',
  },
  spider_demon: {
    name: '蛛魔',     hp: 40, atk: 9, atkVar: 4, sanHit: 4,
    drops: [{ id: 'mat_battle_glue', chance: 0.9 }, { id: 'mat_silver_powder', chance: 0.3 }],
    bounty: 32,
    flavour: '人脸蛛身，喉咙里滚着含混的呢喃。',
  },
  fire_sprite: {
    name: '火妖',     hp: 24, atk: 8, atkVar: 5, sanHit: 3,
    drops: [{ id: 'mat_fire_narcissus', chance: 0.9 }, { id: 'mat_amber_powder', chance: 0.4 }],
    bounty: 20,
    flavour: '指节大小的橙红光团，所到之处草地枯焦。',
  },
};

let panel = null;
let logEl = null;
let installed = false;
let isFighting = false;
let session = null;

function ensureInstalled() {
  if (installed) return;
  installed = true;
  panel = document.createElement('div');
  panel.id = 'combat';
  panel.style.cssText = [
    'position:fixed','top:50%','left:50%','transform:translate(-50%,-50%)',
    'min-width:480px','max-width:80vw',
    'padding:18px 22px','background:rgba(8,0,0,0.95)','color:#fff',
    'border:2px solid #ff5d4d','border-radius:3px',
    'font:13px/1.55 ui-monospace, Consolas, monospace',
    'display:none','z-index:400',
    'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    'user-select:none',
  ].join(';');
  document.body.appendChild(panel);

  // Number-key shortcut to pick the highlighted action while combat is active.
  window.addEventListener('keydown', (e) => {
    if (!isFighting) return;
    const n = parseInt(e.key, 10);
    if (Number.isInteger(n) && n >= 1 && n <= 4) {
      e.preventDefault();
      e.stopPropagation();
      pickAction(n);
    }
  }, true);
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

export function startCombat(state, monsterId, onEnd) {
  ensureInstalled();
  const def = MONSTERS[monsterId];
  if (!def) { onEnd?.({ result: 'error' }); return; }
  session = {
    state,
    onEnd,
    monsterId,
    monster: { ...def, hpCur: def.hp },
    log: [`你遇到了${def.name}。`, def.flavour],
  };
  panel.style.display = 'block';
  isFighting = true;
  render();
}

export function combatActive() { return isFighting; }

function render() {
  if (!session) return;
  const { state, monster, log } = session;
  const weapon = state.weapon ? ITEMS[state.weapon] : null;
  const wpnLabel = weapon ? `${weapon.name} (+${weapon.atk})` : '徒手';

  const logHtml = log.slice(-6).map((l) => `<div style="opacity:0.85;margin:1px 0;">· ${escape(l)}</div>`).join('');

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:6px;">
      <div style="font-size:16px;color:#ff5d4d;letter-spacing:1px;">⚔  ${escape(monster.name)}</div>
      <div style="opacity:0.7;font-size:11px;">${escape(state.name)}　·　${escape(wpnLabel)}</div>
    </div>

    <div style="display:flex;justify-content:space-between;margin:4px 0 8px;">
      <div>${escape(monster.name)} HP <b style="color:#ff5d4d;">${monster.hpCur}/${monster.hp}</b></div>
      <div>你的 HP <b style="color:#7fff9e;">${state.hp}/${state.hpMax}</b>　SAN <b style="color:#bda7ff;">${state.san}/${state.sanMax}</b></div>
    </div>

    <div style="background:rgba(255,255,255,0.04);padding:6px 8px;min-height:80px;">
      ${logHtml}
    </div>

    <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;">
      <button data-act="attack" style="${BTN}">[1] 普通攻击</button>
      <button data-act="heavy"  style="${BTN}">[2] 全力一击 (HP -3)</button>
      <button data-act="defend" style="${BTN}">[3] 防御 (减伤)</button>
      <button data-act="run"    style="${BTN};border-color:#888;color:#bbb;">[4] 逃跑 (50%)</button>
    </div>`;
  panel.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => doAction(btn.dataset.act));
  });
}

const BTN = 'flex:1;min-width:120px;padding:8px 10px;background:#1a0a0a;color:#ffd86b;border:1px solid #ff5d4d;cursor:pointer;font:inherit;';

function pickAction(n) {
  doAction(['', 'attack', 'heavy', 'defend', 'run'][n]);
}

function doAction(act) {
  if (!session) return;
  const { state, monster } = session;

  let pAtk = 0, pCost = 0;
  let defending = false;
  if (act === 'attack') {
    const wpn = state.weapon ? ITEMS[state.weapon] : null;
    pAtk = (wpn?.atk || 3) + 1 + Math.floor(Math.random() * 6);
  } else if (act === 'heavy') {
    if (state.hp <= 4) { session.log.push('你已经站不稳，无法挥出全力。'); render(); return; }
    const wpn = state.weapon ? ITEMS[state.weapon] : null;
    pAtk = (wpn?.atk || 3) * 2 + Math.floor(Math.random() * 6);
    pCost = 3;
  } else if (act === 'defend') {
    defending = true;
  } else if (act === 'run') {
    const escaped = Math.random() < 0.5;
    if (escaped) {
      session.log.push('你成功脱身。');
      finish('flee');
      return;
    }
    session.log.push('你想跑——但被截了下来。');
  }

  if (pAtk > 0) {
    monster.hpCur -= pAtk;
    session.log.push(`你击中${monster.name}，造成 ${pAtk} 点伤害。`);
  }
  if (pCost) applyReward(state, { hp: -pCost });

  if (monster.hpCur <= 0) {
    finish('win');
    return;
  }

  // Monster attacks back
  let mDmg = monster.atk + Math.floor(Math.random() * (monster.atkVar + 1));
  if (defending) mDmg = Math.floor(mDmg * 0.4);
  let mSan = monster.sanHit;
  if (defending) mSan = Math.floor(mSan * 0.4);
  applyReward(state, { hp: -mDmg, san: -mSan });
  session.log.push(`${monster.name}还击，造成 ${mDmg} 点伤害${mSan ? `，扣 ${mSan} SAN` : ''}。`);

  if (state.hp <= 0) {
    finish('lose');
    return;
  }

  render();
}

function finish(result) {
  if (!session) return;
  const { state, monster, monsterId, onEnd } = session;
  isFighting = false;
  panel.style.display = 'none';

  let message = null;
  let drops = [];
  if (result === 'win') {
    // Drops + bounty
    for (const d of monster.drops) {
      if (Math.random() < d.chance) {
        if (add(state.inventory, d.id, 1)) drops.push(d.id);
      }
    }
    applyReward(state, { pence: monster.bounty });
    showBanner(`击败 ${monster.name}`, drops.length ? `拾得 ${drops.map((id) => getItem(id).name).join('、')}` : '');
  } else if (result === 'lose') {
    // Knock out — respawn at home with 1 HP, lose half pence
    const lost = Math.floor(state.pence / 2);
    state.hp = 1;
    state.san = Math.max(20, Math.floor(state.san / 2));
    state.pence = Math.max(0, state.pence - lost);
    showBanner('昏厥', '醒来时已被人抬回家');
    message = `你倒在了血泊里——\n醒来时，你回到了自己家床上，钱包轻了 ${lost} 便士。`;
  } else if (result === 'flee') {
    showBanner('脱身', '');
  }

  const data = { result, drops, message };
  session = null;
  onEnd?.(data);
}
