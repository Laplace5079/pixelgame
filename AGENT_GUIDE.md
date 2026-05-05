# pixelgame — Agent Guide

Cold-start handbook for an LLM agent extending this 2D pixel-engine project.
Pairs with `SCHEMA.md` (formal JSON schema) and `tools/agent.js` (CLI for
introspection + scaffolding).

> **First thing to run** when entering this repo:
> ```
> node tools/agent.js status        # what's here
> node tools/agent.js validate      # is anything broken
> ```

---

## 1. What this engine is

- Vanilla JS ES Modules + HTML5 Canvas, **zero dependencies**.
- Internal resolution **240×136**, integer-scaled to the window (`engine/canvas.js`).
- PICO-8 16-color palette (`engine/palette.js`).
- Content-driven: everything a map can reference is a string in `assets/registry.js`.
- Server: zero-dep Node `server.js` on **:8080**, with a `POST /api/save/maps/*.json` endpoint for the in-game editor.
- Boot path: `index.html` → `main.js` → `loadMap('./assets/maps/<name>.json')`.

**Architecture layers** (do not cross):

| Layer | Path | Mutate? |
|---|---|---|
| Runtime | `engine/*.js` | Yes, when adding new mechanics. Stable APIs. |
| Content | `assets/{tiles,sprites,maps}` + `registry.js` | Freely; this is the game data. |
| Generators / tools | `tools/*.js` | Freely; one-shot scripts. |

---

## 2. Engine module index

| Module | Exports | Purpose |
|---|---|---|
| `canvas.js` | `createScreen(w,h,scale?)`, `clear`, `present`, `pset`, `rectFill` | Pixel buffer + auto-fit window scaling (omit `scale` to fit). |
| `palette.js` | `PALETTE` (16-entry uint32 array) | Index → 0xAABBGGRR colour. |
| `loop.js` | `startLoop(update, render)` | Fixed-dt main loop. |
| `input.js` | `axis()`, `keyDown(code)`, `consumePress(code)` | Held + edge-trigger keyboard. PREVENT list intercepts movement keys. |
| `sprite.js` | `makeSprite(arr2d)`, `drawSprite` | Build sprite from palette-index 2D array; supports horizontal flip. |
| `tilemap.js` | `makeTilemap`, `drawTilemap` | Render visible tile range with camera offset. |
| `collide.js` | `moveAndCollide(player, dx, dy, tilemap)` | Axis-separated AABB vs solid tiles. |
| `camera.js` | `makeCamera()`, `followPlayer` | Camera that clamps to map bounds. |
| `loader.js` | `loadMap(url)`, `parseMap`, `serializeMap` | Map JSON → runtime form (validates char→tile, sprites, regions). |
| `events.js` | `tickEvents`, `tryInteract`, `resetEvents` | Tile-trigger events (step/interact); applies reward/cost; uses `dialog.js`. |
| `dialog.js` | `showDialog(text, onClose?)`, `dialogOpen`, `hideDialog` | DOM-based modal text. Z/Space/Enter/Esc closes. |
| `interact.js` | `attemptInteract`, `facingFromAxis` | Z-key handler: tries event in front → behind → under, else fallback EXAMINE table. |
| `font.js` | `drawText(screen, txt, x, y, color, opts?)`, `CHAR_W`, `CHAR_H`, `ADVANCE` | 5×7 ASCII pixel font with 1-px shadow. **No CJK** — use DOM for Chinese. |
| `hud.js` | `drawHUD(screen, state)`, `drawWarnings` | Bottom 18-px strip: HP/MP/SAN bars + Ruen wallet + floats. |
| `banner.js` | `showBanner(title, sub?)` | DOM toast (top-center, fade-in/out 2.4s). Renders Chinese. |
| `regions.js` | `tickRegions`, `currentRegion`, `resetRegions` | Named rectangular zones; `enter`/`tick` reward bags + banner. Calls `quests.notifyRegionEnter`. |
| `minimap.js` | `buildMinimapBuffer(loaded)`, `drawMinimap(screen, mm, player, ts, t, questTarget?)` | Top-right scaled overview; downsamples to ≤60×50 px; flashes player + quest target. |
| `player_state.js` | `makePlayerState`, `applyReward`, `canAfford`, `tickStamina`, `formatMoney`, `PENCE_PER_*` | RPG state + Ruen-currency wallet (1£ = 20s = 240d). |
| `quests.js` | `QUESTS`, `initQuests`, `notifyRegionEnter`, `setActiveQuest`, `getActiveQuest`, `questsState`, `getQuestById`, `resetQuests` | Open-world quest log; auto-completes by region visit; chain-unlock evaluation. |
| `quest_log.js` | `toggleQuestLog`, `showQuestLog`, `hideQuestLog`, `isQuestLogOpen` | DOM panel listing active / available / done / locked. Q toggles, 1–9 set active. |
| `editor.js` | (legacy, not wired into main.js) | Tile-paint editor; was removed from boot path. Leave for future. |

