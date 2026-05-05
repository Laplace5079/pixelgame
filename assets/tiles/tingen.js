// Tingen tile pack — Lord-of-the-Mysteries Victorian-gothic flavour, 8x8 each.
// Palette indices (PICO-8): see engine/palette.js for the legend.
// Decoration tiles (gravestone / signpost / chimney) bake a grass background
// into transparent areas, matching the engine convention used in victorian.js.

const _ = -1;

// --- Walls / surfaces ---

// Cathedral wall — pale limestone ashlar, lighter than the sooty brick.
// Solid block; used for the body of the Saint Selena Cathedral and the
// River-and-Sea Church.
export const CATHEDRAL_WALL = [
  [ 6, 6, 6, 6, 6, 6, 6, 5],
  [ 6, 7, 7, 7, 7, 7, 6, 5],
  [ 6, 7, 6, 6, 6, 7, 6, 5],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 6, 6, 6, 6, 6, 6, 6, 5],
  [ 6, 7, 7, 7, 7, 7, 6, 5],
  [ 6, 7, 6, 6, 6, 7, 6, 5],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Stained-glass arched window set into a stone wall.
// Cross of 7 (white) on a 1/2 (dark blue/purple) field, framed by ashlar.
export const CATHEDRAL_WINDOW = [
  [ 6, 6, 5, 5, 5, 5, 6, 6],
  [ 6, 5, 1, 2, 2, 1, 5, 6],
  [ 5, 1, 2, 7, 7, 2, 1, 5],
  [ 5, 1, 7, 7, 7, 7, 1, 5],
  [ 5, 2, 7, 1, 1, 7, 2, 5],
  [ 5, 1, 2, 7, 7, 2, 1, 5],
  [ 5, 1, 1, 2, 2, 1, 1, 5],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Tall arched cathedral door (single tile; place at building south wall).
// Walkable so the player can step "in".
export const CATHEDRAL_DOOR = [
  [ 5, 6, 5, 5, 5, 5, 6, 5],
  [ 5, 4, 4, 4, 4, 4, 4, 5],
  [ 6, 4, 4, 0, 0, 4, 4, 5],
  [ 6, 4, 0, 4, 4, 0, 4, 5],
  [ 6, 4, 4, 4, 4, 4, 4, 5],
  [ 6, 4, 4,10, 4, 4, 4, 5],
  [ 6, 4, 4, 4, 4, 4, 4, 5],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Dark-slate roof — for cathedrals, towers, the railway station.
export const ROOF_SLATE = [
  [ 0, 5, 5, 0, 5, 5, 0, 5],
  [ 5, 5, 0, 5, 5, 0, 5, 5],
  [ 5, 0, 5, 5, 0, 5, 5, 5],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 5, 5, 0, 5, 5, 0, 5, 5],
  [ 5, 0, 5, 5, 0, 5, 5, 0],
  [ 0, 5, 5, 0, 5, 5, 0, 5],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// Cathedral spire cap — black pointed roof on slate, tile sits at the
// top of a tower column.
export const SPIRE_TOP = [
  [ 3, 3, 3, 0, 0, 3, 3, 3],
  [ 3, 3, 0, 5, 5, 0, 3, 3],
  [ 3, 3, 0, 5, 5, 0, 3, 3],
  [ 3, 0, 5, 5, 5, 5, 0, 3],
  [ 3, 0, 5, 5, 5, 5, 0, 3],
  [ 0, 5, 5, 0, 0, 5, 5, 0],
  [ 0, 5, 0, 0, 0, 0, 5, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// --- Decoration tiles (assume grass beneath) ---

// Gravestone — small stone cross marker on grass; for the cathedral yard.
export const GRAVESTONE = [
  [ 3, 3, 3, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 5, 5, 3, 3, 3],
  [ 3, 3, 5, 6, 6, 5, 3, 3],
  [ 3, 5, 6, 6, 6, 6, 5, 3],
  [ 3, 5, 5, 6, 6, 5, 5, 3],
  [ 3, 3, 5, 6, 6, 5, 3, 3],
  [ 3, 3, 5, 5, 5, 5, 3, 3],
  [ 3, 3, 3, 3, 3, 3, 3, 3],
];

// Signpost — wooden plaque on a post, used to label streets.
// Players walk past, the actual street name appears in a step dialog.
export const SIGNPOST = [
  [ 3, 3, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 9, 4, 4, 9, 4, 3],
  [ 3, 4, 4, 4, 4, 4, 4, 3],
  [ 3, 4, 9, 4, 4, 9, 4, 3],
  [ 3, 3, 4, 4, 4, 4, 3, 3],
  [ 3, 3, 3, 4, 4, 3, 3, 3],
  [ 3, 3, 3, 4, 4, 3, 3, 3],
  [ 3, 3, 3, 4, 4, 3, 3, 3],
];

// Brick chimney with rising smoke — for the southern factory district.
// Two-tile vertical stack (top = smoke + cap, bot = chimney brick).
export const CHIMNEY_TOP = [
  [ 3, 6, 3, 6, 6, 3, 3, 3],
  [ 6, 6, 6, 6, 3, 6, 3, 3],
  [ 3, 6, 6, 3, 6, 6, 3, 3],
  [ 3, 3, 6, 6, 6, 3, 3, 3],
  [ 3, 0, 0, 0, 0, 0, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 0, 4, 0, 4, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
];

export const CHIMNEY_BOT = [
  [ 3, 4, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 0, 4, 0, 4, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 0, 4, 0, 4, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 0, 4, 0, 4, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
  [ 3, 4, 4, 4, 4, 4, 3, 3],
];

// --- Water-edge / industrial ---

// Wooden dock plank — for piers extending over the harbour.
// Walkable; place over water tiles where you want a footpath.
export const DOCK = [
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 0, 0, 0, 0, 0, 0, 4],
  [ 4, 9, 4, 4, 4, 4, 9, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 9, 4, 4, 4, 4, 9, 4],
  [ 4, 0, 0, 0, 0, 0, 0, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
];

// Stone bridge — pale ashlar with railing dots, walkable; place over water.
export const BRIDGE = [
  [ 5, 0, 5, 0, 5, 0, 5, 0],
  [ 6, 6, 6, 6, 6, 6, 6, 6],
  [ 6, 5, 6, 6, 5, 6, 6, 5],
  [ 5, 6, 6, 5, 6, 6, 5, 6],
  [ 6, 5, 6, 6, 5, 6, 6, 5],
  [ 5, 6, 6, 5, 6, 6, 5, 6],
  [ 6, 6, 6, 6, 6, 6, 6, 6],
  [ 5, 0, 5, 0, 5, 0, 5, 0],
];

// Iron rail — single horizontal rail tile for the Tingen Railway Station yard.
export const RAIL_H = [
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 0, 4, 0, 4, 0, 4, 0, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
];

// Garden grass — slightly varied, for Welch's garden / cathedral yard.
// Same green family as `grass` but with darker tufts so it reads as
// "tended lawn" inside the iron fence.
export const GARDEN = [
  [ 3,11, 3, 3,11, 3, 3,11],
  [11, 3, 3,11, 3, 3,11, 3],
  [ 3, 3,11, 3, 3,11, 3, 3],
  [ 3,11, 3, 3, 3, 3, 3,11],
  [11, 3, 3, 3,11, 3, 3, 3],
  [ 3, 3, 3,11, 3, 3,11, 3],
  [ 3,11, 3, 3, 3,11, 3, 3],
  [ 3, 3,11, 3, 3, 3, 3,11],
];

// River water — slightly lighter than the still `water` tile, with
// a darker undercurrent suggestion. Use for the Tussock & Hoy rivers
// to distinguish them from a still pond.
export const RIVER = [
  [12, 1,12,12, 1,12,12, 1],
  [ 1,12,12, 1,12,12, 1,12],
  [12,12, 1,12,12, 1,12,12],
  [12, 1,12,12, 1,12,12, 1],
  [ 1,12,12, 1,12,12, 1,12],
  [12,12, 1,12,12, 1,12,12],
  [12, 1,12,12, 1,12,12, 1],
  [ 1,12,12, 1,12,12, 1,12],
];

// --- Civic / harbour landmarks (extended set) ---

// Lighthouse top — dome cap with a yellow burning beacon. The pillar of
// alternating white/red bands sits below it (LIGHTHOUSE_BOT).
export const LIGHTHOUSE_TOP = [
  [ 3, 3, 3, 0, 0, 3, 3, 3],
  [ 3, 3, 0,10,10, 0, 3, 3],
  [ 3, 0,10,10,10,10, 0, 3],
  [ 3, 0,10, 9, 9,10, 0, 3],
  [ 3, 0,10,10,10,10, 0, 3],
  [ 0, 5, 0, 0, 0, 0, 5, 0],
  [ 0, 5, 7, 7, 7, 7, 5, 0],
  [ 0, 7, 7, 7, 7, 7, 7, 0],
];

// Lighthouse body — banded white/red masonry tower.
export const LIGHTHOUSE_BOT = [
  [ 0, 7, 7, 7, 7, 7, 7, 0],
  [ 0, 8, 8, 8, 8, 8, 8, 0],
  [ 0, 7, 7, 7, 7, 7, 7, 0],
  [ 0, 8, 8, 8, 8, 8, 8, 0],
  [ 0, 7, 7, 7, 7, 7, 7, 0],
  [ 0, 8, 8, 8, 8, 8, 8, 0],
  [ 0, 7, 7, 0, 0, 7, 7, 0],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
];

// Stone fountain — a circular basin with a jet of pale-blue water.
// Single tile, walkable around it (mark non-solid; place on cobble or grass).
export const FOUNTAIN = [
  [ 6, 6, 5, 5, 5, 5, 6, 6],
  [ 6, 5,12,12,12,12, 5, 6],
  [ 5,12,12, 7, 7,12,12, 5],
  [ 5,12, 7,12,12, 7,12, 5],
  [ 5,12,12,12,12,12,12, 5],
  [ 6, 5,12,12,12,12, 5, 6],
  [ 6, 6, 5, 5, 5, 5, 6, 6],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Marble statue on a plinth — Goddess of the Night silhouette in pale grey.
// Solid; place on grass or cobble plazas.
export const STATUE = [
  [ 3, 3, 6, 6, 6, 6, 3, 3],
  [ 3, 6, 6, 0, 0, 6, 6, 3],
  [ 3, 6, 6, 6, 6, 6, 6, 3],
  [ 3, 3, 6, 6, 6, 6, 3, 3],
  [ 3, 3, 6, 6, 6, 6, 3, 3],
  [ 3, 6, 6, 6, 6, 6, 6, 3],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 0, 5, 5, 5, 5, 5, 5, 0],
];

// Clock-tower face — used at the top of a brick tower (e.g. University /
// City Hall). Pair below with brick tiles to make the shaft.
export const CLOCK_FACE = [
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 7, 7, 0, 0, 7, 7, 4],
  [ 4, 7, 0, 7, 7, 0, 7, 4],
  [ 4, 0, 7, 7, 0, 7, 0, 4],
  [ 4, 0, 7, 0, 7, 7, 0, 4],
  [ 4, 7, 0, 7, 7, 0, 7, 4],
  [ 4, 7, 7, 0, 0, 7, 7, 4],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
];

// Steam-engine front — the locomotive's head with smokestack and headlight.
// Place on rail-line tiles at the railway station.
export const TRAIN_ENGINE = [
  [ 5, 5, 0, 0, 0, 0, 5, 5],
  [ 0, 5, 5, 0, 0, 5, 5, 0],
  [ 0, 0, 5, 5, 5, 5, 0, 0],
  [ 5, 0, 0, 5, 5, 0, 0, 5],
  [ 5, 5, 0, 5, 5, 0, 5, 5],
  [ 0, 0,10,10,10,10, 0, 0],
  [ 0, 0, 5, 0, 0, 5, 0, 0],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Passenger train car — coupled to the engine, deeper green livery.
export const TRAIN_CAR = [
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 3, 3, 3, 3, 3, 3, 0],
  [ 0, 3,12, 0, 0,12, 3, 0],
  [ 0, 3,12, 7, 7,12, 3, 0],
  [ 0, 3,12, 0, 0,12, 3, 0],
  [ 0, 3, 3, 3, 3, 3, 3, 0],
  [ 0, 0, 5, 0, 0, 5, 0, 0],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
];

// Small fishing boat — flat hull on river/water. Place on `river` or
// `water` tiles to suggest moored craft.
export const BOAT = [
  [12,12,12,12,12,12,12,12],
  [12,12,12, 4, 4,12,12,12],
  [12,12, 4, 4, 4, 4,12,12],
  [12, 4, 4, 7, 7, 4, 4,12],
  [ 4, 4, 4, 4, 4, 4, 4, 4],
  [ 4, 0, 0, 0, 0, 0, 0, 4],
  [12, 4, 4, 4, 4, 4, 4,12],
  [12,12,12,12,12,12,12,12],
];

// Flowerbed — patch of pink/red blooms on grass; for the Central Park.
export const FLOWERBED = [
  [ 3,11, 3,11, 3,11, 3,11],
  [11,14, 8,14, 8,14, 8,11],
  [ 3,14, 8,14, 8,14, 8, 3],
  [11, 8,14, 8,14, 8,14,11],
  [ 3,14, 8,14, 8,14, 8, 3],
  [11, 8,14, 8,14, 8,14,11],
  [ 3,11, 8,11, 8,11, 8, 3],
  [11, 3,11, 3,11, 3,11, 3],
];

// British-style postbox — pillar postbox in red on a grass strip.
export const POSTBOX = [
  [ 3, 3, 8, 8, 8, 8, 3, 3],
  [ 3, 8, 8, 8, 8, 8, 8, 3],
  [ 3, 8, 0, 0, 0, 0, 8, 3],
  [ 3, 8, 8, 8, 8, 8, 8, 3],
  [ 3, 8, 8, 7, 7, 8, 8, 3],
  [ 3, 8, 8, 8, 8, 8, 8, 3],
  [ 3, 8, 8, 8, 8, 8, 8, 3],
  [ 3, 0, 0, 0, 0, 0, 0, 3],
];

// Vertical rail line — perpendicular to RAIL_H. Used at the harbour
// shunting-yard junction.
export const RAIL_V = [
  [ 4, 5, 4, 0, 4, 4, 5, 4],
  [ 4, 5, 4, 4, 4, 4, 5, 4],
  [ 4, 5, 4, 0, 4, 4, 5, 4],
  [ 4, 5, 4, 4, 4, 4, 5, 4],
  [ 4, 5, 4, 0, 4, 4, 5, 4],
  [ 4, 5, 4, 4, 4, 4, 5, 4],
  [ 4, 5, 4, 0, 4, 4, 5, 4],
  [ 4, 5, 4, 4, 4, 4, 5, 4],
];

// Iron bridge — heavier industrial-looking bridge with girder lattice;
// use across the wider Tussock crossings.
export const IRON_BRIDGE = [
  [ 0, 5, 5, 0, 5, 5, 0, 5],
  [ 5, 0, 0, 5, 0, 0, 5, 0],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 6, 6, 6, 6, 6, 6, 6, 6],
  [ 6, 6, 6, 6, 6, 6, 6, 6],
  [ 5, 5, 5, 5, 5, 5, 5, 5],
  [ 5, 0, 0, 5, 0, 0, 5, 0],
  [ 0, 5, 5, 0, 5, 5, 0, 5],
];

// Awning — striped shop awning (red/white). Put just above a building's
// door tile to suggest a storefront entrance.
export const AWNING = [
  [ 3, 3, 3, 3, 3, 3, 3, 3],
  [ 8, 7, 8, 7, 8, 7, 8, 7],
  [ 8, 7, 8, 7, 8, 7, 8, 7],
  [ 7, 8, 7, 8, 7, 8, 7, 8],
  [ 7, 8, 7, 8, 7, 8, 7, 8],
  [ 0, 0, 0, 0, 0, 0, 0, 0],
  [ 3, 3, 3, 3, 3, 3, 3, 3],
  [ 3, 3, 3, 3, 3, 3, 3, 3],
];

// Sand / beach gravel — light tan, for harbour shoreline strips.
export const SAND = [
  [15,15,15, 4,15,15,15,15],
  [15, 4,15,15,15,15, 4,15],
  [15,15,15,15, 4,15,15,15],
  [ 4,15,15, 4,15,15,15, 4],
  [15,15, 4,15,15,15, 4,15],
  [15, 4,15,15,15, 4,15,15],
  [15,15,15, 4,15,15,15,15],
  [15,15, 4,15,15,15,15, 4],
];
