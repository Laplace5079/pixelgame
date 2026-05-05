// Tile-trigger events. Each event has { type, tx, ty, trigger, ... }.
//
// Types:
//   "dialog"      — show overlay text + optional reward/cost
//   "transition"  — switch to another map (target = { map, exit })
//   "combat"      — start a fight (monster id)
//   "shop"        — open shop dialog (items[])
//   "brew"        — open brewing pot dialog (only available at home)
//   "sleep"       — bed; restore HP/SAN/MP
//   "pickup"      — give item once (item:id, count?)
//   "harvest"     — repeatable random pickup (item:id, chance:0..1, cooldown:sec)
//
// Triggers:
//   "step"     — fires when player walks onto the tile
//   "interact" — fires when player presses Z while facing (or on) the tile

import { showDialog, dialogOpen } from './dialog.js';
import { applyReward, canAfford, formatMoney } from './player_state.js';
import { add, has, summary, remove } from './inventory.js';
import { getItem, ITEMS } from './items.js';
import { startCombat } from './combat.js';
import { queueTransition } from './multimap.js';
import { brewPotion, PATHWAYS, getPathway } from './potions.js';
import { showBanner } from './banner.js';

const fired = new Set();
const harvestTimers = new Map();
let lastTx = -1, lastTy = -1;

export function resetEvents() {
  fired.clear();
  harvestTimers.clear();
  lastTx = -1;
  lastTy = -1;
}

export function tickEvents(loaded, player, state) {
  if (dialogOpen()) return;
  const ts = loaded.tilemap.tileSize;
  const cx = player.x + player.cx + player.cw / 2;
  const cy = player.y + player.cy + player.ch / 2;
  const tx = Math.floor(cx / ts);
  const ty = Math.floor(cy / ts);
  if (tx === lastTx && ty === lastTy) return;
  lastTx = tx;
  lastTy = ty;
  for (let i = 0; i < loaded.events.length; i++) {
    const ev = loaded.events[i];
    if (ev.tx !== tx || ev.ty !== ty) continue;
    if ((ev.trigger || 'step') !== 'step') continue;
    const key = `step,${ev.tx},${ev.ty},${i}`;
    if (ev.once && fired.has(key)) continue;
    fired.add(key);
    runEvent(ev, state);
    return;
  }
}

export function tryInteract(loaded, state, tx, ty) {
  if (dialogOpen()) return null;
  for (let i = 0; i < loaded.events.length; i++) {
    const ev = loaded.events[i];
    if (ev.tx !== tx || ev.ty !== ty) continue;
    if ((ev.trigger || 'step') !== 'interact') continue;
    const key = `int,${ev.tx},${ev.ty},${i}`;
    if (ev.once && fired.has(key)) continue;
    if (ev.cost && !canAfford(state, ev.cost)) {
      showDialog('（金镑或精力不够。）');
      return ev;
    }
    fired.add(key);
    runEvent(ev, state);
    return ev;
  }
  return null;
}

function runEvent(ev, state) {
  switch (ev.type) {
    case 'dialog':     return runDialog(ev, state);
    case 'transition': return runTransition(ev);
    case 'combat':     return runCombat(ev, state);
    case 'shop':       return runShop(ev, state);
    case 'brew':       return runBrew(ev, state);
    case 'sleep':      return runSleep(ev, state);
    case 'pickup':     return runPickup(ev, state);
    case 'harvest':    return runHarvest(ev, state);
    default:           console.warn(`[events] unknown type: ${ev.type}`);
  }
}

function runDialog(ev, state) {
  if (ev.cost) { if (!canAfford(state, ev.cost)) { showDialog('（不够。）'); return; } applyReward(state, negate(ev.cost)); }
  const speaker = ev.speaker ? `「${ev.speaker}」 ` : '';
  const reward  = ev.reward ? renderRewardSuffix(ev.reward) : '';
  showDialog(speaker + (ev.text || '...') + reward);
  if (ev.reward) applyReward(state, ev.reward);
}

function runTransition(ev) {
  if (!ev.target) { console.warn('[events] transition missing target'); return; }
  queueTransition(ev.target);
}

function runCombat(ev, state) {
  if (!ev.monster) { console.warn('[events] combat missing monster'); return; }
  startCombat(state, ev.monster);
}

