# pixelgame — Authoring Schema

Formal reference for the content files an agent (or human) writes. Pairs with
`AGENT_GUIDE.md` (high-level overview, recipes) and `tools/agent.js` (CLI).

The engine (`engine/*.js`) is stable runtime. Content lives under `assets/`.
A complete game needs three kinds of file:

| Layer | Format | Where |
|---|---|---|
| Tile pixels | `.js` (2D palette-index array) | `assets/tiles/<set>.js` |
| Sprite pixels | `.js` (2D palette-index array) | `assets/sprites/<name>.js` |
| Map | `.json` | `assets/maps/<name>.json` |

Then register tiles/sprites in `assets/registry.js` so maps can refer to them by
name. Regions and quests are extra optional layers (see §4–§5).

---

## 1. Palette

PICO-8 16 colors (`engine/palette.js`):

```
 0 black         8 red
 1 dark blue     9 orange
 2 dark purple  10 yellow
 3 dark green   11 green
 4 brown        12 blue
 5 dark grey    13 lavender
 6 light grey   14 pink
 7 white        15 light peach
```

Use `-1` (or the `_` constant convention) for transparent.

---

## 2. Sprite / Tile pixel format

Plain ESM exporting a 2D array of palette indices. Rows must be uniform length.

```js
// assets/sprites/slime.js
const _ = -1;
export const SLIME = [
  [_, _,11,11,11,11, _, _],
  [_,11,11,11,11,11,11, _],
  [11,11, 0,11,11, 0,11,11],
  [11,11,11,11,11,11,11,11],
];
```

Tiles are conventionally **8×8**. Sprites can be any size — hero/NPCs are 16×16.

After creating, add to `assets/registry.js`:
```js
import { SLIME } from './sprites/slime.js';
export const SPRITES = { ..., slime: SLIME };
```

The CLI scaffold writes empty templates:
```
node tools/agent.js scaffold tile MARBLE
node tools/agent.js scaffold sprite WIZARD 16 16
```

---

## 3. Map JSON format

Top-level fields:

```json
{
  "name": "tingen",
  "tileSize": 8,
  "width": 160,
  "height": 140,
  "tiles": { ".": "grass", "#": "stone" },
  "solid": ["stone", "water"],
  "rows":  ["...", "..."],
  "spawn": { "tx": 11, "ty": 22 },
  "decorations": [],
  "events":      [],
  "regions":     []
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | Map identifier. |
| `tileSize` | number | no (8) | Pixels per tile. |
| `width`, `height` | number | yes | Grid dims in tiles. |
| `tiles` | object | yes | Single-char → registered tile name. Order defines numeric tile id. |
| `solid` | string[] | no | Tile names that block movement. |
| `rows` | string[] | yes | `height` strings of `width` chars each. |
| `spawn` | `{tx,ty}` | no (1,1) | Player start tile. |
| `decorations` | object[] | no | See §4. |
| `events` | object[] | no | See §5. |
| `regions` | object[] | no | See §6. |
| `pois` | object[] | no | See §4.5. |
| `exits` | object | no | See §4.6. |

### Validation

`engine/loader.js` throws descriptive errors:
- char in `rows` not in `tiles` → `row Y col X char 'C' not in tiles map`
- name in `tiles` not in registry → `tile name "X" not in registry`
- `rows.length != height` or wrong row width
- decoration sprite not in `SPRITES`

Run `node tools/agent.js validate` to surface all of these plus quest cross-refs.

---

## 4. Decorations

Static sprites placed on the grid. Drawn after tilemap, before player. Anchor
matches the player: feet land on `(tx, ty)`.

```json
"decorations": [
  { "sprite": "klein",   "tx": 11, "ty": 22 },
  { "sprite": "benson",  "tx": 76, "ty": 95 }
]
```

| Field | Type | Notes |
|---|---|---|
| `sprite` | string | Must be in `registry.SPRITES`. Throws on miss. |
| `tx`, `ty` | number | Tile-grid position. |

Decorations are visual only — no collision, no interaction. Pair with an
`interact` event at the same tile to make a "talkable NPC".

---

## 4.5 POI markers (eye-catching minimap dots)

Optional `pois[]` on the map JSON drives 3-px coloured cross markers on the
minimap. Independent of the active-quest indicator (single yellow cross).

```json
"pois": [
  { "kind": "home",   "name": "你的公寓 (戴利大街)", "tx": 96, "ty": 17 },
  { "kind": "church", "name": "永夜教会",            "tx": 11, "ty": 17 },
  { "kind": "shop",   "name": "北区杂货店",          "tx":105, "ty": 17 },
  { "kind": "market", "name": "下街黑市",            "tx": 78, "ty":100 },
  { "kind": "exit",   "name": "北门 → 郊野",         "tx":  3, "ty":  4 }
]
```

`kind` → palette colour: `home/bed`=11 green · `church`=10 yellow · `shop`=12 blue · `market`=14 pink · `exit`=8 red · `boss`=2 purple. A small DOM legend
explains the colours.

## 4.6 Exits (multi-map landing points)

Optional `exits{}` defines named arrival points referenced by `transition`
events from other maps:

```json
"exits": {
  "north_gate": { "tx": 3,  "ty": 5 },
  "home":       { "tx": 96, "ty": 18 }
}
```

A `transition` event in another map then references it:
```json
{ "type": "transition", "tx": 29, "ty": 37, "trigger": "step",
  "target": { "map": "tingen", "exit": "north_gate" } }