### Data flow per frame

```
update(dt):
  Q   → toggleQuestLog              (always)
  if questLogOpen → return
  Z   → attemptInteract             (unless dialogOpen)
  if dialogOpen → return
  axis() → moveAndCollide → tickEvents → tickRegions
                                         └→ notifyRegionEnter → quest auto-complete chain

render():
  drawTilemap → drawSprite (decorations) → drawSprite (player)
  → drawWarnings → drawMinimap(active quest target) → drawHUD
```

---

## 3. Game systems already built

### 3.1 Player state (`player_state.js`)
Numbers: `hp/hpMax`, `mp/mpMax`, `san/sanMax`, `pence`. Default 100/50/100/72.

Rewards/costs are **bags**: `{ hp, mp, san, pence, hpMax, mpMax, sanMax }`.
- `applyReward(state, bag)` clamps to max and pushes a float text.
- `canAfford(state, cost)` checks before deducting.
- Legacy alias: `gp` is treated as `pence` for older content.

`formatMoney(72) → "6s"`, `formatMoney(245) → "1£ 0s 5d"`.

### 3.2 Regions (`regions.js`)
Per map, `regions: [{ name, sub, x, y, w, h, banner?, enter?, tick? }]`.
- Player tile center is sampled each frame.
- On entry: banner toast (unless `banner:false`) + once-per-session `enter` reward.
- While inside: `tick` reward applied **every second**.
- `notifyRegionEnter(name, state)` is called on first entry — drives quest progress.

### 3.3 Events (`events.js`)
Per map, `events: [{ type:'dialog', tx, ty, trigger, text, ... }]`.
- `trigger: 'step'` — fires on walk-onto. Honors `once`.
- `trigger: 'interact'` — fires on Z when facing the tile (or on/behind it).
- Optional fields: `reward`, `cost`, `speaker`, `once`.
- Cost is checked first; if insufficient, shows `（金镑或精力不够。）` and aborts.

### 3.4 Quests (`quests.js` + `quest_log.js`)
- `QUESTS` array of `{ id, chapter, title, desc, target:{region}, unlock, reward }`.
- Unlock: `null` (start) | `{quest:'id'}` | `{region:'name'}`.
- On region enter: any unlocked quest with that target completes; chain re-evaluates locks; newly-unlocked quests whose target was already visited auto-complete in the same step.
- `active` quest = first unlocked-incomplete; minimap draws a flashing yellow cross at its target region center.
- Q opens DOM log; 1–9 reassign active.

### 3.5 Dialog / Banner / Quest log
All three are DOM overlays so Chinese renders. They sit above the canvas with `z-index` 150–300.

The pixel font (`font.js`) is **ASCII only**. Use it for HUD labels (HP/MP/SAN, money), but *not* for region names, quest titles, or any narrative text.

### 3.6 Minimap (`minimap.js`)
Auto-downsamples so map ≤ 60×50 buffer pixels. `TILE_COLOR` lookup maps tile name → palette index; unknown tiles render as dark grey. Pass an optional `questTarget` argument with `{region}` or `{tx,ty}` to draw the target marker.

### 3.7 HUD (`hud.js`)
Bottom 18-px strip, drawn over the world. Reserves `WORLD_H = SCREEN_H - 18` for camera follow. Below 25 % HP or SAN, edges flash red/purple.

---

## 4. Recipes

### 4.1 Add a new quest

