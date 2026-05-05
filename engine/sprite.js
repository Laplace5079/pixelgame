import { PALETTE } from './palette.js';

// A sprite is a packed Int8Array of palette indices. -1 means transparent.
// Source format is a 2D array of small ints; nullish entries become -1.
export function makeSprite(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const data = new Int8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const v = row[x];
      data[y * w + x] = (v === null || v === undefined || v < 0) ? -1 : v;
    }
  }
  return { width: w, height: h, data };
}

// Blit a sprite at integer (dx, dy). Skips transparent pixels and clips
// against screen bounds. Direct writes into the Uint32 buffer.
export function drawSprite(screen, sprite, dx, dy, flipX = false) {
  const sw = sprite.width;
  const sh = sprite.height;
  const data = sprite.data;
  const cw = screen.width;
  const ch = screen.height;
  const buf = screen.buffer;

  dx |= 0;
  dy |= 0;

  for (let y = 0; y < sh; y++) {
    const py = dy + y;
    if (py < 0 || py >= ch) continue;
    const rowBase = py * cw;
    const srcRow = y * sw;
    for (let x = 0; x < sw; x++) {
      const src = flipX ? (sw - 1 - x) : x;
      const idx = data[srcRow + src];
      if (idx < 0) continue;
      const px = dx + x;
      if (px < 0 || px >= cw) continue;
      buf[rowBase + px] = PALETTE[idx];
    }
  }
}
