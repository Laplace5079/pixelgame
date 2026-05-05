// Asset registry — single import surface for everything map JSON can reference
// by name. Add new tiles/sprites here so map files and the editor can find them.
//
// Tiles: each entry is a 2D array of palette indices (8x8 by default).
// Sprites: same shape, sized per sprite (hero/NPC default 16x16).
// To add a new tile/sprite: import it here, add to the matching object below.

import { GRASS, STONE, WATER, DIRT } from './tiles/terrain.js';
import {
  COBBLESTONE, BRICK, IRON_FENCE, WOOD_PLANK, ROOF_RED,
  BUSH, TREE_NW, TREE_NE, TREE_SW, TREE_SE,
  LAMPPOST_TOP, LAMPPOST_BOT,
} from './tiles/victorian.js';
import {
  CATHEDRAL_WALL, CATHEDRAL_WINDOW, CATHEDRAL_DOOR,
  ROOF_SLATE, SPIRE_TOP,
  GRAVESTONE, SIGNPOST,
  CHIMNEY_TOP, CHIMNEY_BOT,
  DOCK, BRIDGE, RAIL_H,
  GARDEN, RIVER,
  LIGHTHOUSE_TOP, LIGHTHOUSE_BOT,
  FOUNTAIN, STATUE, CLOCK_FACE,
  TRAIN_ENGINE, TRAIN_CAR,
  BOAT, FLOWERBED, POSTBOX,
  RAIL_V, IRON_BRIDGE, AWNING, SAND,
} from './tiles/tingen.js';

import {
  HERO_IDLE, HERO_WALK_A, HERO_WALK_B,
  HERO_DOWN_IDLE, HERO_DOWN_A, HERO_DOWN_B,
  HERO_UP_IDLE,   HERO_UP_A,   HERO_UP_B,
  HERO_SIDE_IDLE, HERO_SIDE_A, HERO_SIDE_B,
} from './sprites/hero.js';
import { GENTLEMAN } from './sprites/victorian/gentleman.js';
import { LADY }      from './sprites/victorian/lady.js';
import { BOBBY }     from './sprites/victorian/bobby.js';
import { URCHIN }    from './sprites/victorian/urchin.js';
import { KLEIN }     from './sprites/tingen/klein.js';
import { BENSON }    from './sprites/tingen/benson.js';
import { MELISSA }   from './sprites/tingen/melissa.js';
import { DUNN }      from './sprites/tingen/dunn.js';
import { NIGHTHAWK } from './sprites/tingen/nighthawk.js';
import { PRIEST }    from './sprites/tingen/priest.js';
import { WORKER }    from './sprites/tingen/worker.js';
import { SCHOLAR }   from './sprites/tingen/scholar.js';
import { STUDENT }   from './sprites/tingen/student.js';
import { MERCHANT }  from './sprites/tingen/merchant.js';
import { FISHERMAN } from './sprites/tingen/fisherman.js';
import { RICH_LADY } from './sprites/tingen/rich_lady.js';
import { THIEF }     from './sprites/tingen/thief.js';
import { DIVINER }   from './sprites/tingen/diviner.js';
import { KEEPER }    from './sprites/tingen/keeper.js';

export const TILES = {
  // Generic terrain
  grass:        GRASS,
  stone:        STONE,
  water:        WATER,
  dirt:         DIRT,
  // Victorian set
  cobblestone:  COBBLESTONE,
  brick:        BRICK,
  iron_fence:   IRON_FENCE,
  wood_plank:   WOOD_PLANK,
  roof_red:     ROOF_RED,
  bush:         BUSH,
  tree_nw:      TREE_NW,
  tree_ne:      TREE_NE,
  tree_sw:      TREE_SW,
  tree_se:      TREE_SE,
  lamppost_top: LAMPPOST_TOP,
  lamppost_bot: LAMPPOST_BOT,
  // Tingen set
  cathedral_wall:   CATHEDRAL_WALL,
  cathedral_window: CATHEDRAL_WINDOW,
  cathedral_door:   CATHEDRAL_DOOR,
  roof_slate:       ROOF_SLATE,
  spire_top:        SPIRE_TOP,
  gravestone:       GRAVESTONE,
  signpost:         SIGNPOST,
  chimney_top:      CHIMNEY_TOP,
  chimney_bot:      CHIMNEY_BOT,
  dock:             DOCK,
  bridge:           BRIDGE,
  rail_h:           RAIL_H,
  garden:           GARDEN,
  river:            RIVER,
  lighthouse_top:   LIGHTHOUSE_TOP,
  lighthouse_bot:   LIGHTHOUSE_BOT,
  fountain:         FOUNTAIN,
  statue:           STATUE,
  clock_face:       CLOCK_FACE,
  train_engine:     TRAIN_ENGINE,
  train_car:        TRAIN_CAR,
  boat:             BOAT,
  flowerbed:        FLOWERBED,
  postbox:          POSTBOX,
  rail_v:           RAIL_V,
  iron_bridge:      IRON_BRIDGE,
  awning:           AWNING,
  sand:             SAND,
};