```bash
node tools/agent.js scaffold quest <id> '<region-name>'
```
Paste the snippet into `engine/quests.js`'s `QUESTS` array. Then:
```bash
node tools/agent.js validate    # checks region ref + unlock chain
```

### 4.2 Add a new region

1. Edit `tools/gen_tingen.js` `buildRegions()` (or your generator) — or directly
   edit `assets/maps/<name>.json`'s `regions[]`.
2. `node tools/agent.js scaffold region '<name>' <x> <y> <w> <h> enter '{"san":5}'`
3. `node tools/gen_tingen.js && node tools/agent.js validate`

### 4.3 Add an interactive NPC

1. Sprite (if new): `node tools/agent.js scaffold sprite WORKER 16 16` → fill the array → register in `assets/registry.js`.
2. Decoration entry in map JSON: `{ "sprite": "worker", "tx": 12, "ty": 22 }`.
3. Interact event at the same tile (or in front):
   ```bash
   node tools/agent.js scaffold event 12 22 --interact \
     --speaker "工人" --text "搬一天砖才挣两便士..." \
     --reward "san:-2"
   ```
4. Re-run the generator (if using one) or edit JSON directly. Then validate.

### 4.4 Add a new tile

```bash
node tools/agent.js scaffold tile MARBLE   # writes assets/tiles/marble.js
```
Fill the 2D array (palette indices 0–15, `_` for transparent) — `assets/tiles/tingen.js` is a good reference. Then add to `registry.js`. To make it solid, add the name to `DEFAULT_SOLID` (or the map's `solid[]`). Add a fallback to `interact.js`'s `EXAMINE` table for the Z-key examine line. Add a colour to `minimap.js`'s `TILE_COLOR`.

### 4.5 Add a whole new map

1. Author or generate the JSON under `assets/maps/<name>.json` (see `SCHEMA.md`).
2. Switch the loadMap call in `main.js`: `loadMap('./assets/maps/<name>.json')`.
3. `node tools/agent.js validate assets/maps/<name>.json`.

### 4.6 Regenerate Tingen after generator changes

```bash
node tools/gen_tingen.js && node tools/agent.js validate
```

### 4.7 Run the game / dev server

```bash
node server.js          # serves :8080
# open http://localhost:8080
```
On error, the game's red banner appears top-left; otherwise it's silent.

---

## 5. Constraints / gotchas

- **No CJK in canvas.** The 5×7 pixel font has only ASCII + £/s/d. Anything Chinese MUST go through DOM (dialog/banner/quest_log). Don't try to `drawText` a region name.
- **Reserve the bottom 18 px** for the HUD strip when following the camera (see `WORLD_H` in `main.js`).
- **Z key dual-use.** The dialog overlay's keydown listener is **capture-phase + stopPropagation**. Don't add a non-capture handler for KeyZ that tries to read it before/after dialogs.
- **Walking does NOT drain HP.** That's by design (was changed; don't re-add). HP only changes via region `tick` effects (东区/南区) and event costs.
- **Editor mode is unwired.** `editor.js` exists but is not imported by `main.js`. Keep it that way unless the user asks.
- **Map JSON's `regions` field is loader-aware** but the included `serializeMap` in `loader.js` does not emit it — generator is the source of truth for regions. If you want the editor to round-trip them, extend `serializeMap`.
- **Always re-run the generator** after editing `tools/gen_tingen.js`. Hand-editing the JSON works for one-off tweaks but is lost when the generator regenerates.
- **PICO-8 palette is fixed.** Only indices 0–15 (and `-1` for transparent). New colours require palette edits, which break existing art.

---

## 6. CLI quick reference (`tools/agent.js`)

```
status                                  overview
list palette|tiles|sprites|maps|regions|events|decorations|quests
validate [map]                          schema + cross-ref check
scaffold tile <NAME>                    write empty 8x8 tile module
scaffold sprite <NAME> [w] [h]          write empty WxH sprite module
scaffold quest <id> <region>            print quest object
scaffold region <name> <x> <y> <w> <h> [enter|tick] [reward.json]
scaffold event <tx> <ty> [--interact|--step] [--text "..."] [--reward k:v,k:v] [--cost k:v] [--speaker "name"] [--once]
help
```

Default map for `list`/`validate` is `assets/maps/tingen.json`.

---

## 6.5 RPG systems (added 2026-05-04)

