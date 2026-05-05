// Victorian-era 19th-century tile pack — 8x8 each.
// Palette indices (PICO-8): see engine/palette.js for the legend.
// Decoration tiles (bush / tree / lamppost) assume a grass background;
// transparent areas are filled with index 3 (dark green) so they read
// correctly when placed on grass without a separate overlay layer.

const _ = -1;

// --- Streets / floors ---

// Cobblestone — mottled grey, suitable for streets and courtyards.
export const COBBLESTONE = [
  [ 6, 5, 6, 6, 5, 6, 5, 6],
  [ 5, 6, 6, 5, 6, 6, 6, 5],
  [ 6, 6, 5, 6, 5, 6, 6, 6],
  [ 6, 5, 6, 6, 6, 5, 5, 6],
  [ 5, 6, 5, 6, 6, 6, 5, 6],
  [ 6, 6, 6, 5, 6, 5, 6, 5],
  [ 6, 5, 6, 6, 5, 6, 6, 6],
  [ 5, 6, 6, 5, 6, 6, 5, 6],
];

// Wood plank — interior floor, parallel grain with mortar lines every 4 rows.
export const WOOD_PLANK = [
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 9, 4, 4, 9, 4, 4, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 9],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 4, 9, 4, 4, 9, 4, 4],
  [ 9, 4, 4, 4, 4, 4, 4, 4],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// --- Walls ---

// Brick — sooty Victorian brown brick, offset courses, dark mortar.
export const BRICK = [
  [ 4, 4, 8, 4, 4, 0, 4, 4],
  [ 4, 4, 4, 4, 4, 0, 4, 4],
  [ 4, 0, 4, 4, 4, 0, 4, 4],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 4, 4, 0, 4, 4, 4, 4, 8],
  [ 4, 4, 0, 4, 8, 4, 4, 4],
  [ 4, 4, 0, 4, 4, 4, 4, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// Roof red tiles — overlapping clay tiles in alternating courses.
export const ROOF_RED = [
  [ 8, 2, 8, 8, 2, 8, 8, 2],
  [ 8, 8, 8, 8, 8, 8, 8, 8],
  [ 2, 8, 8, 2, 8, 8, 2, 8],
  [ 8, 8, 8, 8, 8, 8, 8, 8],
  [ 8, 2, 8, 8, 2, 8, 8, 2],
  [ 8, 8, 8, 8, 8, 8, 8, 8],
  [ 2, 8, 8, 2, 8, 8, 2, 8],
  [ 8, 8, 8, 8, 8, 8, 8, 8],
];

// Wrought-iron fence — bars with two rails. Grass background.
export const IRON_FENCE = [
  [ 3, 0, 3, 0, 3, 0, 3, 0],
  [ 3, 0, 3, 0, 3, 0, 3, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 3, 0, 3, 0, 3, 0, 3, 0],
  [ 3, 0, 3, 0, 3, 0, 3, 0],
  [ 3, 0, 3, 0, 3, 0, 3, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 3, 0, 3, 0, 3, 0, 3, 0],
];

// --- Decorations (assume grass beneath) ---

// Bush — small leafy shrub on grass.
export const BUSH = [
  [ 3, 3,11,11,11,11, 3, 3],
  [ 3,11,11, 3,11,11,11, 3],
  [11,11, 3,11,11,11, 3,11],
  [11, 3,11,11,11,11,11,11],
  [ 3,11,11, 3,11,11, 3,11],
  [ 3, 3,11,11,11,11, 3, 3],
  [ 3, 3, 3,11,11, 3, 3, 3],
  [ 3, 3, 3, 3, 3, 3, 3, 3],
];

// Oak tree — laid out as a 2x2 (16x16) using NW / NE / SW / SE quadrants.
// Trunk straddles the seam at full-image cols 6..9.
export const TREE_NW = [
  [ 3, 3, 3, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 3, 3, 3, 3,11],
  [ 3, 3, 3, 3, 3,11,11,11],
  [ 3, 3, 3, 3,11,11,11,11],
  [ 3, 3, 3,11,11,11,11,11],
  [ 3, 3,11,11,11, 3,11,11],
  [ 3, 3,11,11, 3,11,11,11],
  [ 3,11,11,11,11,11,11, 3],
];

export const TREE_NE = [
  [ 3, 3, 3, 3, 3, 3, 3, 3],
  [11, 3, 3, 3, 3, 3, 3, 3],
  [11,11,11, 3, 3, 3, 3, 3],
  [11,11,11,11, 3, 3, 3, 3],
  [11,11,11,11,11, 3, 3, 3],
  [11,11, 3,11,11,11, 3, 3],
  [11,11,11, 3,11,11, 3, 3],
  [ 3,11,11,11,11,11,11, 3],
];

export const TREE_SW = [
  [ 3,11,11, 3,11,11,11,11],
  [ 3,11,11,11,11,11, 3,11],
  [ 3, 3,11,11,11, 3,11,11],
  [ 3, 3, 3,11, 3,11,11, 4],
  [ 3, 3, 3, 3, 3, 3, 4, 4],
  [ 3, 3, 3, 3, 3, 3, 4, 4],
  [ 3, 3, 3, 3, 3, 3, 4, 4],
  [ 3, 3, 3, 3, 3, 4, 4, 4],
];

export const TREE_SE = [
  [11,11,11, 3,11,11,11, 3],
  [11, 3,11,11,11, 3,11, 3],
  [11,11, 3,11,11,11, 3, 3],
  [ 4,11,11, 3,11, 3, 3, 3],
  [ 4, 4, 3, 3, 3, 3, 3, 3],
  [ 4, 4, 3, 3, 3, 3, 3, 3],
  [ 4, 4, 3, 3, 3, 3, 3, 3],
  [ 4, 4, 4, 3, 3, 3, 3, 3],
];

// Gas lamppost — 2 tiles tall. Top has the lantern, bot is the post.
// 10 = yellow flame light, 0 = black ironwork, 3 = grass background.
export const LAMPPOST_TOP = [
  [ 3, 3, 0, 0, 0, 3, 3, 3],
  [ 3, 0, 0,10,10, 0, 3, 3],
  [ 3, 0,10,10,10,10, 0, 3],
  [ 3, 0,10,10,10,10, 0, 3],
  [ 3, 0, 0, 0, 0, 0, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
];

export const LAMPPOST_BOT = [
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 3, 0, 3, 3, 3, 3],
  [ 3, 3, 0, 0, 0, 3, 3, 3],
  [ 3, 0, 0, 0, 0, 0, 3, 3],
];
