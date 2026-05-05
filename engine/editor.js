import { TILES, TILE_PALETTE } from '../assets/registry.js';
import { serializeMap } from './loader.js';
import { rectFill } from './canvas.js';

// In-browser map / event editor.
//   E         toggle play <-> edit
//   1..9      select tile from palette
//   click     paint tile at cursor
//   shift+click  attach a dialog event (prompt for text)
//   ctrl+click   set spawn at cursor tile
//   right-click  remove event(s) at cursor tile
//   S         save current map to server (POST /api/save/maps/<name>.json)
//   X         clear all events
//
// Editor never mutates the registry — only the loaded map's data, events,
// and spawn. To add new tile types, edit assets/registry.js.

let state = null;

export function initEditor({ loaded, screen, scale, camera, onModeChange }) {
  state = {
    loaded,
    screen,
    scale,
    camera,
    onModeChange,
    enabled: false,
    cursorTx: -1,
    cursorTy: -1,
    selected: 0, // index into TILE_PALETTE
  };

  const bar = makeBar();
  document.body.appendChild(bar.el);
  state.bar = bar;

  screen.canvas.addEventListener('mousemove', onMouseMove);
  screen.canvas.addEventListener('mousedown', onMouseDown);
  screen.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', onKeyDown);
  refreshBar();
}

export function isEditing() {
  return state && state.enabled;
}

export function drawEditorOverlay(screen) {
  if (!state || !state.enabled) return;

  const ts = state.loaded.tilemap.tileSize;
  const cx = state.camera ? state.camera.x : 0;
  const cy = state.camera ? state.camera.y : 0;

  // Mark event tiles with yellow border (so the user can see them while panning).
  for (const ev of state.loaded.events) {
    const ex = ev.tx * ts - cx;
    const ey = ev.ty * ts - cy;
    rectFill(screen, ex,        ey,        ts, 1, 10);
    rectFill(screen, ex,        ey + ts-1, ts, 1, 10);
    rectFill(screen, ex,        ey,        1,  ts, 10);
    rectFill(screen, ex + ts-1, ey,        1,  ts, 10);
  }

  // Mark spawn with green dot.
  const sp = state.loaded.spawn;
  rectFill(screen, sp.tx * ts + 3 - cx, sp.ty * ts + 3 - cy, 2, 2, 11);

  // Pulsing magenta cursor outline at the current tile under the mouse.
  if (state.cursorTx >= 0) {
    const x = state.cursorTx * ts - cx;
    const y = state.cursorTy * ts - cy;
    const col = (Math.floor(performance.now() / 100) & 1) ? 14 : 8;
    rectFill(screen, x,        y,        ts, 1, col);
    rectFill(screen, x,        y + ts-1, ts, 1, col);
    rectFill(screen, x,        y,        1,  ts, col);
    rectFill(screen, x + ts-1, y,        1,  ts, col);
  }
}

function onMouseMove(e) {
  if (!state.enabled) return;
  const rect = state.screen.canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width)  * state.screen.width;
  const py = ((e.clientY - rect.top)  / rect.height) * state.screen.height;
  // Translate screen px to world px via the camera offset.
  const cx = state.camera ? state.camera.x : 0;
  const cy = state.camera ? state.camera.y : 0;
  const ts = state.loaded.tilemap.tileSize;
  state.cursorTx = Math.floor((px + cx) / ts);
  state.cursorTy = Math.floor((py + cy) / ts);
}

function onMouseDown(e) {
  if (!state.enabled) return;
  e.preventDefault();
  if (state.cursorTx < 0) return;

  if (e.button === 2) {
    removeEventsAt(state.cursorTx, state.cursorTy);
    return;
  }

  if (e.shiftKey) {
    const text = window.prompt('Dialog text for this tile:', '');
    if (text != null && text.length > 0) {
      state.loaded.events.push({
        type: 'dialog',
        tx: state.cursorTx, ty: state.cursorTy,
        trigger: 'step',
        text,
        once: false,
      });
    }
    return;
  }

  if (e.ctrlKey) {
    state.loaded.spawn = { tx: state.cursorTx, ty: state.cursorTy };
    return;
  }

  paintAt(state.cursorTx, state.cursorTy);
}