function runPickup(ev, state) {
  if (!ev.item) return;
  const ok = add(state.inventory, ev.item, ev.count || 1);
  const def = getItem(ev.item);
  if (ok) showBanner('拾得', `${def.name} ×${ev.count || 1}`);
  else    showDialog('（包裹满了，无法拾取。）');
}

function runHarvest(ev, state) {
  // Random pickup with cooldown — prevents the player from camping the tile.
  const key = `harv,${ev.tx},${ev.ty}`;
  const now = Date.now() / 1000;
  const last = harvestTimers.get(key) || 0;
  const cool = ev.cooldown || 30;
  if (now - last < cool) {
    showDialog('（这里暂时没什么可采的了，过会儿再来。）');
    return;
  }
  harvestTimers.set(key, now);
  if (Math.random() < (ev.chance || 0.5)) {
    add(state.inventory, ev.item, 1);
    showBanner('采集', getItem(ev.item).name);
  } else {
    showDialog('（什么也没找到。）');
  }
}

function runSleep(ev, state) {
  applyReward(state, { hp: state.hpMax, mp: state.mpMax, san: Math.min(30, state.sanMax - state.san) });
  showDialog('一觉睡到天亮。\n（HP / MP 已恢复满，SAN +30）');
}

function runShop(ev, state) {
  const items = ev.items || [];
  const title = ev.title || '商人';
  let lines = [`「${title}」`, ''];
  items.forEach((entry, i) => {
    const def = ITEMS[entry.id];
    const price = entry.price ?? def?.buyPrice ?? 0;
    lines.push(`[${i + 1}] ${def?.name || entry.id}　${formatMoney(price)}　${def?.desc || ''}`);
  });
  lines.push('');
  lines.push('按数字键购买，[B] 出售包内物品，[Esc/Z] 离开。');
  // Show a custom shop dialog driven by digit keys; reuse the dialog.js modal but with keyboard-trapped picks.
  openShopDialog(state, ev, items);
}

// Shop dialog (custom DOM) — bypasses the generic dialog.js so we can offer
// numbered buy actions and a sell sub-mode.
let shopEl = null;
let shopInstalled = false;
let shopSession = null;
function ensureShopInstalled() {
  if (shopInstalled) return;
  shopInstalled = true;
  shopEl = document.createElement('div');
  shopEl.id = 'shop';
  shopEl.style.cssText = [
    'position:fixed','top:50%','left:50%','transform:translate(-50%,-50%)',
    'min-width:520px','max-width:78vw','max-height:78vh','overflow-y:auto',
    'padding:18px 24px','background:rgba(8,8,16,0.96)','color:#fff',
    'border:2px solid #ffd86b','border-radius:3px',
    'font:13px/1.55 ui-monospace, Consolas, monospace',
    'display:none','z-index:300',
    'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    'user-select:none',
  ].join(';');
  document.body.appendChild(shopEl);
  window.addEventListener('keydown', (e) => {
    if (!shopSession) return;
    if (e.code === 'Escape' || e.code === 'KeyZ') {
      e.preventDefault(); e.stopPropagation();
      closeShop();
    } else if (e.code === 'KeyB') {
      e.preventDefault(); e.stopPropagation();
      shopSession.mode = shopSession.mode === 'buy' ? 'sell' : 'buy';
      renderShop();
    } else {
      const n = parseInt(e.key, 10);
      if (Number.isInteger(n) && n >= 1 && n <= 9) {
        e.preventDefault(); e.stopPropagation();
        if (shopSession.mode === 'buy') doBuy(n - 1);
        else doSellRow(n - 1);
      }
    }
  }, true);
}

function openShopDialog(state, ev, items) {
  ensureShopInstalled();
  shopSession = { state, ev, items, mode: 'buy' };
  shopEl.style.display = 'block';
  renderShop();
}

function closeShop() {
  shopEl.style.display = 'none';
  shopSession = null;
}

