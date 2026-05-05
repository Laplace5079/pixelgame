import { createScreen, clear, present } from './engine/canvas.js';
import { startLoop } from './engine/loop.js';
import { axis, consumePress } from './engine/input.js';
import { makeSprite, drawSprite } from './engine/sprite.js';
import { drawTilemap } from './engine/tilemap.js';
import { moveAndCollide } from './engine/collide.js';
import { loadMap } from './engine/loader.js';
import { tickEvents } from './engine/events.js';
import { dialogOpen } from './engine/dialog.js';
import { makeCamera, followPlayer } from './engine/camera.js';
import { SPRITES } from './assets/registry.js';
import { makePlayerState, tickStamina } from './engine/player_state.js';
import { drawHUD, drawWarnings } from './engine/hud.js';
import { tickRegions } from './engine/regions.js';
import { showBanner } from './engine/banner.js';
import { buildMinimapBuffer, drawMinimap } from './engine/minimap.js';
import { attemptInteract, facingFromAxis } from './engine/interact.js';
import { initQuests, getActiveQuest, tickQuests } from './engine/quests.js';
import { toggleQuestLog, isQuestLogOpen } from './engine/quest_log.js';
import { showCharacterModal } from './engine/character.js';
import { toggle as toggleInventory, isInventoryOpen } from './engine/inventory_ui.js';
import { combatActive } from './engine/combat.js';
import { consumeTransition, performTransition } from './engine/multimap.js';
import { drawPoiMarkers, installPoiLegend } from './engine/poi.js';

const log = (m) => (window.__log ? window.__log(m) : console.log(m));

const SCREEN_W = 240;
const SCREEN_H = 136;
const WORLD_H = SCREEN_H - 18;

const screen = createScreen(SCREEN_W, SCREEN_H);

const heroFrames = {
  down: { idle: makeSprite(SPRITES.hero_down_idle), a: makeSprite(SPRITES.hero_down_a), b: makeSprite(SPRITES.hero_down_b) },
  up:   { idle: makeSprite(SPRITES.hero_up_idle),   a: makeSprite(SPRITES.hero_up_a),   b: makeSprite(SPRITES.hero_up_b)   },
  side: { idle: makeSprite(SPRITES.hero_side_idle), a: makeSprite(SPRITES.hero_side_a), b: makeSprite(SPRITES.hero_side_b) },
};

// === Character creation ===
const choice = await showCharacterModal();
log(`[boot] character: ${choice.name} / ${choice.pathway}`);

const state = makePlayerState({ name: choice.name, pathway: choice.pathway });
initQuests(state);

// === Initial map ===
const ctx = {
  loaded: null,
  mm: null,
  regionByName: null,
  player: null,
};

ctx.loaded = await loadMap('./assets/maps/tingen.json');
ctx.regionByName = new Map();
for (const r of ctx.loaded.regions) ctx.regionByName.set(r.name, r);
ctx.mm = buildMinimapBuffer(ctx.loaded);

ctx.player = {
  x: ctx.loaded.spawn.tx * ctx.loaded.tilemap.tileSize - 8 + ctx.loaded.tilemap.tileSize / 2,
  y: ctx.loaded.spawn.ty * ctx.loaded.tilemap.tileSize - 12,
  cx: 4, cy: 11, cw: 6, ch: 4,
  speed: 60,
  facingLeft: false,
  facingDir: 'down',
  walkTimer: 0,
  walkPhase: 0,
  _facing: { dx: 0, dy: 1 },
};

const STEP_INTERVAL = 0.18;
const camera = makeCamera();
const screenWithoutHud = { ...screen, height: WORLD_H };
followPlayer(camera, ctx.player, screenWithoutHud, ctx.loaded.tilemap);

let wallTime = 0;
installPoiLegend();

function activeQuestTarget() {
  const q = getActiveQuest();
  if (!q || !q.target) return null;
  if (q.target.region) {
    const r = ctx.regionByName.get(q.target.region);
    if (!r) return null;
    return { region: r };
  }
  return null;
}

