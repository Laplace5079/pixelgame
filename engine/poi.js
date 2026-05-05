// POI markers — colored eye-catching crosses on the minimap for important
// locations. Decoupled from quest active marker (which is a single yellow
// cross). Read from `loaded.source.pois[]` if present, else falls back to
// auto-detection from regions.
//
// Each POI: { kind, name, tx, ty }
//   kind → colour palette index:
//     home    11 (green)
//     church  10 (yellow)
//     shop    12 (blue)
//     market  14 (pink)         — black market in 下街
//     exit     8 (red)          — city gate / wilderness portal
//     boss     2 (purple)
//     bed     11 (green)        — alias for home

import { pset } from './canvas.js';

const KIND_COLOR = {
  home:   11,
  bed:    11,
  church: 10,
  shop:   12,
  market: 14,
  exit:    8,
  boss:    2,
};

export function drawPoiMarkers(screen, loaded, mm, t, opts = {}) {
  const pois = loaded.source.pois || [];
  if (!pois.length) return;
  const sw = screen.width;
  const margin = 2;
  const x0 = sw - mm.w - margin - 1;
  const y0 = margin + 1;
  const blink = Math.floor(t * 2.5) % 2 === 0;

  for (const p of pois) {
    const c = KIND_COLOR[p.kind] ?? 7;
    const mx = Math.min(mm.w - 1, Math.max(0, Math.floor(p.tx / mm.step)));
    const my = Math.min(mm.h - 1, Math.max(0, Math.floor(p.ty / mm.step)));
    // 3-pixel filled square so it's visible at any palette colour
    pset(screen, x0 + mx,     y0 + my,     c);
    pset(screen, x0 + mx + 1, y0 + my,     blink ? c : 0);
    pset(screen, x0 + mx - 1, y0 + my,     blink ? c : 0);
    pset(screen, x0 + mx,     y0 + my + 1, blink ? c : 0);
    pset(screen, x0 + mx,     y0 + my - 1, blink ? c : 0);
  }
}

// Render a small DOM legend showing what each marker colour means.
let legendEl = null;
let legendInstalled = false;
export function installPoiLegend() {
  if (legendInstalled) return;
  legendInstalled = true;
  legendEl = document.createElement('div');
  legendEl.id = 'poi-legend';
  legendEl.style.cssText = [
    'position:fixed','right:8px','top:8px',
    'padding:4px 8px','background:rgba(0,0,0,0.6)','color:#bbb',
    'font:11px/1.4 ui-monospace, Consolas, monospace',
    'border:1px solid #333','border-radius:2px',
    'z-index:120','pointer-events:none','letter-spacing:0.2px',
  ].join(';');
  legendEl.innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <span><b style="color:#0f0;">●</b> 自家</span>
      <span><b style="color:#ff0;">●</b> 教会</span>
      <span><b style="color:#5af;">●</b> 商店</span>
      <span><b style="color:#f5a;">●</b> 黑市</span>
      <span><b style="color:#f55;">●</b> 城门/出口</span>
      <span><b style="color:#fc0;">⌖</b> 当前任务</span>
    </div>`;
  document.body.appendChild(legendEl);
}

export function hidePoiLegend() {
  if (legendEl) legendEl.style.display = 'none';
}
export function showPoiLegend() {
  if (legendEl) legendEl.style.display = 'block';
}
