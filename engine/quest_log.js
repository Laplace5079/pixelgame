// Quest log overlay — DOM-based UI shown over the canvas.
// Toggle with Q. While open, gameplay update is paused (main.js checks
// isQuestLogOpen()). Number keys 1-9 set the active quest from the
// "available" list at that moment.

import { QUESTS, questsState, setActiveQuest, getQuestById } from './quests.js';

let el = null;
let isOpen = false;
let installed = false;

function ensureInstalled() {
  if (installed) return;
  installed = true;

  el = document.createElement('div');
  el.id = 'quest-log';
  el.style.cssText = [
    'position:fixed',
    'top:50%', 'left:50%',
    'transform:translate(-50%,-50%)',
    'min-width:520px', 'max-width:80vw',
    'max-height:80vh', 'overflow-y:auto',
    'padding:18px 24px 14px',
    'background:rgba(8,8,16,0.95)',
    'color:#fff',
    'border:2px solid #ffd86b',
    'border-radius:3px',
    'font:13px/1.55 ui-monospace, Consolas, monospace',
    'display:none',
    'z-index:300',
    'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    'user-select:none',
  ].join(';');
  document.body.appendChild(el);

  // Capture-phase: run before input.js so number-key activation never bleeds
  // into game movement and Q always cleanly toggles.
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.code === 'KeyQ' || e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideQuestLog();
      return;
    }
    // Digit keys: pick from the rendered "available" list.
    const n = parseInt(e.key, 10);
    if (Number.isInteger(n) && n >= 1 && n <= 9) {
      const list = availableNonActive();
      const target = list[n - 1];
      if (target) {
        setActiveQuest(target.id);
        render();
      }
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

function availableNonActive() {
  const qs = questsState();
  return QUESTS.filter(
    (q) => qs.unlocked.has(q.id) && !qs.completed.has(q.id) && q.id !== qs.active
  );
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );
}

function rewardSummary(r) {
  if (!r) return '';
  const parts = [];
  if (r.hp)    parts.push((r.hp    > 0 ? '+' : '') + r.hp + ' HP');
  if (r.mp)    parts.push((r.mp    > 0 ? '+' : '') + r.mp + ' MP');
  if (r.san)   parts.push((r.san   > 0 ? '+' : '') + r.san + ' SAN');
  if (r.pence) {
    const p = r.pence;
    const tag = p >= 240 ? `${(p/240).toFixed(2)}£` : p >= 12 ? `${(p/12)|0}s` : `${p}d`;
    parts.push((p > 0 ? '+' : '') + tag);
  }
  return parts.join(' / ');
}

function questCard(q, opts = {}) {
  const { active = false, slot = null, done = false, locked = false } = opts;
  const accent = done ? '#666' : locked ? '#555' : active ? '#ffd86b' : '#9ad6ff';
  const opacity = done ? 0.5 : locked ? 0.45 : 1;
  const slotTag = slot != null ? `<span style="background:#ffd86b;color:#222;padding:1px 5px;border-radius:2px;font-weight:700;margin-right:6px;">${slot}</span>` : '';
  const status = active ? '★ 当前' : done ? '✓ 完成' : locked ? '🔒 未解锁' : '';
  const reward = rewardSummary(q.reward);
  const rewardLine = reward ? `<div style="opacity:0.7;font-size:11px;margin-top:2px;">奖励: ${escape(reward)}</div>` : '';
  return `
    <div style="margin:6px 0;padding:8px 10px;border-left:3px solid ${accent};background:rgba(255,255,255,0.03);opacity:${opacity};">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>${slotTag}<span style="color:${accent};font-weight:600;">${escape(q.title)}</span> <span style="opacity:0.5;font-size:11px;margin-left:6px;">${escape(q.chapter || '')}</span></div>
        <span style="opacity:0.7;font-size:11px;">${status}</span>
      </div>
      <div style="margin-top:4px;opacity:0.85;">${escape(q.desc)}</div>
      <div style="margin-top:2px;opacity:0.6;font-size:11px;">目的地: ${escape(q.target?.region || '?')}</div>
      ${rewardLine}
    </div>`;
}

function render() {
  const qs = questsState();
  const active = qs.active ? getQuestById(qs.active) : null;
  const open   = availableNonActive();
  const done   = QUESTS.filter((q) => qs.completed.has(q.id));
  const locked = QUESTS.filter((q) => !qs.unlocked.has(q.id) && !qs.completed.has(q.id));

  let html = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #444;padding-bottom:6px;margin-bottom:8px;">
      <div style="font-size:18px;color:#ffd86b;letter-spacing:1px;">★  任 务 日 志</div>
      <div style="font-size:11px;opacity:0.55;">已完成 ${done.length} / ${QUESTS.length}</div>
    </div>`;

  if (active) {
    html += `<div style="font-size:11px;color:#ffd86b;margin:6px 0 2px;letter-spacing:1px;">▼ 当前任务（小地图箭头指示）</div>`;
    html += questCard(active, { active: true });
  } else {
    html += `<div style="font-size:11px;color:#ffd86b;margin:6px 0 2px;letter-spacing:1px;">▼ 当前任务</div>`;
    html += `<div style="opacity:0.5;padding:6px 10px;">（无 — 选择下方任务设为当前）</div>`;
  }

  if (open.length) {
    html += `<div style="font-size:11px;color:#9ad6ff;margin:10px 0 2px;letter-spacing:1px;">▼ 可接任务（按对应数字键设为当前）</div>`;
    open.forEach((q, i) => { html += questCard(q, { slot: i + 1 }); });
  }

  if (done.length) {
    html += `<div style="font-size:11px;color:#888;margin:10px 0 2px;letter-spacing:1px;">▼ 已完成</div>`;
    done.forEach((q) => { html += questCard(q, { done: true }); });
  }

  if (locked.length) {
    html += `<div style="font-size:11px;color:#666;margin:10px 0 2px;letter-spacing:1px;">▼ 未解锁（${locked.length}）</div>`;
    locked.forEach((q) => {
      // For locked quests we hide the description as a tease; show only chapter & unlock hint.
      const hint = q.unlock?.quest ? `先完成: ${getQuestById(q.unlock.quest)?.title || q.unlock.quest}`
                : q.unlock?.region ? `先到达: ${q.unlock.region}` : '';
      html += `
        <div style="margin:4px 0;padding:6px 10px;border-left:3px solid #444;opacity:0.55;">
          <div><span style="color:#888;">🔒 ${escape(q.title)}</span> <span style="opacity:0.6;font-size:11px;margin-left:6px;">${escape(q.chapter || '')}</span></div>
          ${hint ? `<div style="opacity:0.6;font-size:11px;margin-top:2px;">${escape(hint)}</div>` : ''}
        </div>`;
    });
  }

  html += `
    <div style="margin-top:14px;padding-top:8px;border-top:1px solid #333;opacity:0.6;font-size:11px;text-align:center;">
      [Q / Esc] 关闭　·　[1-9] 切换当前任务
    </div>`;
  el.innerHTML = html;
}

export function showQuestLog() {
  ensureInstalled();
  render();
  el.style.display = 'block';
  isOpen = true;
}

export function hideQuestLog() {
  if (!isOpen) return;
  el.style.display = 'none';
  isOpen = false;
}

export function toggleQuestLog() {
  isOpen ? hideQuestLog() : showQuestLog();
}

export function isQuestLogOpen() {
  return isOpen;
}
