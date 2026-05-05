// Procedurally generate the Victorian demo map (60x34 tiles).
// Run: node tools/gen_victorian_demo.js
//
// This is a self-contained generator — no engine imports. Useful as a
// template for agents writing their own map builders.

import { writeFile } from 'node:fs/promises';

const W = 60;
const H = 34;

const grid = Array.from({ length: H }, () => Array(W).fill('.'));

// --- helpers ---

function inBounds(x, y, w = 1, h = 1) {
  return x >= 0 && y >= 0 && x + w <= W && y + h <= H;
}

function rect(x, y, w, h, ch) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = ch;
}

// 2-tile-tall lamppost (top, then bot below).
function lamppost(x, y) {
  grid[y][x] = 'L';
  grid[y + 1][x] = 'l';
}

// 2x2 oak tree (NW NE / SW SE).
function tree(x, y) {
  grid[y    ][x] = '1'; grid[y    ][x + 1] = '2';
  grid[y + 1][x] = '3'; grid[y + 1][x + 1] = '4';
}

// Building: red roof (1 row), brick walls, wood-plank interior, door at bottom-center.
function building(x, y, w, h) {
  if (!inBounds(x, y, w, h)) throw new Error(`building OOB at ${x},${y}+${w}x${h}`);
  // Roof
  for (let i = 0; i < w; i++) grid[y][x + i] = 'r';
  // Top wall (just under roof)
  for (let i = 0; i < w; i++) grid[y + 1][x + i] = 'b';
  // Sides + interior
  for (let j = 2; j < h - 1; j++) {
    grid[y + j][x] = 'b';
    grid[y + j][x + w - 1] = 'b';
    for (let i = 1; i < w - 1; i++) grid[y + j][x + i] = 'p';
  }
  // Bottom wall with a single-tile door (wood plank, walkable).
  for (let i = 0; i < w; i++) grid[y + h - 1][x + i] = 'b';
  grid[y + h - 1][x + Math.floor(w / 2)] = 'p';
}

// Iron-fenced rectangle (wall, not filled).
function ironRect(x, y, w, h) {
  for (let i = 0; i < w; i++) { grid[y][x + i] = 'f'; grid[y + h - 1][x + i] = 'f'; }
  for (let j = 1; j < h - 1; j++) { grid[y + j][x] = 'f'; grid[y + j][x + w - 1] = 'f'; }
}

// === LAYOUT ===

// Outer stone border.
for (let x = 0; x < W; x++) { grid[0][x] = '#'; grid[H - 1][x] = '#'; }
for (let y = 0; y < H; y++) { grid[y][0] = '#'; grid[y][W - 1] = '#'; }

// Top row of buildings (shops/houses along main street).
building( 3, 2,  8, 6);  // bookshop
building(15, 2, 10, 6);  // tavern
building(28, 2,  9, 6);  // tailor
building(40, 2, 11, 6);  // post office

// Main horizontal cobblestone street, full width minus borders.
rect(1, 10, W - 2, 3, 'c');

// Lampposts above and below the street.
for (let lx = 5; lx < W - 4; lx += 9) lamppost(lx, 8);
for (let lx = 5; lx < W - 4; lx += 9) lamppost(lx, 13);

// Lower-right building (small house).
building(45, 16, 8, 6);

// === Park (bottom-left) ===
const pX = 3, pY = 17;
const pW = 22, pH = 14;
ironRect(pX, pY, pW, pH);
// Trees in park corners
tree(pX + 2,  pY + 2);
tree(pX + pW - 4, pY + 2);
tree(pX + 2,  pY + pH - 4);
tree(pX + pW - 4, pY + pH - 4);
// Pond in park center
const ponX = pX + 8, ponY = pY + 5;
rect(ponX, ponY, 6, 4, '~');
// Bushes inside park
grid[pY + 4][pX + 6] = 'o';
grid[pY + 4][pX + 14] = 'o';
grid[pY + pH - 5][pX + 6] = 'o';
grid[pY + pH - 5][pX + 14] = 'o';
// Park entrance gap (south side)
const gateX = pX + Math.floor(pW / 2);
grid[pY + pH - 1][gateX] = '.';
grid[pY + pH - 1][gateX + 1] = '.';

