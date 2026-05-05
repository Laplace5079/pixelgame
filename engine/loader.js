import { makeTilemap } from './tilemap.js';
import { makeSprite } from './sprite.js';
import { TILES, SPRITES } from '../assets/registry.js';

// Load a map JSON file by URL, validate it, and return a tilemap-ready object.
//
// Throws on malformed input — the thrown Error includes the field that failed
// so an agent (or human) can see what to fix. See SCHEMA.md for the format.
export async function loadMap(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`loadMap: ${url} -> HTTP ${res.status}`);
  const json = await res.json();
  return parseMap(json, url);
}

export function parseMap(json, source = '<inline>') {
  validate(json, source);

  const W = json.width;
  const H = json.height;
  const charToName = json.tiles;
  const data = new Int8Array(W * H);
  const usedNames = new Set();

  for (let y = 0; y < H; y++) {
    const row = json.rows[y];
    for (let x = 0; x < W; x++) {
      const ch = row[x];
      const name = charToName[ch];
      if (name === undefined) {
        throw new Error(`${source}: row ${y} col ${x} char '${ch}' not in tiles map`);
      }
      if (!TILES[name]) {
        throw new Error(`${source}: tile name "${name}" (char '${ch}') not in registry`);
      }
      usedNames.add(name);
      data[y * W + x] = nameToId(name, charToName);
    }
  }

  // Map name -> id by stable order: tiles object key order.
  const nameOrder = Object.values(charToName);
  const tilePixels = nameOrder.map((n) => TILES[n]);
  const solidIds = (json.solid || []).map((n) => nameOrder.indexOf(n)).filter((i) => i >= 0);

  const tilemap = makeTilemap({
    width: W,
    height: H,
    tileSize: json.tileSize ?? 8,
    data,
    tilePixels,
    solidIds,
  });

  // Pre-build Sprite objects for any decorations referenced.
  const decorations = (json.decorations || []).map((d, i) => {
    const data = SPRITES[d.sprite];
    if (!data) {
      throw new Error(`${source}: decorations[${i}].sprite "${d.sprite}" not in registry SPRITES`);
    }
    return { ...d, _sprite: makeSprite(data) };
  });

  return {
    name: json.name,
    tilemap,
    spawn: json.spawn ?? { tx: 1, ty: 1 },
    events: Array.isArray(json.events) ? json.events.map((e) => ({ ...e })) : [],
    decorations,
    regions: Array.isArray(json.regions) ? json.regions.map((r) => ({ ...r })) : [],
    // Keep the source JSON around so the editor can mutate + re-save it.
    source: json,
    nameOrder,
  };
}

function nameToId(name, charToName) {
  const order = Object.values(charToName);
  return order.indexOf(name);
}

function validate(json, source) {
  const need = (field, type) => {
    if (json[field] === undefined) throw new Error(`${source}: missing field "${field}"`);
    if (type && typeof json[field] !== type) {
      throw new Error(`${source}: field "${field}" must be ${type}, got ${typeof json[field]}`);
    }
  };
  need('name', 'string');
  need('width', 'number');
  need('height', 'number');
  need('tiles', 'object');
  need('rows', 'object');
  if (!Array.isArray(json.rows)) throw new Error(`${source}: "rows" must be array`);
  if (json.rows.length !== json.height) {
    throw new Error(`${source}: rows.length=${json.rows.length} != height=${json.height}`);
  }
  for (let y = 0; y < json.rows.length; y++) {
    if (typeof json.rows[y] !== 'string') {
      throw new Error(`${source}: rows[${y}] must be string`);
    }
    if (json.rows[y].length !== json.width) {
      throw new Error(`${source}: rows[${y}].length=${json.rows[y].length} != width=${json.width}`);
    }
  }
}

// Serialize a map back to JSON string for saving. Mirrors the input format,
// but reflects any edits made via the editor (rows, events, spawn).
export function serializeMap(loaded) {
  const W = loaded.tilemap.width;
  const H = loaded.tilemap.height;
  const charToName = loaded.source.tiles;
  const nameToChar = {};
  for (const [ch, name] of Object.entries(charToName)) nameToChar[name] = ch;
  const order = loaded.nameOrder;

  const rows = [];
  for (let y = 0; y < H; y++) {
    let s = '';
    for (let x = 0; x < W; x++) {
      const id = loaded.tilemap.data[y * W + x];
      s += nameToChar[order[id]] ?? '?';
    }
    rows.push(s);
  }

  // Strip the runtime-only _sprite field before serializing decorations.
  const decorations = (loaded.decorations || []).map(({ _sprite, ...rest }) => rest);

  const out = {
    name: loaded.source.name,
    tileSize: loaded.tilemap.tileSize,
    width: W,
    height: H,
    tiles: charToName,
    solid: loaded.source.solid ?? [],
    rows,
    spawn: loaded.spawn,
    decorations,
    events: loaded.events,
  };
  return JSON.stringify(out, null, 2);
}
