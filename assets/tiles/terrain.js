// 8x8 terrain tiles. Each is a 2D array of PICO-8 palette indices.
// Sprinkled accent pixels keep large areas from looking flat.

// 3 = dark green, 11 = bright green
export const GRASS = [
  [ 3, 3, 3,11, 3, 3, 3, 3],
  [ 3, 3, 3, 3, 3, 3, 3,11],
  [11, 3, 3, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 3,11, 3, 3, 3],
  [ 3, 3,11, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 3, 3, 3,11, 3],
  [11, 3, 3, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 3,11, 3, 3, 3],
];

// 5 = dark grey, 6 = light grey, 0 = black mortar
export const STONE = [
  [ 6, 6, 0, 6, 6, 6, 0, 6],
  [ 6, 5, 0, 5, 6, 5, 0, 5],
  [ 6, 6, 0, 6, 6, 6, 0, 6],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 6, 0, 6, 6, 5, 0, 6, 6],
  [ 5, 0, 5, 5, 6, 0, 5, 5],
  [ 6, 0, 6, 6, 6, 0, 6, 6],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// 12 = blue, 1 = dark blue depth, 7 = white foam
export const WATER = [
  [12,12, 1,12,12,12,12, 1],
  [12,12,12,12,12, 7,12,12],
  [ 1,12,12,12,12,12,12,12],
  [12,12,12, 7,12,12,12,12],
  [12,12,12,12,12,12, 1,12],
  [ 1,12,12,12,12,12,12,12],
  [12,12, 7,12,12,12,12,12],
  [12,12,12,12,12,12,12, 1],
];

// 4 = brown, 9 = orange flecks, 5 = grey pebbles
export const DIRT = [
  [ 4, 4, 4, 4, 9, 4, 4, 4],
  [ 4, 4, 5, 4, 4, 4, 4, 4],
  [ 4, 9, 4, 4, 4, 4, 5, 4],
  [ 4, 4, 4, 4, 4, 9, 4, 4],
  [ 9, 4, 4, 5, 4, 4, 4, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 9],
  [ 4, 5, 4, 4, 4, 4, 4, 4],
  [ 4, 4, 4, 9, 4, 4, 4, 4],
];

// Tile id constants — keep stable; map data references these.
export const TID = {
  GRASS: 0,
  STONE: 1,
  WATER: 2,
  DIRT:  3,
};

export const TILE_PIXELS = [GRASS, STONE, WATER, DIRT];
