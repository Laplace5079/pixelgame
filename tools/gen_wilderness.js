// Generate the wilderness map (廷根郊野). 60x40 tiles. Forest with monsters.
// Run: node tools/gen_wilderness.js
import { writeFile } from 'node:fs/promises';

const W = 60, H = 40;
const grid = Array.from({ length: H }, () => Array(W).fill('.'));

function rect(x, y, w, h, ch) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y+j][x+i] = ch; }
function tree(x, y) {
  grid[y][x]='1'; grid[y][x+1]='2'; grid[y+1][x]='3'; grid[y+1][x+1]='4';
}
function safe(x, y, ch) { if (grid[y][x] === '.') grid[y][x] = ch; }
function rand(n) { return Math.floor(Math.random() * n); }

// Border stones (cliff edge)
for (let i = 0; i < W; i++) { grid[0][i] = '#'; grid[H-1][i] = '#'; }
for (let j = 0; j < H; j++) { grid[j][0] = '#'; grid[j][W-1] = '#'; }

// South gate — opening back to Tingen (3 tiles wide path of cobble)
grid[H-1][28] = 'c'; grid[H-1][29] = 'c'; grid[H-1][30] = 'c';
grid[H-2][28] = 'c'; grid[H-2][29] = 'c'; grid[H-2][30] = 'c';
grid[H-3][29] = 'c';

// Random trees (seeded for reproducibility)
let seed = 8675309;
function srand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
for (let n = 0; n < 80; n++) {
  const tx = 2 + Math.floor(srand() * (W - 5));
  const ty = 2 + Math.floor(srand() * (H - 5));
  if (grid[ty][tx] === '.' && grid[ty][tx+1] === '.' &&
      grid[ty+1][tx] === '.' && grid[ty+1][tx+1] === '.') {
    tree(tx, ty);
  }
}

// A small clearing in the middle with a stone circle (statue)
rect(26, 17, 7, 5, '.');
grid[19][29] = 'T';

// A pond (water) on the east
rect(45, 8, 6, 6, '~');

// A dirt path winding from south gate to clearing
for (let y = H - 4; y >= 22; y--) safe(29, y, ':');
for (let x = 29; x >= 12; x--) safe(x, 22, ':');

// A bush patch (sunflower field-ish) on the west
rect(6, 6, 8, 4, '*');

// Scatter signposts
safe(29, H - 4, 's');     // back to city
safe(15, 22, 's');        // path to west sunflower

const rows = grid.map((r) => r.join(''));

const map = {
  name: 'wilderness',
  tileSize: 8,
  width: W,
  height: H,
  tiles: {
    '.': 'grass', '#': 'stone', '~': 'water', ':': 'dirt',
    'c': 'cobblestone', '1': 'tree_nw', '2': 'tree_ne', '3': 'tree_sw', '4': 'tree_se',
    'T': 'statue', 's': 'signpost', '*': 'flowerbed',
  },
  solid: ['stone', 'water', 'tree_sw', 'tree_se', 'statue'],
  rows,
  // South gate landing — placed ONE tile north of the return-step transition
  // so the player doesn't auto-bounce straight back to Tingen on arrival.
  spawn: { tx: 29, ty: H - 4 },

  decorations: [
    // monster sprites — reuse existing sprites for visual flavour
    { sprite: 'thief',     tx: 12, ty: 10 },     // 雾魂 stand-in
    { sprite: 'thief',     tx: 40, ty: 24 },
    { sprite: 'urchin',    tx: 18, ty: 28 },
    { sprite: 'urchin',    tx: 48, ty: 16 },
    { sprite: 'fisherman', tx: 50, ty: 32 },     // 蛛魔
    { sprite: 'worker',    tx: 6,  ty: 14 },     // 战炎牛
    { sprite: 'priest',    tx: 30, ty: 20 },     // statue tender
  ],

  events: [
    // === Combat events (interact tile in front of monster sprite) ===
    { type: 'combat', tx: 12, ty: 10, trigger: 'interact', monster: 'mist_wraith' },
    { type: 'combat', tx: 40, ty: 24, trigger: 'interact', monster: 'mist_wraith' },
    { type: 'combat', tx: 18, ty: 28, trigger: 'interact', monster: 'thunderbird' },
    { type: 'combat', tx: 48, ty: 16, trigger: 'interact', monster: 'thunderbird' },
    { type: 'combat', tx: 50, ty: 32, trigger: 'interact', monster: 'spider_demon' },
    { type: 'combat', tx: 6,  ty: 14, trigger: 'interact', monster: 'flame_bull'   },
    { type: 'combat', tx: 30, ty: 20, trigger: 'interact', monster: 'fire_sprite'  },

    // === Harvest events (random material from grass/flowers) ===
    { type: 'harvest', tx: 8,  ty: 7,  trigger: 'interact', item: 'mat_sunflower_heart', chance: 0.55, cooldown: 60 },
    { type: 'harvest', tx: 12, ty: 8,  trigger: 'interact', item: 'mat_sunflower_heart', chance: 0.55, cooldown: 60 },
    { type: 'harvest', tx: 47, ty: 11, trigger: 'interact', item: 'mat_storm_grass',     chance: 0.50, cooldown: 60 },
    { type: 'harvest', tx: 49, ty: 11, trigger: 'interact', item: 'mat_grey_mist_grass', chance: 0.45, cooldown: 60 },
    { type: 'harvest', tx: 26, ty: 12, trigger: 'interact', item: 'mat_storm_grass',     chance: 0.40, cooldown: 60 },

    // === Signposts ===
    { type: 'dialog', tx: 29, ty: H - 4, trigger: 'interact', text: '【廷根郊野 · 南口路标】南行回到廷根北门。北方林深，怪物出没。' },
    { type: 'dialog', tx: 15, ty: 22,    trigger: 'interact', text: '【向日葵田路标】西边一片向日葵田，午后采花的人最多。' },

    // === Return transition (south gate stone path) ===
    { type: 'transition', tx: 29, ty: H - 3, trigger: 'step',
      target: { map: 'tingen', exit: 'north_gate' } },
  ],

  regions: [
    { name: '廷根郊野',         sub: 'TINGEN OUTSKIRTS',
      x: 1, y: 1, w: W - 2, h: H - 2,
      enter: { mp: +5 },
      banner: true,
    },
    { name: '雷鸣林 · 怪物出没', sub: 'THUNDER WOODS',
      x: 30, y: 1, w: W - 32, h: 20,
      tick: { san: -1 },
    },
  ],

  pois: [
    { kind: 'exit',  name: '回廷根北门', tx: 29, ty: H - 3 },
    { kind: 'boss',  name: '林中石像',   tx: 29, ty: 19 },
  ],

  exits: {
    // Land one tile north of the return transition. Player must consciously
    // step south onto (29, H-3) to leave again.
    south_gate: { tx: 29, ty: H - 4 },
  },
};

await writeFile('./assets/maps/wilderness.json', JSON.stringify(map, null, 2) + '\n');
console.log(`generated wilderness ${W}x${H} -> assets/maps/wilderness.json`);
console.log(`  decorations=${map.decorations.length} events=${map.events.length} regions=${map.regions.length}`);
