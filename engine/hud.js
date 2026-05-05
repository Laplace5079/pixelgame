// HUD overlay — bottom strip with HP / MP / SAN bars + Ruen-currency wallet.
// Uses the 5x7 bitmap font (engine/font.js) with a 1-px drop shadow so text
// stays legible against any tile colour behind it.

import { rectFill } from './canvas.js';
import { drawText, ADVANCE } from './font.js';
import { formatMoney } from './player_state.js';

const STRIP_H = 18;
const BAR_W   = 38;
const BAR_H   = 5;
const LABEL_W = 4 * ADVANCE; // 4 chars worth of label space

// Re-export so other modules can use the same font without importing font.js
// directly. Keeps the public surface narrow.
export { drawText };

function drawBar(screen, x, y, label, val, max, fill) {
  drawText(screen, label, x, y, 7);
  const bx = x + LABEL_W;
  // Frame
  rectFill(screen, bx, y, BAR_W, BAR_H, 5);
  rectFill(screen, bx + 1, y + 1, BAR_W - 2, BAR_H - 2, 0);
  // Fill
  const inner = BAR_W - 2;
  const filled = Math.max(0, Math.min(inner, Math.round((val / max) * inner)));
  if (filled > 0) rectFill(screen, bx + 1, y + 1, filled, BAR_H - 2, fill);
  // Numeric overlay below the bar — small, with shadow for contrast
  drawText(screen, `${val}/${max}`, x, y + BAR_H + 2, 6);
}

export function drawHUD(screen, state) {
  const sw = screen.width;
  const sh = screen.height;
  const y0 = sh - STRIP_H;

  // Solid black background panel + 1-px white separator on top.
  rectFill(screen, 0, y0, sw, STRIP_H, 0);
  rectFill(screen, 0, y0, sw, 1, 7);

  // Three bars across the bottom.
  drawBar(screen, 2,   y0 + 2, 'HP',  state.hp,  state.hpMax,  8);
  drawBar(screen, 60,  y0 + 2, 'MP',  state.mp,  state.mpMax, 12);
  drawBar(screen, 118, y0 + 2, 'SAN', state.san, state.sanMax, 13);

  // Wallet — Ruen pounds/shillings/pence (formatMoney handles the £ glyph).
  drawText(screen, formatMoney(state.pence), 178, y0 + 2, 10);
  // Press-Z hint.
  drawText(screen, '[Z] TALK', 178, y0 + 11, 6);

  // Floating reward / cost text just above the bars.
  for (const f of state.floats) {
    const dy = -10 - Math.floor(f.t * 18);
    const sign = f.amount >= 0 ? '+' : '-';
    let bx = 2, c = 8;
    if (f.kind === 'mp')    { bx = 60;  c = 12; }
    if (f.kind === 'san')   { bx = 118; c = 13; }
    if (f.kind === 'pence') { bx = 178; c = 10; }
    const txt = f.kind === 'pence'
      ? `${sign}${formatMoney(Math.abs(f.amount))}`
      : `${sign}${Math.abs(f.amount)}`;
    drawText(screen, txt, bx + LABEL_W + 2, y0 + dy, c);
  }
}

// Status warnings: flashing border when HP/SAN drop below 25%.
export function drawWarnings(screen, state, t) {
  const lowHp  = state.hp  / state.hpMax  < 0.25;
  const lowSan = state.san / state.sanMax < 0.25;
  if (!lowHp && !lowSan) return;
  if (Math.floor(t * 4) % 2 !== 0) return;
  const c = lowHp ? 8 : 13;
  rectFill(screen, 0, 0, screen.width, 1, c);
  rectFill(screen, 0, 0, 1, screen.height - STRIP_H, c);
  rectFill(screen, screen.width - 1, 0, 1, screen.height - STRIP_H, c);
}