function paintAt(tx, ty) {
  const map = state.loaded.tilemap;
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return;
  const tileName = TILE_PALETTE[state.selected].name;
  const id = state.loaded.nameOrder.indexOf(tileName);
  if (id < 0) return;
  map.data[ty * map.width + tx] = id;
}

function removeEventsAt(tx, ty) {
  state.loaded.events = state.loaded.events.filter(
    (ev) => !(ev.tx === tx && ev.ty === ty)
  );
}

function onKeyDown(e) {
  if (e.code === 'KeyE' && !e.repeat) {
    toggle();
    e.preventDefault();
    return;
  }
  if (!state.enabled) return;

  if (e.code === 'KeyS' && !e.repeat) {
    save();
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyX' && !e.repeat) {
    if (window.confirm('Clear all events on this map?')) {
      state.loaded.events = [];
    }
    e.preventDefault();
    return;
  }

  // Number keys 1..9 -> first 9 tiles, 0 -> slot 10. Anything past that
  // is selectable by clicking the palette UI.
  const n = e.code.match(/^Digit([0-9])$/);
  if (n) {
    const d = Number(n[1]);
    const idx = d === 0 ? 9 : d - 1;
    if (idx < TILE_PALETTE.length) {
      state.selected = idx;
      refreshBar();
    }
    e.preventDefault();
  }
}

function toggle() {
  state.enabled = !state.enabled;
  state.bar.el.style.display = state.enabled ? 'block' : 'none';
  if (state.onModeChange) state.onModeChange(state.enabled);
}

async function save() {
  try {
    const body = serializeMap(state.loaded);
    const url = `/api/save/maps/${state.loaded.name}.json`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    flash(`saved ${url}`);
  } catch (err) {
    flash(`save failed: ${err.message}`, true);
  }
}

function makeBar() {
  const el = document.createElement('div');
  el.id = 'editor-bar';
  el.style.cssText = [
    'position:fixed',
    'top:8px', 'right:8px',
    'padding:8px 10px',
    'background:rgba(0,0,0,0.82)',
    'color:#ddd',
    'border:1px solid #555',
    'font:12px/1.4 ui-monospace, Consolas, monospace',
    'display:none',
    'z-index:150',
    'min-width:340px', 'max-width:380px',
  ].join(';');

  const title = document.createElement('div');
  title.textContent = 'EDIT MODE';
  title.style.cssText = 'color:#0f0; margin-bottom:6px;';
  el.appendChild(title);

  const tilesDiv = document.createElement('div');
  tilesDiv.id = 'editor-tiles';
  el.appendChild(tilesDiv);

  const help = document.createElement('div');
  help.style.cssText = 'margin-top:8px; opacity:0.6; font-size:11px;';
  help.innerHTML = [
    'click: paint',
    'shift+click: dialog event',
    'ctrl+click: set spawn',
    'right-click: remove events',
    '[1..9] select tile',
    '[S] save  [X] clear events  [E] play',
  ].join('<br>');
  el.appendChild(help);

  const flashEl = document.createElement('div');
  flashEl.id = 'editor-flash';
  flashEl.style.cssText = 'margin-top:6px; font-size:11px; min-height:14px;';
  el.appendChild(flashEl);

  return { el };
}

function refreshBar() {
  if (!state || !state.bar) return;
  const el = document.getElementById('editor-tiles');
  const items = TILE_PALETTE.map((t, i) => {
    const isSel = i === state.selected;
    const key = i < 9 ? `[${i + 1}]` : i === 9 ? '[0]' : '   ';
    const color = isSel ? '#0f0' : '#bbb';
    const arrow = isSel ? '►' : ' ';
    return `<span class="t-item" data-idx="${i}" style="display:inline-block;width:50%;cursor:pointer;color:${color};">${arrow} ${key} ${t.name}</span>`;
  }).join('');
  el.innerHTML = items;
  el.querySelectorAll('.t-item').forEach((node) => {
    node.onclick = (ev) => {
      ev.stopPropagation();
      state.selected = Number(node.dataset.idx);
      refreshBar();
    };
  });
}

function flash(msg, isError = false) {
  const el = document.getElementById('editor-flash');
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? '#f55' : '#0f0';
  setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 3000);
}
