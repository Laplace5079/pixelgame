// Character creation — opens at boot, returns Promise<{ name, pathway }>.
// Players can roll a random Tingen-flavoured name, edit it, and pick one of
// the five available pathways.

import { pathwayList } from './potions.js';

const FIRST_NAMES = [
  'Audrey','Cameron','Daniel','Edmund','Felicia','Gilbert','Harold','Iris','Jasper','Katherine',
  'Lawrence','Maeve','Nathaniel','Oswald','Penelope','Quentin','Rosamund','Sebastian','Talia','Vincent',
  'Wesley','Xavier','Yvette','Zachary','Beatrice',
];
const LAST_NAMES = [
  'Ashfield','Brockhart','Crane','Dunhill','Eldermoor','Fenwick','Greysmith','Hayward','Ivers','Lockwood',
  'Marsden','Northcote','Orwell','Pennycross','Quincey','Redgrave','Sterling','Thornbury','Vance','Whitlock',
];

export function rollName() {
  const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  return `${fn} ${ln}`;
}

export function showCharacterModal() {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.style.cssText = [
      'position:fixed','inset:0','z-index:500',
      'background:rgba(0,0,5,0.96)','color:#fff',
      'display:flex','align-items:center','justify-content:center',
      'font:13px/1.55 ui-monospace, Consolas, monospace',
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'min-width:560px','max-width:80vw','max-height:90vh','overflow-y:auto',
      'padding:24px 28px','background:#0d0d18','color:#eee',
      'border:2px solid #ffd86b','border-radius:3px',
      'box-shadow:0 0 0 4px #111, 0 12px 48px rgba(0,0,0,0.7)',
    ].join(';');
    ov.appendChild(card);
    document.body.appendChild(ov);

    let name = rollName();
    let pickedPathway = null;

    const render = () => {
      const pathHtml = pathwayList().map((p, i) => `
        <div data-path="${p.id}" style="
          margin:6px 0;padding:10px 12px;
          border-left:3px solid ${p.color};
          background:${pickedPathway===p.id?'#1d1d2c':'rgba(255,255,255,0.03)'};
          cursor:pointer;
          ${pickedPathway===p.id?'box-shadow:inset 0 0 0 1px '+p.color+';':''}
        ">
          <div style="display:flex;justify-content:space-between;">
            <span style="color:${p.color};font-weight:600;">[${i+1}] ${escape(p.name)}</span>
            <span style="opacity:0.65;font-size:11px;">${escape(p.deity)} · ${escape(p.church)}</span>
          </div>
          <div style="margin-top:4px;opacity:0.85;">${escape(p.desc)}</div>
          <div style="margin-top:3px;opacity:0.55;font-size:11px;">
            序列 9 配方: ${escape(p.seq9.title)} · 教会位于「${escape(p.churchRegion)}」
          </div>
        </div>`).join('');

      card.innerHTML = `
        <div style="font-size:20px;color:#ffd86b;letter-spacing:2px;text-align:center;margin-bottom:4px;">
          ☾  廷  根  ☾
        </div>
        <div style="opacity:0.6;text-align:center;font-size:11px;margin-bottom:14px;letter-spacing:1px;">
          1349 年，鲁恩王国，霍伊大学历史系刚毕业的年轻人……
        </div>

        <div style="margin:10px 0 6px;color:#9ad6ff;font-size:11px;letter-spacing:1px;">▼ 你的姓名</div>
        <div style="display:flex;gap:8px;align-items:center;">
          <input id="cc-name" value="${escape(name)}" style="
            flex:1;padding:6px 10px;background:#000;color:#fff;
            border:1px solid #333;font:inherit;outline:none;">
          <button id="cc-roll" style="
            padding:6px 12px;background:#222;color:#ffd86b;
            border:1px solid #ffd86b;cursor:pointer;font:inherit;">随机</button>
        </div>

        <div style="margin:14px 0 4px;color:#9ad6ff;font-size:11px;letter-spacing:1px;">▼ 选择一条非凡者途径（按数字键 1-${pathwayList().length} 或点击）</div>
        ${pathHtml}

        <div style="margin-top:16px;padding-top:10px;border-top:1px solid #333;display:flex;justify-content:space-between;align-items:center;">
          <div style="opacity:0.55;font-size:11px;">选定后将传送至对应教会附近开始游戏。</div>
          <button id="cc-start" style="
            padding:8px 18px;background:${pickedPathway?'#ffd86b':'#222'};
            color:${pickedPathway?'#000':'#666'};
            border:none;border-radius:2px;font:inherit;font-weight:600;letter-spacing:1px;
            cursor:${pickedPathway?'pointer':'not-allowed'};
          ">开 始 游 戏</button>
        </div>`;

      // Wire events
      card.querySelectorAll('[data-path]').forEach((el) => {
        el.addEventListener('click', () => { pickedPathway = el.dataset.path; render(); });
      });
      const nameInput = card.querySelector('#cc-name');
      nameInput.addEventListener('input', () => { name = nameInput.value.trim() || rollName(); });
      card.querySelector('#cc-roll').addEventListener('click', () => { name = rollName(); render(); nameInput.focus(); });
      card.querySelector('#cc-start').addEventListener('click', () => {
        if (!pickedPathway) return;
        cleanup({ name, pathway: pickedPathway });
      });
    };

    const onKey = (e) => {
      const n = parseInt(e.key, 10);
      const list = pathwayList();
      if (Number.isInteger(n) && n >= 1 && n <= list.length) {
        pickedPathway = list[n - 1].id;
        render();
        e.preventDefault();
      } else if (e.code === 'Enter' && pickedPathway) {
        cleanup({ name, pathway: pickedPathway });
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey, true);

    const cleanup = (result) => {
      window.removeEventListener('keydown', onKey, true);
      ov.remove();
      resolve(result);
    };

    render();
  });
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
}