function renderShop() {
  if (!shopSession) return;
  const { state, ev, items, mode } = shopSession;
  const title = ev.title || '商人';

  let html = `
    <div style="display:flex;justify-content:space-between;border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:8px;">
      <div style="font-size:16px;color:#ffd86b;">🛒 ${escape(title)}</div>
      <div style="font-size:11px;opacity:0.65;">钱包：${escape(formatMoney(state.pence))}　·　模式：${mode === 'buy' ? '购买中' : '出售中'}</div>
    </div>`;

  if (mode === 'buy') {
    html += '<div style="font-size:11px;color:#9ad6ff;margin-bottom:4px;letter-spacing:1px;">▼ 商品（按数字键购买）</div>';
    items.forEach((entry, i) => {
      const def = ITEMS[entry.id];
      const price = entry.price ?? def?.buyPrice ?? 0;
      const stock = entry.stock != null ? ` (库存 ${entry.stock})` : '';
      html += `
        <div style="margin:4px 0;padding:5px 8px;background:rgba(255,255,255,0.04);">
          <span style="background:#ffd86b;color:#000;padding:1px 5px;font-weight:700;">${i+1}</span>
          <span style="color:#fff;font-weight:600;margin-left:6px;">${escape(def?.name || entry.id)}</span>
          <span style="margin-left:8px;color:#7fff9e;">${escape(formatMoney(price))}</span>${escape(stock)}
          <div style="margin-top:2px;opacity:0.7;font-size:11px;">${escape(def?.desc || '')}</div>
        </div>`;
    });
  } else {
    const sellable = summary(state.inventory).filter((s) => (s.def?.sellPrice ?? 0) > 0);
    if (!sellable.length) html += '<div style="opacity:0.6;padding:12px 0;">（包内没有可出售的物品。）</div>';
    sellable.slice(0, 9).forEach((s, i) => {
      const price = s.def.sellPrice;
      html += `
        <div style="margin:4px 0;padding:5px 8px;background:rgba(255,255,255,0.04);">
          <span style="background:#9ad6ff;color:#000;padding:1px 5px;font-weight:700;">${i+1}</span>
          <span style="color:#fff;font-weight:600;margin-left:6px;">${escape(s.def.name)}</span>
          <span style="opacity:0.65;"> ×${s.count}</span>
          <span style="margin-left:8px;color:#7fff9e;">${escape(formatMoney(price))} / 件</span>
        </div>`;
    });
  }

  html += `
    <div style="margin-top:12px;padding-top:8px;border-top:1px solid #333;opacity:0.6;font-size:11px;text-align:center;">
      [1-9] ${mode === 'buy' ? '购买' : '出售'}　·　[B] 切换购买/出售　·　[Z / Esc] 离开
    </div>`;
  shopEl.innerHTML = html;
}

function doBuy(idx) {
  const { state, items } = shopSession;
  const entry = items[idx];
  if (!entry) return;
  const def = ITEMS[entry.id];
  const price = entry.price ?? def?.buyPrice ?? 0;
  if (state.pence < price) { showBanner('钱不够', def.name); return; }
  if (entry.stock != null && entry.stock <= 0) { showBanner('已售罄', def.name); return; }
  if (!add(state.inventory, entry.id, 1)) { showBanner('包满了', def.name); return; }
  applyReward(state, { pence: -price });
  if (entry.stock != null) entry.stock -= 1;
  showBanner('购买', def.name);
  renderShop();
}

function doSellRow(idx) {
  const { state } = shopSession;
  const sellable = summary(state.inventory).filter((s) => (s.def?.sellPrice ?? 0) > 0);
  const target = sellable[idx];
  if (!target) return;
  remove(state.inventory, target.id, 1);
  applyReward(state, { pence: target.def.sellPrice });
  showBanner('卖出', target.def.name);
  renderShop();
}

// Brewing pot — list known recipes; clicking one tries to brew it.
let brewEl = null;
let brewInstalled = false;
let brewSession = null;
function ensureBrewInstalled() {
  if (brewInstalled) return;
  brewInstalled = true;
  brewEl = document.createElement('div');
  brewEl.id = 'brew';
  brewEl.style.cssText = [
    'position:fixed','top:50%','left:50%','transform:translate(-50%,-50%)',
    'min-width:480px','max-width:78vw','max-height:78vh','overflow-y:auto',
    'padding:18px 24px','background:rgba(0,8,16,0.96)','color:#fff',
    'border:2px solid #7fff9e','border-radius:3px',
    'font:13px/1.55 ui-monospace, Consolas, monospace',
    'display:none','z-index:300',
    'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    'user-select:none',
  ].join(';');
  document.body.appendChild(brewEl);
  window.addEventListener('keydown', (e) => {
    if (!brewSession) return;
    if (e.code === 'Escape' || e.code === 'KeyZ') {
      e.preventDefault(); e.stopPropagation();
      closeBrew();
    } else {
      const n = parseInt(e.key, 10);
      if (Number.isInteger(n) && n >= 1 && n <= 9) {
        e.preventDefault(); e.stopPropagation();
        doBrew(n - 1);
      }
    }
  }, true);
}