export const SPRITES = {
  // Player (4-direction set; legacy aliases kept for older code/maps)
  hero_idle:      HERO_IDLE,
  hero_walk_a:    HERO_WALK_A,
  hero_walk_b:    HERO_WALK_B,
  hero_down_idle: HERO_DOWN_IDLE,
  hero_down_a:    HERO_DOWN_A,
  hero_down_b:    HERO_DOWN_B,
  hero_up_idle:   HERO_UP_IDLE,
  hero_up_a:      HERO_UP_A,
  hero_up_b:      HERO_UP_B,
  hero_side_idle: HERO_SIDE_IDLE,
  hero_side_a:    HERO_SIDE_A,
  hero_side_b:    HERO_SIDE_B,
  // Victorian NPCs (idle frame only — extend with walk frames as needed)
  gentleman: GENTLEMAN,
  lady:      LADY,
  bobby:     BOBBY,
  urchin:    URCHIN,
  // Tingen-specific NPCs (Lord-of-the-Mysteries Vol. 1 cast)
  klein:     KLEIN,
  benson:    BENSON,
  melissa:   MELISSA,
  dunn:      DUNN,
  nighthawk: NIGHTHAWK,
  priest:    PRIEST,
  worker:    WORKER,
  scholar:   SCHOLAR,
  student:   STUDENT,
  merchant:  MERCHANT,
  fisherman: FISHERMAN,
  rich_lady: RICH_LADY,
  thief:     THIEF,
  diviner:   DIVINER,
  keeper:    KEEPER,
};

// Editor's default tile palette. Order = number-key shortcut order
// (1..9, then 0 = slot 10; remaining tiles still selectable by clicking).
// Char is what the JSON map's `rows` strings use to refer to this tile.
export const TILE_PALETTE = [
  { name: 'grass',        char: '.' },
  { name: 'cobblestone',  char: 'c' },
  { name: 'brick',        char: 'b' },
  { name: 'roof_red',     char: 'r' },
  { name: 'wood_plank',   char: 'p' },
  { name: 'iron_fence',   char: 'f' },
  { name: 'bush',         char: 'o' },
  { name: 'lamppost_top', char: 'L' },
  { name: 'lamppost_bot', char: 'l' },
  { name: 'dirt',         char: ':' },  // 0 key
  { name: 'stone',        char: '#' },
  { name: 'water',        char: '~' },
  { name: 'tree_nw',      char: '1' },
  { name: 'tree_ne',      char: '2' },
  { name: 'tree_sw',      char: '3' },
  { name: 'tree_se',      char: '4' },
  // Tingen extension — selectable by clicking in the editor.
  { name: 'cathedral_wall',   char: 'A' },
  { name: 'cathedral_window', char: 'W' },
  { name: 'cathedral_door',   char: 'D' },
  { name: 'roof_slate',       char: 'R' },
  { name: 'spire_top',        char: 'S' },
  { name: 'gravestone',       char: 'g' },
  { name: 'signpost',         char: 's' },
  { name: 'chimney_top',      char: 'C' },
  { name: 'chimney_bot',      char: 'h' },
  { name: 'dock',             char: 'k' },
  { name: 'bridge',           char: 'B' },
  { name: 'rail_h',           char: '=' },
  { name: 'garden',           char: ',' },
  { name: 'river',            char: 'v' },
];

// Tiles considered solid (block movement) when a map JSON omits its own list.
export const DEFAULT_SOLID = [
  'stone', 'water', 'brick', 'iron_fence', 'roof_red',
  'tree_sw', 'tree_se', 'lamppost_bot',
  // Tingen
  'cathedral_wall', 'cathedral_window', 'roof_slate', 'spire_top',
  'chimney_top', 'chimney_bot', 'river',
  'lighthouse_top', 'lighthouse_bot', 'statue', 'clock_face',
  'train_engine', 'train_car',
];