```

## 5. Events

Tile-trigger gameplay logic. Stored as a flat array; each event is checked
against the player's tile.

```json
{
  "type": "dialog",
  "tx": 12, "ty": 22,
  "trigger": "interact",
  "speaker": "本森",
  "text": "克莱因，你脸色不太好。",
  "reward": { "san": 3, "pence": 5 },
  "cost":   { "pence": 0 },
  "once": false
}
```

| Field | Type | Notes |
|---|---|---|
| `type` | string | One of: `dialog`, `transition`, `combat`, `shop`, `brew`, `sleep`, `pickup`, `harvest`. |
| `tx`, `ty` | number | Tile position. |
| `trigger` | `"step"` \| `"interact"` | Default `"step"`. `"step"` fires walking onto; `"interact"` fires on Z key when player faces (or stands on) the tile. |
| `text` | string | Dialog body. `\n` becomes a line break. |
| `speaker` | string | Optional; renders as `「name」 ` prefix. |
| `reward` | bag | See §7. Applied AFTER cost; rendered as `（体力 +5，钱包 +6d）` suffix. |
| `cost` | bag | Checked first via `canAfford`; if insufficient shows `（金镑或精力不够。）` and aborts. |
| `once` | boolean | If true, fires only the first time per session. |

### Bag fields (reward / cost / region effects)

Numbers are deltas (negative = drain). All optional:

| Key | Effect |
|---|---|
| `hp` | clamps to `[0, hpMax]` |
| `mp` | clamps to `[0, mpMax]` |
| `san` | clamps to `[0, sanMax]` |
| `hpMax` / `mpMax` / `sanMax` | raise the cap |
| `pence` | wallet, in base unit (1£ = 20s = 240d) |
| `gp` | **legacy alias** for `pence`; older content still uses this |

Scaffold an event:
```bash
node tools/agent.js scaffold event 12 22 --interact \
  --speaker "本森" --text "克莱因..." --reward "san:3,pence:5" --once
```

### Type-specific fields

```jsonc
// transition — switch maps
{ "type":"transition", "tx":3, "ty":4, "trigger":"interact",
  "target": { "map": "wilderness", "exit": "south_gate" } }

// combat — start a fight (monster ids in engine/combat.js MONSTERS)
{ "type":"combat", "tx":12, "ty":10, "trigger":"interact", "monster":"mist_wraith" }

// shop — DOM-driven buy/sell modal
{ "type":"shop", "tx":12, "ty":17, "trigger":"interact",
  "title":"永夜教会 · 修士",
  "items":[ { "id":"recipe_seer_9" }, { "id":"mat_silver_powder", "stock": 8 } ] }

// brew — open brewing pot (place near 自家 region)
{ "type":"brew", "tx":97, "ty":17, "trigger":"interact" }

// sleep — restore HP/MP/SAN
{ "type":"sleep", "tx":95, "ty":17, "trigger":"interact" }

// pickup — give once
{ "type":"pickup", "tx":40, "ty":40, "trigger":"step", "item":"misc_bread", "count":1, "once":true }

// harvest — repeatable random pickup with cooldown (seconds)
{ "type":"harvest", "tx":8, "ty":7, "trigger":"interact",
  "item":"mat_sunflower_heart", "chance":0.55, "cooldown":60 }