The engine now ships a full Lord-of-the-Mysteries Beyonder loop:

**Items + inventory** (`items.js`, `inventory.js`, `inventory_ui.js`)
- Item registry by id, with kinds: `material`, `recipe`, `potion`, `weapon`, `consumable`, `misc`. 30-slot stacking inventory.
- I key opens DOM panel; per-item action buttons (use / equip / learn / drink / discard).

**Pathways + potions** (`potions.js`)
- 5 pathways: `seer`, `clown`, `sailor`, `warrior`, `apprentice`, `sun`. Each has `church`, `churchRegion`, Sequence-9 `recipe`, `potion`, `materials[]`, and `seq9.bonus` stat reward.
- `learnRecipe` consumes inventory item, adds to `state.recipes`. `brewPotion` consumes 4 materials + 5 MP. `digestPotion` checks pathway match + sequence gate; mismatch = HP/SAN catastrophe.

**Combat** (`combat.js`) — DOM modal turn-based. 5 monsters defined (`thunderbird`, `mist_wraith`, `flame_bull`, `spider_demon`, `fire_sprite`). Each has hp/atk/atkVar/sanHit/drops/bounty. Player damage = (weapon.atk||3)+1+rand(6). Defend halves; run = 50%. Loss = respawn at 1 HP, half pence.

**Multimap** (`multimap.js`) — `transition` events queue a target `{ map, exit }`; main.js drains the queue post-tick, calls `loadMap`, rebuilds minimap, places player at `exits[name]`. Tingen ↔ wilderness already wired.

**POI markers** (`poi.js`) — `loaded.source.pois[]` drives colored 3-px crosses on the minimap. Kinds: `home`/`bed`/`church`/`shop`/`market`/`exit`/`boss`. DOM legend installed at boot via `installPoiLegend()`.

**Character creation** (`character.js`) — `showCharacterModal()` returns `{ name, pathway }`. Random Tingen-flavoured names (25 first × 20 last). Number keys 1–6 pick pathway; Enter starts.

**Quests** are now pathway-aware: `initQuests(state)` templates the main story for the chosen pathway (visit church → buy recipe → learn → collect → brew → digest). Side quests static. New completion modes: `region`, `has_item`, `all_items`, `tag`, `sequence`. Call `tickQuests(state)` once per frame for cheap re-evaluation.

**New event types** (extend `events.js`):
- `transition { target:{ map, exit } }` — multi-map jump
- `combat     { monster: 'thunderbird' }` — start fight
- `shop       { title, items:[{ id, price?, stock? }] }` — DOM shop with B-key buy/sell toggle
- `brew                                    ` — opens brewing pot (only at home — but engine doesn't enforce, the JSON does by tile placement)
- `sleep                                   ` — restore HP/MP, +SAN 30
- `pickup     { item, count? }             ` — give-once
- `harvest    { item, chance, cooldown? }  ` — repeatable random pickup with per-tile cooldown

**Player state additions** (`player_state.js`):
- `name`, `pathway`, `sequence` (10 = mortal, 9 = first Beyonder rung), `digestion`
- `inventory` (uses inventory.js), `recipes` (Set of learned ids), `tags` (Set of arbitrary flags), `weapon` (equipped item id or null)

**Map JSON additions**: `pois[]` and `exits{}` (see SCHEMA.md §4.5 / §4.6).

**Smoke test**: `node tools/smoke_full.js` exercises the full pathway loop end-to-end (visit church → recipe → 4 mats → brew → digest → seq 9).

## 7. What's NOT built (deliberate gaps)

- ~~Multi-map transitions~~ ✓ shipped
- ~~Combat / damage / enemies~~ ✓ shipped (5 monsters)
- ~~Inventory / items~~ ✓ shipped (30 slots + 6 kinds)
- NPC AI / patrol / random movement.
- Audio.
- Save / load to disk (state is fresh every page reload).
- Time-of-day cycle.
- Pixel-font CJK (would need a 12×12 glyph atlas).
- Sequence-8/7/6 advancement (only 9 implemented; recipe/potion structure can extend).
- Equippable armor / accessories (only weapon slot exists).
- Multi-character party.

Add any of these as new modules under `engine/`, then update this file + `SCHEMA.md`.
