// Minimap — top-right corner overview of the world.
// The map is downsampled so the minimap never exceeds MAX_W × MAX_H pixels
// regardless of source dimensions (Tingen is 160×140 — at 1 px/tile that
// would swallow most of the 240×136 viewport).
//
// Each rendered minimap pixel represents `step × step` source tiles, where
// `step = ceil(max(W/MAX_W, H/MAX_H))`. The block's colour is taken from
// the source tile at the block's centre — fast and visually clean.

import { rectFill, pset } from './canvas.js';

const MAX_W = 60;   // px in the low-res screen buffer
const MAX_H = 50;

// Palette index per tile name. Anything not listed renders as dark grey.
const TILE_COLOR = {
  grass:        3,
  garden:       11,
  dirt:         4,
  stone:        5,
  water:        12,
  river:        12,
  cobblestone:  6,
  brick:        4,
  wood_plank:   4,
  iron_fence:   5,
  roof_red:     8,
  roof_slate:   5,
  cathedral_wall:   7,
  cathedral_window: 13,
  cathedral_door:   4,
  spire_top:        2,
  bush:         11,
  tree_nw:      3,  tree_ne: 3, tree_sw: 3, tree_se: 3,
  lamppost_top: 10, lamppost_bot: 5,
  gravestone:   6,
  signpost:     4,
  chimney_top:  6,  chimney_bot: 4,
  dock:         4,
  bridge:       6,
  iron_bridge:  5,
  rail_h:       5,  rail_v: 5,
  lighthouse_top: 10, lighthouse_bot: 8,
  fountain:     12,
  statue:       7,
  clock_face:   7,
  train_engine: 5,  train_car: 3,
  boat:         4,
  flowerbed:    14,
  postbox:      8,
  awning:       8,
  sand:         15,
};

// Build the downsampled minimap buffer from a loaded map.
// Returns: { data: Uint8 colour codes, w, h (px dims), step (tile/px) }
export function buildMinimapBuffer(loaded) {
  const W = loaded.tilemap.width;
  const H = loaded.tilemap.height;
  const order = loaded.nameOrder;
  const step = Math.max(1, Math.ceil(Math.max(W / MAX_W, H / MAX_H)));
  const w = Math.ceil(W / step);
  const h = Math.ceil(H / step);
  const out = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      // Sample the centre of the WxH source block.
      const sx = Math.min(W - 1, i * step + (step >> 1));
      const sy = Math.min(H - 1, j * step + (step >> 1));
      const id = loaded.tilemap.data[sy * W + sx];
      out[j * w + i] = TILE_COLOR[order[id]] ?? 5;
    }
  }
  return { data: out, w, h, step };
}

// Draw the minimap in the top-right of the screen. `mm` is the buffer from
// buildMinimapBuffer. Player position is rendered as a small flashing dot
// centred on the appropriate downsampled cell. If `questTarget` is provided
// (a region rect from loaded.regions or {tx,ty}), a flashing yellow goal
// marker is drawn there.
export function drawMinimap(screen, mm, player, ts, t, questTarget = null) {
  const sw = screen.width;
  const margin = 2;
  const x0 = sw - mm.w - margin - 1;
  const y0 = margin + 1;

  // 1-px white frame
  rectFill(screen, x0 - 1, y0 - 1, mm.w + 2, mm.h + 2, 7);
  rectFill(screen, x0, y0, mm.w, mm.h, 0);

  // Pixels — one pset per minimap cell.
  for (let j = 0; j < mm.h; j++) {
    for (let i = 0; i < mm.w; i++) {
      pset(screen, x0 + i, y0 + j, mm.data[j * mm.w + i]);
    }
  }

  // --- Quest marker (drawn before the player dot so the dot stays on top) ---
  if (questTarget) {
    let qtx, qty;
    if (questTarget.region) {
      // Region rect — center it
      qtx = questTarget.region.x + (questTarget.region.w / 2);
      qty = questTarget.region.y + (questTarget.region.h / 2);
    } else if (questTarget.tx != null) {
      qtx = questTarget.tx; qty = questTarget.ty;
    }
    if (qtx != null) {
      const qmx = Math.min(mm.w - 1, Math.max(0, Math.floor(qtx / mm.step)));
      const qmy = Math.min(mm.h - 1, Math.max(0, Math.floor(qty / mm.step)));
      const flash = Math.floor(t * 3) % 2 === 0;
      // 3x3 cross with flashing yellow center
      pset(screen, x0 + qmx, y0 + qmy,     flash ? 10 : 9);   // yellow / orange
      pset(screen, x0 + qmx + 1, y0 + qmy, flash ? 10 : 0);
      pset(screen, x0 + qmx - 1, y0 + qmy, flash ? 10 : 0);
      pset(screen, x0 + qmx, y0 + qmy + 1, flash ? 10 : 0);
      pset(screen, x0 + qmx, y0 + qmy - 1, flash ? 10 : 0);
    }
  }

  // Player marker — flashing red/white pixel at the downsampled cell.
  const ptx = Math.floor((player.x + player.cx + player.cw / 2) / ts);
  const pty = Math.floor((player.y + player.cy + player.ch / 2) / ts);
  const mx = Math.min(mm.w - 1, Math.floor(ptx / mm.step));
  const my = Math.min(mm.h - 1, Math.floor(pty / mm.step));
  const blink = Math.floor(t * 4) % 2 === 0;
  // 1-px halo so the dot is visible on light tiles too
  pset(screen, x0 + mx + 1, y0 + my, 0);
  pset(screen, x0 + mx - 1, y0 + my, 0);
  pset(screen, x0 + mx, y0 + my + 1, 0);
  pset(screen, x0 + mx, y0 + my - 1, 0);
  pset(screen, x0 + mx, y0 + my, blink ? 7 : 8);
}