```

---

## 6. Regions

Named rectangular zones drawn over the tile grid. Hooked into banner toasts +
optional reward effects. **Driver of quest progress** (see §7).

```json
"regions": [
  {
    "name": "下街",
    "sub":  "BACKSTREETS",
    "x": 1, "y": 96, "w": 158, "h": 19,
    "banner": true,
    "enter": { "pence": -3 },
    "tick":  { "san": -1 }
  }
]
```

| Field | Type | Notes |
|---|---|---|
| `name` | string | Display title (Chinese OK — banner is DOM). |
| `sub` | string | Optional small subtitle in the banner. |
| `x`, `y`, `w`, `h` | number | Tile-grid rectangle. First match wins if regions overlap. |
| `banner` | boolean | Default true. Set false to suppress the entry toast. |
| `enter` | bag | Once-per-session reward on first entry. |
| `tick` | bag | Applied **every second** while inside. |

> The `serializeMap` in `engine/loader.js` does **not** currently emit
> `regions[]`, so use a generator (`tools/gen_tingen.js`) as the source of
> truth, or hand-edit the JSON post-generation.

---

## 6.5 Items / pathways / potions

Items live in `engine/items.js` (`ITEMS` registry). Pathways + brew/digest
logic live in `engine/potions.js` (`PATHWAYS`). Both are code, not JSON.

| Concept | Where | Notes |
|---|---|---|
| Item | `ITEMS[id]` | `kind: 'material'|'recipe'|'potion'|'weapon'|'consumable'|'misc'`, `name`, `desc`, `stack`, `buyPrice`, `sellPrice`, optional `atk`/`use` |
| Pathway | `PATHWAYS[id]` | `name`, `deity`, `church`, `churchRegion`, `seq9: { recipe, potion, materials[], bonus, title }` |
| Sequence | `state.sequence` | 10 = mortal, 9 = first Beyonder rung; lower number = stronger |
| Recipe learning | `state.recipes: Set<id>` | After `learnRecipe`, the recipe item is consumed and the id stored |
| Tags | `state.tags: Set<string>` | Free-form flags (e.g. `learned_recipe_seer_9`, `ate_food`); used by quest completion |

Brewing flow:
1. Player has recipe item in inventory → action **学习** sets tag + `recipes` set, consumes the slot.
2. Player has all 4 `materials` + 5 MP → interact with `brew` event tile → consumes mats + MP, produces 1 potion.
3. Player drinks potion (`服用`) → `digestPotion` checks pathway match + sequence === target+1; on success, advance sequence + apply `seq9.bonus` + tag.

Wrong-pathway or wrong-sequence drink: HP −30, SAN −50 (canon's "失序").

## 7. Quests

Quests are defined in code, not JSON: `engine/quests.js` exports `QUESTS`.
Each entry:

```js
{
  id: 'find_family',
  chapter: '主线 1',
  title: '寻找家人',
  desc: '回到下街找你哥哥本森...',
  target: { region: '下街' },         // must match a regions[].name
  unlock: null,                        // see below
  reward: { hp: 5 },                   // bag, same as events
}
```

`unlock` forms:
- `null` — available from start.
- `{ quest: 'other_id' }` — unlocks once that quest is completed.
- `{ region: '<region-name>' }` — unlocks once the player has visited.

**Completion** is automatic on entering `target.region`. Already-visited regions also auto-complete a quest the moment it unlocks (so chain quests don't force backtracking).

Active-quest selection: `setActiveQuest(id)` from quest_log; minimap arrow points there.

Scaffold:
```bash
node tools/agent.js scaffold quest meet_dunn '北区 · 红月亮街'
```

---

## 8. Registry (`assets/registry.js`)

Single import surface. Anything a map can name lives here.

```js
export const TILES   = { grass, stone, water, ..., cathedral_wall };
export const SPRITES = { hero_idle, ..., klein, benson };
export const TILE_PALETTE = [
  { name: 'grass',       char: '.' },
  { name: 'cobblestone', char: 'c' },
  ...
];
export const DEFAULT_SOLID = ['stone', 'water', ...];
```

`TILE_PALETTE` order = number-key shortcut order in the (currently unwired)
editor. Char is the per-tile JSON `rows` glyph.

---

## 9. Authoring workflow (cold start)

```bash
node tools/agent.js status        # what's already here
node tools/agent.js validate      # is anything broken
```

To add content:
1. **Tiles**: scaffold + fill array + register.
2. **Sprites**: scaffold + fill array + register.
3. **Map**: edit generator (`tools/gen_*.js`) or hand-write JSON.
4. **Events / regions / quests**: scaffold the snippet, paste, validate.
5. **Wire**: ensure `main.js` `loadMap()` points at your JSON.
6. **Run**: `node server.js` → http://localhost:8080.

The runtime loader names the offending field on any schema violation, so the
fastest debug loop is *run-the-page-and-read-the-banner*.

---

## 10. Bundled asset library (current)

Run `node tools/agent.js list tiles` and `list sprites` for the up-to-date set
(44 tiles, 31 sprites at the time of writing). Highlights:

- **Hero**: 4-direction × 3-frame set (`hero_{down,up,side}_{idle,a,b}`) plus legacy `hero_idle/walk_a/walk_b` aliases.
- **Tingen NPCs**: klein, benson, melissa, dunn, nighthawk, priest, worker, scholar, student, merchant, fisherman, rich_lady, thief, diviner, keeper.
- **Tingen tiles** (`assets/tiles/tingen.js`): cathedral wall/window/door, roof_slate, spire_top, gravestone, signpost, chimney top/bot, dock, bridge, iron_bridge, rail h/v, garden, river, lighthouse top/bot, fountain, statue, clock_face, train_engine/car, boat, flowerbed, postbox, awning, sand.

---

## 11. Engine-side schema (for runtime extensions)

These are not "content" but are documented here so an agent extending the
engine knows the existing contracts:

- **Player object** (built in `main.js`): `{ x, y, cx, cy, cw, ch, speed, facingDir: 'down'|'up'|'side', facingLeft, walkPhase, _facing: {dx,dy} }`.
- **Tilemap object** (`makeTilemap` in `tilemap.js`): `{ width, height, tileSize, data: Int8Array, tilePixels, solidIds }`.
- **Loaded map** (`loadMap` return): `{ name, tilemap, spawn, events, decorations, regions, source, nameOrder }`.
- **Camera** (`makeCamera`): `{ x, y }` in world pixels; `followPlayer` re-clamps every frame.

Any new module dropped under `engine/` should mirror the import surface style
of these files (named exports only, no default exports).
