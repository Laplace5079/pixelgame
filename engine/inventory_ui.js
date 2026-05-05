// Inventory UI — toggled with I. DOM panel listing items grouped by kind,
// with action buttons per item. Pauses gameplay while open.

import { ITEMS, getItem } from './items.js';
import { summary, totalUsed, SLOT_CAP, remove, has } from './inventory.js';
import { learnRecipe, digestPotion, getPathway } from './potions.js';
import { applyReward, formatMoney } from './player_state.js';
import { showBanner } from './banner.js';
import { showDialog } from './dialog.js';

let el = null;
let isOpen = false;
let installed = false;
let stateRef = null;

const KIND_ORDER  = ['weapon', 'potion', 'recipe', 'material', 'consumable', 'misc'];
const KIND_TITLE  = {
  weapon:     '⚔  武器',
  potion:     '🧪  魔药',
  recipe:     '📜  配方',
  material:   '🌿  材料',
  consumable: '🍞  消耗品',
  misc:       '📦  杂物',
};

function ensureInstalled() {
  if (installed) return;
  installed = true;
  el = document.createElement('div');
  el.id = 'inventory';
  el.style.cssText = [
    'position:fixed','top:50%','left:50%','transform:translate(-50%,-50%)',
    'min-width:560px','max-width:80vw','max-height:84vh','overflow-y:auto',
    'padding:18px 24px 14px',
    'background:rgba(8,8,16,0.96)','color:#fff',
    'border:2px solid #9ad6ff','border-radius:3px',
    'font:13px/1.55 ui-monospace, Consolas, monospace',
    'display:none','z-index:300',
    'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    'user-select:none',
  ].join(';');
  document.body.appendChild(el);

  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.code === 'KeyI' || e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hide();
    }
  }, true);
}

export function open(state) {
  ensureInstalled();
  stateRef = state;
  render();
  el.style.display = 'block';
  isOpen = true;
}

export function hide() {
  if (!isOpen) return;
  el.style.display = 'none';
  isOpen = false;
  stateRef = null;
}

export function toggle(state) { isOpen ? hide() : open(state); }
export function isInventoryOpen() { return isOpen; }

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

function render() {
  if (!stateRef) return;
  const state = stateRef;
  const groups = new Map();
  for (const s of summary(state.inventory)) {
    const k = s.def?.kind || 'misc';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s);
  }

  const path = state.pathway ? getPathway(state.pathway) : null;
  const seqLabel = state.sequence === 10 ? '尚未踏入' : `序列 ${state.sequence} · ${path?.seq9.title || ''}`;

  let html = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:8px;">
      <div style="font-size:18px;color:#9ad6ff;letter-spacing:1px;">📜  ${escape(state.name || '?')}  ·  ${escape(path?.name || '未择途径')}</div>
      <div style="font-size:11px;opacity:0.7;">${escape(seqLabel)}　·　包: ${totalUsed(state.inventory)}/${SLOT_CAP}　·　${escape(formatMoney(state.pence))}</div>
    </div>`;

  if (groups.size === 0) {
    html += `<div style="opacity:0.5;padding:18px 0;text-align:center;">（包里空空如也。）</div>`;
  } else {
    for (const k of KIND_ORDER) {
      if (!groups.has(k)) continue;
      html += `<div style="font-size:11px;color:#ffd86b;margin:8px 0 2px;letter-spacing:1px;">▼ ${KIND_TITLE[k] || k}</div>`;
      for (const s of groups.get(k)) html += rowHtml(s, state, k);
    }
  }

  html += `
    <div style="margin-top:14px;padding-top:8px;border-top:1px solid #333;opacity:0.6;font-size:11px;text-align:center;">
      [I / Esc] 关闭
    </div>`;

  el.innerHTML = html;

  // Wire actions
  el.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => doAction(btn.dataset.act, btn.dataset.id));
  });
}

function rowHtml(s, state, kind) {
  const def = s.def;
  const equipped = state.weapon === s.id;
  const acts = [];
  if (kind === 'recipe')     acts.push({ act: 'learn',   label: '学习' });
  if (kind === 'potion')     acts.push({ act: 'drink',   label: '服用' });
  if (kind === 'consumable') acts.push({ act: 'use',     label: '使用' });
  if (kind === 'weapon')     acts.push({ act: 'equip',   label: equipped ? '已装备 (卸下)' : '装备' });
  if (kind !== 'recipe' && kind !== 'potion') acts.push({ act: 'discard', label: '丢弃' });

  const acth = acts.map((a) =>
    `<button data-act="${a.act}" data-id="${s.id}" style="
      margin-left:6px;padding:2px 8px;background:#222;color:#9ad6ff;
      border:1px solid #444;cursor:pointer;font:inherit;font-size:11px;
    ">${escape(a.label)}</button>`).join('');

  const sub = def.atk ? ` · ATK +${def.atk}` : '';
  const note = equipped ? ' <span style="color:#ffd86b;">★装备中</span>' : '';
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;
                margin:3px 0;padding:5px 8px;background:rgba(255,255,255,0.03);">
      <div>
        <span style="color:#fff;font-weight:600;">${escape(def.name)}</span>
        ${s.count > 1 ? `<span style="opacity:0.6;"> ×${s.count}</span>` : ''}
        ${sub ? `<span style="opacity:0.7;font-size:11px;">${escape(sub)}</span>` : ''}
        ${note}
        <div style="opacity:0.65;font-size:11px;margin-top:1px;">${escape(def.desc || '')}</div>
      </div>
      <div style="white-space:nowrap;">${acth}</div>
    </div>`;
}

function doAction(act, id) {
  const state = stateRef;
  if (!state) return;
  const def = ITEMS[id];
  if (!def) return;

  if (act === 'learn') {
    const r = learnRecipe(state, id);
    if (!r.ok) showDialog('（不能学习这本配方。）');
  } else if (act === 'drink') {
    const r = digestPotion(state, id);
    // dialog/banner handled inside digestPotion
  } else if (act === 'use') {
    if (!has(state.inventory, id)) return;
    remove(state.inventory, id, 1);
    if (def.use) applyReward(state, def.use);
    if (def.kind === 'consumable' && (def.use?.hp || def.use?.san)) state.tags.add('ate_food');
    showBanner('使用', def.name);
  } else if (act === 'equip') {
    state.weapon = state.weapon === id ? null : id;
    showBanner(state.weapon ? '装备' : '卸下', def.name);
  } else if (act === 'discard') {
    remove(state.inventory, id, 1);
  }
  render();
}
