# pixelgame — 廷根

A self-built 2D pixel engine in vanilla JS + HTML5 Canvas (zero dependencies),
hosting a *Lord of the Mysteries* (《诡秘之主》) themed RPG set in **Tingen
City, 1349**. The player picks a random name and one of five Beyonder
pathways, then has to find the right orthodox church, buy the recipe, gather
ingredients, brew, and digest a Sequence-9 potion to take their first step
into the supernatural world.

## Quick start

```bash
node server.js          # dev server on :8080
# open http://localhost:8080
```

The page auto-fits the canvas to your window (integer scale of 240×136).

## Controls

| Key | Action |
|---|---|
| WASD / Arrows | Move |
| Z | Interact / dismiss dialog |
| Q | Quest log |
| I | Inventory |
| B | Toggle buy/sell in shops |
| 1–9 | Numbered choices (quest pick / shop / brew / combat) |
| Esc | Close any panel |

## Game loop

1. **Character creation** — random Tingen-flavoured name + pick one of five
   pathways: 占卜家 / 小丑 (永夜教会), 水手 / 武者 (风暴教会),
   学徒 (知识教会), 太阳信徒 (太阳教会).
2. **Visit your church** — buy the Sequence-9 recipe (5 shillings).
3. **Learn the recipe** — open the inventory and *学习*.
4. **Collect 4 materials** — shops, churches, the back-street black market,
   wilderness monsters, or harvest tiles.
5. **Brew** at your apartment's brewing pot (戴利大街 (96,17)).
6. **Drink** — sequence advances from 10 → 9, with a permanent stat bonus.

## Architecture

| Layer | Path | Notes |
|---|---|---|
| Runtime | `engine/*.js` | Stable APIs, 29 modules |
| Content | `assets/{tiles,sprites,maps}` + `registry.js` | All map-referenceable assets |
| Tools | `tools/*.js` | Generators, validators, agent CLI |

Internal resolution: 240×136 pixels at integer scale, PICO-8 16-color palette.
ASCII-only pixel font for the HUD; everything Chinese (dialogs, banners,
inventory, quest log) is DOM-overlaid.

See `AGENT_GUIDE.md` for a cold-start tour and recipes for adding content.
See `SCHEMA.md` for the formal map JSON schema.

## CLI for content authoring

```bash
node tools/agent.js status                    # project overview
node tools/agent.js list <kind>               # palette/tiles/sprites/maps/regions/events/decorations/quests
node tools/agent.js validate                  # schema + cross-ref check
node tools/agent.js scaffold quest|tile|sprite|region|event ...
```

## Testing

```bash
node tools/smoke_full.js     # end-to-end pathway loop (visit→buy→learn→collect→brew→digest)
node tools/smoke_quests.js   # legacy quest-engine test
```

## Status

| System | State |
|---|---|
| Tilemap, camera, collision, sprite | ✓ |
| Multi-map (transition events) | ✓ |
| HUD (HP/MP/SAN/wallet bars) | ✓ |
| Region toasts + tick effects | ✓ |
| POI markers + DOM legend | ✓ |
| Inventory (30 slots, 6 kinds) | ✓ |
| Item registry (44 items) | ✓ |
| 5 pathways + brew + digest + sequence advancement | ✓ |
| Turn-based combat (5 monsters, drops, bounty) | ✓ |
| Pathway-aware main quest + 4 side quests | ✓ |
| Shops (buy + sell, 9 NPCs) | ✓ |
| Wilderness map (60×40, 7 monster spawns, harvest tiles) | ✓ |
| Save/load to disk | ✗ |
| Sequence 8/7/6/... | ✗ (Sequence 9 only) |
| Audio | ✗ |
| Multi-character / NPC AI | ✗ |