// === Misc decoration ===
tree(28, 17);
tree(38, 26);
tree(54, 27);
// Bushes — only on grass, avoiding tree / building footprints.
const safeBush = (x, y) => {
  if (grid[y][x] !== '.') {
    throw new Error(`bush conflict at ${x},${y}: '${grid[y][x]}'`);
  }
  grid[y][x] = 'o';
};
safeBush(35, 14);          // between lamps below street
safeBush(40, 14);
safeBush(28, 15);          // grass strip above lower features
safeBush(45, 15);          // above small house
safeBush(46, 15);
safeBush(50, 28);          // outside park, near lower-right
safeBush(40, 32);          // bottom strip
safeBush(25, 32);
safeBush(10, 32);

// === Map JSON ===

const rows = grid.map((r) => r.join(''));

const map = {
  name: 'victorian_demo',
  tileSize: 8,
  width: W,
  height: H,
  tiles: {
    '.': 'grass', '#': 'stone', '~': 'water', ':': 'dirt',
    'c': 'cobblestone', 'b': 'brick', 'f': 'iron_fence',
    'p': 'wood_plank',  'r': 'roof_red', 'o': 'bush',
    '1': 'tree_nw', '2': 'tree_ne', '3': 'tree_sw', '4': 'tree_se',
    'L': 'lamppost_top', 'l': 'lamppost_bot',
  },
  solid: [
    'stone', 'water', 'brick', 'iron_fence', 'roof_red',
    'tree_sw', 'tree_se', 'lamppost_bot',
  ],
  rows,
  spawn: { tx: 30, ty: 11 }, // middle of main street
  decorations: [
    { sprite: 'gentleman', tx:  8, ty: 11 },
    { sprite: 'lady',      tx: 20, ty: 11 },
    { sprite: 'bobby',     tx: 35, ty: 11 },
    { sprite: 'urchin',    tx: 50, ty: 11 },
    { sprite: 'gentleman', tx: 14, ty: 25 }, // strolling in the park
    { sprite: 'lady',      tx: 17, ty: 25 },
  ],
  events: [
    { type: 'dialog', tx:  7, ty:  5, trigger: 'step', text: "Inside the bookshop, the air smells of pipe smoke and old leather.", once: false },
    { type: 'dialog', tx: 19, ty:  5, trigger: 'step', text: "The tavern is quiet at this hour. A clock ticks loudly.", once: false },
    { type: 'dialog', tx: 32, ty:  5, trigger: 'step', text: "The tailor measures a coat for a gentleman.", once: false },
    { type: 'dialog', tx: 45, ty:  5, trigger: 'step', text: "Letters and parcels are stacked on every counter.", once: false },
    { type: 'dialog', tx:  5, ty:  8, trigger: 'step', text: "The gas lamp casts a warm circle of light on the cobblestones.", once: false },
    { type: 'dialog', tx: 14, ty: 17, trigger: 'step', text: "Wrought-iron gate creaks open into the park.", once: false },
    { type: 'dialog', tx: 11, ty: 22, trigger: 'step', text: "The pond ripples gently in the afternoon breeze.", once: false },
    { type: 'dialog', tx: 50, ty: 11, trigger: 'step', text: "An urchin tugs at your sleeve. \"Spare a copper, guv'nor?\"", once: false },
  ],
};

await writeFile('./assets/maps/victorian_demo.json', JSON.stringify(map, null, 2) + '\n');
console.log(`generated ${W}x${H} tiles (${W * 8}x${H * 8} px) -> assets/maps/victorian_demo.json`);