function updateFacing(ax) {
  if (ax.x === 0 && ax.y === 0) return;
  if (Math.abs(ax.x) > Math.abs(ax.y)) {
    ctx.player.facingDir = 'side';
    ctx.player.facingLeft = ax.x < 0;
  } else {
    ctx.player.facingDir = ax.y > 0 ? 'down' : 'up';
  }
  facingFromAxis(ctx.player, ax);
}

let switchingMap = false;

async function handleTransitionIfAny() {
  const t = consumeTransition();
  if (!t || switchingMap) return;
  switchingMap = true;
  try {
    await performTransition(t, ctx);
    followPlayer(camera, ctx.player, screenWithoutHud, ctx.loaded.tilemap);
  } catch (err) {
    console.error('transition failed:', err);
    showBanner('地图加载失败', err.message);
  }
  switchingMap = false;
}

function update(dt) {
  wallTime += dt;

  // Q toggle quest log; I toggle inventory.  Always handled before gameplay.
  if (consumePress('KeyQ')) toggleQuestLog();
  if (consumePress('KeyI')) toggleInventory(state);

  // Pause flags
  if (isQuestLogOpen() || isInventoryOpen() || combatActive() || switchingMap) return;

  // Z interact (suppressed while dialog open via dialog.js capture-phase)
  if (!dialogOpen() && consumePress('KeyZ')) {
    attemptInteract(ctx.loaded, state, ctx.player, ctx.player._facing);
  }

  if (dialogOpen()) return;

  const a = axis();
  const moving = a.x !== 0 || a.y !== 0;

  if (moving) {
    updateFacing(a);
    ctx.player.walkTimer += dt;
    if (ctx.player.walkTimer >= STEP_INTERVAL) {
      ctx.player.walkTimer -= STEP_INTERVAL;
      ctx.player.walkPhase ^= 1;
    }
  } else {
    ctx.player.walkTimer = 0;
    ctx.player.walkPhase = 0;
  }

  moveAndCollide(ctx.player, a.x * ctx.player.speed * dt, a.y * ctx.player.speed * dt, ctx.loaded.tilemap);
  tickStamina(state, 0, dt);
  followPlayer(camera, ctx.player, screenWithoutHud, ctx.loaded.tilemap);
  tickEvents(ctx.loaded, ctx.player, state);
  tickRegions(ctx.loaded, ctx.player, state, dt);
  tickQuests(state);

  // Handle queued map transition (events.runTransition queues; we await here)
  handleTransitionIfAny();
}

function pickFrame() {
  const a = axis();
  const moving = a.x !== 0 || a.y !== 0;
  const set = heroFrames[ctx.player.facingDir];
  if (!moving) return set.idle;
  return ctx.player.walkPhase === 0 ? set.a : set.b;
}

function render() {
  clear(screen, 0);
  drawTilemap(screen, ctx.loaded.tilemap, camera);
  const ts = ctx.loaded.tilemap.tileSize;
  for (const d of ctx.loaded.decorations) {
    drawSprite(screen, d._sprite, d.tx * ts - 4 - camera.x, d.ty * ts - 12 - camera.y);
  }
  const flip = ctx.player.facingDir === 'side' && ctx.player.facingLeft;
  drawSprite(screen, pickFrame(), ctx.player.x - camera.x, ctx.player.y - camera.y, flip);
  drawWarnings(screen, state, wallTime);
  drawMinimap(screen, ctx.mm, ctx.player, ts, wallTime, activeQuestTarget());
  drawPoiMarkers(screen, ctx.loaded, ctx.mm, wallTime);
  drawHUD(screen, state);
  present(screen);
}

render();
showBanner(`欢迎来到廷根, ${state.name}`, '按 Q 看任务、按 I 看物品袋');
startLoop(update, render);
log('[boot] ready');
