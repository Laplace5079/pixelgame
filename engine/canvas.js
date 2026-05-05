import { PALETTE } from './palette.js';

// Pixel-perfect screen: low-res backbuffer scaled up via CSS.
// imageSmoothingEnabled=false + image-rendering:pixelated keeps it crisp.
//
// `scale` is optional — when omitted we compute the largest INTEGER scale
// that fits the current window (with a small margin for the page chrome) and
// re-fit on every window resize. Callers that want a fixed scale can still
// pass one explicitly.
export function createScreen(width, height, scale) {
  const canvas = document.getElementById('screen');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const imageData = ctx.createImageData(width, height);
  const buffer = new Uint32Array(imageData.data.buffer);

  if (scale != null) {
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = `${height * scale}px`;
  } else {
    const fit = () => {
      // Reserve ~24px each side for the page outline + a hint row at bottom.
      const marginW = 32;
      const marginH = 60;
      const sw = (window.innerWidth  - marginW) / width;
      const sh = (window.innerHeight - marginH) / height;
      const s  = Math.max(1, Math.floor(Math.min(sw, sh)));
      canvas.style.width  = `${width  * s}px`;
      canvas.style.height = `${height * s}px`;
    };
    fit();
    window.addEventListener('resize', fit);
  }

  return { canvas, ctx, width, height, imageData, buffer };
}

export function clear(screen, paletteIndex) {
  screen.buffer.fill(PALETTE[paletteIndex]);
}

export function present(screen) {
  screen.ctx.putImageData(screen.imageData, 0, 0);
}

export function pset(screen, x, y, paletteIndex) {
  if (x < 0 || y < 0 || x >= screen.width || y >= screen.height) return;
  screen.buffer[y * screen.width + x] = PALETTE[paletteIndex];
}

export function rectFill(screen, x, y, w, h, paletteIndex) {
  const color = PALETTE[paletteIndex];
  const sw = screen.width;
  const sh = screen.height;
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(sw, (x + w) | 0);
  const y1 = Math.min(sh, (y + h) | 0);
  const buf = screen.buffer;
  for (let py = y0; py < y1; py++) {
    const row = py * sw;
    for (let px = x0; px < x1; px++) {
      buf[row + px] = color;
    }
  }
}