function runBrew(ev, state) {
  ensureBrewInstalled();
  brewSession = { state };
  brewEl.style.display = 'block';
  renderBrew();
}

function closeBrew() {
  brewEl.style.display = 'none';
  brewSession = null;
}

function renderBrew() {
  if (!brewSession) return;
  const { state } = brewSession;
  const known = [...state.recipes];

  let html = `
    <div style="font-size:16px;color:#7fff9e;border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:8px;">
      🧪  自家酿药桌
    </div>
    <div style="font-size:11px;opacity:0.7;margin-bottom:8px;">
      MP ${state.mp}/${state.mpMax}　每次酿造消耗 5 MP
    </div>`;

  if (!known.length) {
    html += '<div style="opacity:0.6;padding:12px 0;">（你还没学会任何配方。先去对应教会购买。）</div>';
  } else {
    known.forEach((recipeId, i) => {
      const recipe = ITEMS[recipeId];
      const path = PATHWAYS[recipe.pathway];
      const seq = path.seq9;
      const matLines = seq.materials.map((m) => {
        const md = ITEMS[m];
        const ok = has(state.inventory, m);
        return `<span style="color:${ok?'#7fff9e':'#888'};">${ok?'✓':'✗'} ${escape(md.name)}</span>`;
      }).join('，');
      const can = seq.materials.every((m) => has(state.inventory, m)) && state.mp >= 5;
      html += `
        <div style="margin:6px 0;padding:8px 10px;border-left:3px solid ${path.color};background:rgba(255,255,255,0.03);">
          <span style="background:#7fff9e;color:#000;padding:1px 5px;font-weight:700;">${i+1}</span>
          <span style="color:${path.color};font-weight:600;margin-left:6px;">${escape(recipe.name)}</span>
          <span style="opacity:0.65;font-size:11px;margin-left:8px;">→ ${escape(getItem(seq.potion).name)}</span>
          <div style="margin-top:3px;font-size:11px;">${matLines}</div>
          ${can ? '' : '<div style="margin-top:2px;color:#888;font-size:11px;">（材料或 MP 不足）</div>'}
        </div>`;
    });
  }

  html += `
    <div style="margin-top:12px;padding-top:8px;border-top:1px solid #333;opacity:0.6;font-size:11px;text-align:center;">
      [1-9] 酿造　·　[Z / Esc] 离开
    </div>`;
  brewEl.innerHTML = html;
}

function doBrew(idx) {
  const { state } = brewSession;
  const recipeId = [...state.recipes][idx];
  if (!recipeId) return;
  const r = brewPotion(state, recipeId);
  if (!r.ok) {
    if (r.reason === 'missing_materials') showBanner('材料不足', r.missing.map((m) => ITEMS[m].name).join('、'));
    else if (r.reason === 'no_mp') showBanner('精神不足', '需要至少 5 MP');
    else if (r.reason === 'inventory_full') showBanner('包满', '');
  }
  renderBrew();
}

function negate(bag) { const o = {}; for (const k of Object.keys(bag)) o[k] = -bag[k]; return o; }

function renderRewardSuffix(r) {
  const parts = [];
  if (r.hp)  parts.push(`体力 ${r.hp > 0 ? '+' : ''}${r.hp}`);
  if (r.mp)  parts.push(`灵力 ${r.mp > 0 ? '+' : ''}${r.mp}`);
  if (r.san) parts.push(`理智 ${r.san > 0 ? '+' : ''}${r.san}`);
  const coin = (r.pence || 0) + (r.gp || 0);
  if (coin) {
    const sign = coin > 0 ? '+' : '-';
    parts.push(`钱包 ${sign}${formatMoney(Math.abs(coin))}`);
  }
  return parts.length ? `\n（${parts.join('，')}）` : '';
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
