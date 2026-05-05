#!/usr/bin/env node
// Agent CLI — single entry point for an LLM agent to introspect the project,
// validate content references, and scaffold new content.
//
// Usage:
//   node tools/agent.js status                       — overview
//   node tools/agent.js list <kind> [map]            — kind: tiles|sprites|maps|regions|events|decorations|quests|palette
//   node tools/agent.js validate [map]               — schema + cross-ref check
//   node tools/agent.js scaffold tile <NAME>         — write assets/tiles/<lower>.js + registry hint
//   node tools/agent.js scaffold sprite <NAME> [w h] — write assets/sprites/<lower>.js + registry hint
//   node tools/agent.js scaffold quest <id> <region> — print quest object to paste into engine/quests.js
//   node tools/agent.js scaffold region <name> <x> <y> <w> <h> [enter|tick] [reward.json]
//   node tools/agent.js scaffold event <tx> <ty> [--interact|--step] [--text "..."] [--reward k:v,k:v]
//   node tools/agent.js help                         — show this
//
// Defaults: <map> = assets/maps/tingen.json

import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const DEFAULT_MAP = 'assets/maps/tingen.json';

const args = process.argv.slice(2);
const cmd = args[0] || 'help';

try {
  switch (cmd) {
    case 'status':   await cmdStatus(); break;
    case 'list':     await cmdList(args[1], args[2]); break;
    case 'validate': await cmdValidate(args[1]); break;
    case 'scaffold': await cmdScaffold(args.slice(1)); break;
    case 'help':
    case '-h':
    case '--help':
      printHelp(); break;
    default:
      console.error('unknown command:', cmd);
      printHelp();
      process.exit(2);
  }
} catch (err) {
  console.error('error:', err.message);
  if (process.env.DEBUG) console.error(err.stack);
  process.exit(1);
}

// =============================================================================
// status
// =============================================================================
async function cmdStatus() {
  const reg = await loadRegistry();
  const maps = listMaps();
  console.log('=== pixelgame status ===');
  console.log(`root          ${ROOT}`);
  console.log(`engine modules ${countDir('engine')} files`);
  console.log(`tiles          ${Object.keys(reg.TILES).length} registered`);
  console.log(`sprites        ${Object.keys(reg.SPRITES).length} registered`);
  console.log(`maps           ${maps.length}: ${maps.join(', ')}`);
  for (const m of maps) {
    const j = readMap(m);
    console.log(`  · ${m}: ${j.width}x${j.height}, ${(j.events || []).length} events, ${(j.decorations || []).length} dec, ${(j.regions || []).length} regions`);
  }
  console.log('quests          (engine/quests.js)');
  const quests = await loadQuests();
  console.log(`  · ${quests.length} defined; main: ${quests.filter(q => q.chapter && q.chapter.includes('主线')).length}, side: ${quests.filter(q => q.chapter === '支线').length}`);
}

// =============================================================================
// list <kind>
// =============================================================================
async function cmdList(kind, mapArg) {
  if (!kind) { printHelp(); return; }
  const mapPath = mapArg || DEFAULT_MAP;
  switch (kind) {
    case 'palette': {
      const p = await readPalette();
      p.forEach((c, i) => console.log(`${String(i).padStart(2)}  ${c}`));
      break;
    }
    case 'tiles': {
      const reg = await loadRegistry();
      Object.keys(reg.TILES).sort().forEach((n) => {
        const t = reg.TILES[n];
        console.log(`${n.padEnd(20)} ${t.length}x${t[0]?.length ?? '?'}`);
      });
      break;
    }
    case 'sprites': {
      const reg = await loadRegistry();
      Object.keys(reg.SPRITES).sort().forEach((n) => {
        const s = reg.SPRITES[n];
        console.log(`${n.padEnd(20)} ${s.length}x${s[0]?.length ?? '?'}`);
      });
      break;
    }
    case 'maps': listMaps().forEach((m) => console.log(m)); break;
    case 'regions': {
      const j = readMap(mapPath);
      (j.regions || []).forEach((r) => {
        const eff = [r.enter && `enter=${JSON.stringify(r.enter)}`, r.tick && `tick=${JSON.stringify(r.tick)}`].filter(Boolean).join(' ');
        console.log(`[${r.x},${r.y} ${r.w}x${r.h}] ${r.name}${eff ? ' — ' + eff : ''}`);
      });
      break;
    }
    case 'events': {
      const j = readMap(mapPath);
      (j.events || []).forEach((e, i) => {
        const tag = e.trigger || 'step';
        const sp  = e.speaker ? `「${e.speaker}」 ` : '';
        const txt = (e.text || '').slice(0, 60).replace(/\n/g, ' ');
        const rw  = e.reward ? ` reward=${JSON.stringify(e.reward)}` : '';
        const co  = e.cost   ? ` cost=${JSON.stringify(e.cost)}` : '';
        console.log(`#${i} (${e.tx},${e.ty}) ${tag}${rw}${co}  ${sp}${txt}`);
      });
      break;
    }
    case 'decorations': {
      const j = readMap(mapPath);
      (j.decorations || []).forEach((d, i) => {
        console.log(`#${i} (${d.tx},${d.ty}) ${d.sprite}`);
      });
      break;
    }
    case 'quests': {
      const quests = await loadQuests();
      for (const q of quests) {
        const reward = q.reward ? ' rwd=' + JSON.stringify(q.reward) : '';
        const unlock = !q.unlock ? '(start)' : q.unlock.quest ? `quest=${q.unlock.quest}` : `region=${q.unlock.region}`;
        console.log(`[${(q.chapter || '').padEnd(7)}] ${q.id.padEnd(20)} → ${q.target?.region || '?'}  unlock:${unlock}${reward}`);
      }
      break;
    }
    default:
      console.error('unknown kind:', kind);
      printHelp();
  }
}

// =============================================================================
// validate
// =============================================================================
async function cmdValidate(mapArg) {
  const mapPath = mapArg || DEFAULT_MAP;
  const j = readMap(mapPath);
  const reg = await loadRegistry();
  const quests = await loadQuests();
  const errs = [];
  const warn = [];

  // Map schema basics
  if (j.rows.length !== j.height) errs.push(`rows.length=${j.rows.length} != height=${j.height}`);
  for (let i = 0; i < j.rows.length; i++) {
    if (j.rows[i].length !== j.width) errs.push(`rows[${i}].length=${j.rows[i].length} != width=${j.width}`);
  }
  // Char map → registry
  const charNames = new Set(Object.values(j.tiles));
  for (const n of charNames) {
    if (!reg.TILES[n]) errs.push(`tiles map has "${n}" but registry.TILES has no such tile`);
  }
  // Solid names exist
  for (const n of (j.solid || [])) if (!charNames.has(n)) warn.push(`solid lists "${n}" not used in tiles map`);
  // Decorations sprite refs
  for (const d of (j.decorations || [])) {
    if (!reg.SPRITES[d.sprite]) errs.push(`decoration at (${d.tx},${d.ty}) sprite "${d.sprite}" not in registry.SPRITES`);
  }
  // Events
  for (let i = 0; i < (j.events || []).length; i++) {
    const e = j.events[i];
    const KNOWN_TYPES = ['dialog', 'transition', 'combat', 'shop', 'brew', 'sleep', 'pickup', 'harvest'];
    if (!KNOWN_TYPES.includes(e.type)) warn.push(`events[${i}] type "${e.type}" not implemented`);
    if (!['step', 'interact', undefined].includes(e.trigger)) warn.push(`events[${i}] trigger "${e.trigger}" unknown`);
    if (e.tx < 0 || e.tx >= j.width || e.ty < 0 || e.ty >= j.height) errs.push(`events[${i}] (${e.tx},${e.ty}) out of map`);
  }
  // Quest region refs — quests can span multiple maps, so resolve against the
  // union of all map regions in assets/maps/.
  const regionNames = new Set();
  for (const mp of listMaps()) {
    const mj = readMap(mp);
    for (const r of (mj.regions || [])) regionNames.add(r.name);
  }
  for (const q of quests) {
    if (q.target?.region && !regionNames.has(q.target.region)) {
      errs.push(`quest "${q.id}" target region "${q.target.region}" not in any map`);
    }
    if (q.unlock?.region && !regionNames.has(q.unlock.region)) {
      errs.push(`quest "${q.id}" unlock region "${q.unlock.region}" not in any map`);
    }
    if (q.unlock?.quest && !quests.find((x) => x.id === q.unlock.quest)) {
      errs.push(`quest "${q.id}" unlock quest "${q.unlock.quest}" not defined`);
    }
  }

  console.log(`map        ${mapPath}: ${j.name} ${j.width}x${j.height}`);
  console.log(`tiles      ${charNames.size} unique`);
  console.log(`events     ${(j.events || []).length}`);
  console.log(`regions    ${(j.regions || []).length}`);
  console.log(`quests     ${quests.length}`);
  if (warn.length) {
    console.log('\nwarnings:');
    warn.forEach((w) => console.log('  · ' + w));
  }
  if (errs.length) {
    console.log('\nERRORS:');
    errs.forEach((e) => console.log('  ✗ ' + e));
    process.exit(1);
  }
  console.log('\nOK — all references resolve.');
}

// =============================================================================
// scaffold
// =============================================================================
async function cmdScaffold(rest) {
  const sub = rest[0];
  switch (sub) {
    case 'tile':    return scaffoldTile(rest[1]);
    case 'sprite':  return scaffoldSprite(rest[1], rest[2], rest[3]);
    case 'quest':   return scaffoldQuest(rest[1], rest[2]);
    case 'region':  return scaffoldRegion(rest.slice(1));
    case 'event':   return scaffoldEvent(rest.slice(1));
    default:
      console.error('unknown scaffold subcommand:', sub);
      printHelp();
      process.exit(2);
  }
}

function scaffoldTile(name) {
  if (!name) throw new Error('usage: scaffold tile <NAME>');
  const upper = name.toUpperCase();
  const lower = name.toLowerCase();
  const dst = path.join(ROOT, `assets/tiles/${lower}.js`);
  if (fs.existsSync(dst)) throw new Error(`already exists: ${dst}`);
  const empty = '_,'.repeat(8).replace(/,$/, '');
  const body = Array(8).fill(`  [${empty}],`).join('\n');
  const tpl = `const _ = -1;\nexport const ${upper} = [\n${body}\n];\n`;
  fs.writeFileSync(dst, tpl);
  console.log(`wrote ${dst}`);
  console.log('\nNext: add to assets/registry.js:');
  console.log(`  import { ${upper} } from './tiles/${lower}.js';`);
  console.log(`  export const TILES = { ..., ${lower}: ${upper} };`);
}

function scaffoldSprite(name, w, h) {
  if (!name) throw new Error('usage: scaffold sprite <NAME> [width=16] [height=16]');
  const W = parseInt(w || '16', 10);
  const H = parseInt(h || '16', 10);
  const upper = name.toUpperCase();
  const lower = name.toLowerCase();
  const dst = path.join(ROOT, `assets/sprites/${lower}.js`);
  if (fs.existsSync(dst)) throw new Error(`already exists: ${dst}`);
  const row = Array(W).fill('_').join(',');
  const body = Array(H).fill(`  [${row}],`).join('\n');
  const tpl = `const _ = -1;\nexport const ${upper} = [\n${body}\n];\n`;
  fs.writeFileSync(dst, tpl);
  console.log(`wrote ${dst} (${W}x${H})`);
  console.log('\nNext: add to assets/registry.js:');
  console.log(`  import { ${upper} } from './sprites/${lower}.js';`);
  console.log(`  export const SPRITES = { ..., ${lower}: ${upper} };`);
}

function scaffoldQuest(id, region) {
  if (!id || !region) throw new Error('usage: scaffold quest <id> <region-name>');
  const tpl = `  {
    id: '${id}', chapter: '支线',
    title: '<标题>',
    desc: '<一两句任务说明，玩家在任务日志里看到的文字>',
    target: { region: '${region}' },
    unlock: null,                    // null=起始解锁；或 { quest: 'other_id' } / { region: '<已访问区域>' }
    reward: { pence: 12 },           // 可选：{ hp, mp, san, pence, hpMax, mpMax, sanMax }
  },`;
  console.log('Paste into engine/quests.js QUESTS array:');
  console.log(tpl);
}

function scaffoldRegion(args) {
  const [name, x, y, w, h, kind, rewardJson] = args;
  if (!name || x == null || y == null || w == null || h == null) {
    throw new Error('usage: scaffold region <name> <x> <y> <w> <h> [enter|tick] [reward.json]');
  }
  const kindKey = kind === 'tick' ? 'tick' : kind === 'enter' ? 'enter' : null;
  const reward = rewardJson ? JSON.parse(rewardJson) : null;
  const lines = [
    `    { name: '${name}', sub: '<EN SUBTITLE>',`,
    `      x: ${x}, y: ${y}, w: ${w}, h: ${h},`,
  ];
  if (kindKey && reward) lines.push(`      ${kindKey}: ${JSON.stringify(reward)},`);
  lines.push('    },');
  console.log('Paste into tools/gen_tingen.js buildRegions() (or your generator):');
  console.log(lines.join('\n'));
  console.log('\nThen re-run the generator and validate:');
  console.log('  node tools/gen_tingen.js && node tools/agent.js validate');
}

function scaffoldEvent(args) {
  const [tx, ty] = args;
  if (tx == null || ty == null) throw new Error('usage: scaffold event <tx> <ty> [--interact|--step] [--text "..."] [--reward k:v,k:v] [--cost k:v]');
  const flags = parseFlags(args.slice(2));
  const trigger = flags.interact ? 'interact' : 'step';
  const ev = { type: 'dialog', tx: Number(tx), ty: Number(ty), trigger };
  if (flags.text)    ev.text    = flags.text;
  if (flags.speaker) ev.speaker = flags.speaker;
  if (flags.reward)  ev.reward  = parseKv(flags.reward);
  if (flags.cost)    ev.cost    = parseKv(flags.cost);
  if (flags.once)    ev.once    = true;
  console.log('Paste into your map.json events[]:');
  console.log(JSON.stringify(ev, null, 2) + ',');
}

function parseFlags(arr) {
  const out = {};
  for (let i = 0; i < arr.length; i++) {
    const a = arr[i];
    if (!a.startsWith('--')) continue;
    const k = a.slice(2);
    const v = (i + 1 < arr.length && !arr[i + 1].startsWith('--')) ? arr[++i] : true;
    out[k] = v;
  }
  return out;
}

function parseKv(s) {
  const out = {};
  for (const p of String(s).split(',')) {
    const [k, v] = p.split(':');
    out[k.trim()] = Number(v);
  }
  return out;
}

// =============================================================================
// helpers
// =============================================================================
function listMaps() {
  return fs.readdirSync(path.join(ROOT, 'assets/maps'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => `assets/maps/${f}`);
}
function readMap(p) {
  const abs = path.isAbsolute(p) ? p : path.join(ROOT, p);
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}
function countDir(d) {
  return fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).length;
}
async function loadRegistry() {
  const url = pathToFileURL(path.join(ROOT, 'assets/registry.js'));
  return await import(url.href);
}
async function readPalette() {
  const url = pathToFileURL(path.join(ROOT, 'engine/palette.js'));
  const m = await import(url.href);
  return m.PALETTE.map((u32, i) => {
    const r = (u32 >>>  0) & 0xff, g = (u32 >>> 8) & 0xff, b = (u32 >>> 16) & 0xff;
    return `#${[r,g,b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  });
}
async function loadQuests() {
  // quests.js imports player_state.js (ok in Node) and banner.js (DOM).
  // Stub minimal globals so banner.js's module body doesn't crash on import.
  globalThis.window = globalThis.window || { addEventListener: () => {} };
  globalThis.document = globalThis.document || {
    createElement: () => ({ style: {}, appendChild: () => ({}), id: '' }),
    getElementById: () => ({ style: {}, textContent: '', innerHTML: '' }),
    body: { appendChild: () => {} },
  };
  globalThis.setTimeout = globalThis.setTimeout || (() => 0);
  globalThis.clearTimeout = globalThis.clearTimeout || (() => {});
  // Quests are now pathway-aware; init with a sample player to materialize them.
  const ps  = await import(pathToFileURL(path.join(ROOT, 'engine/player_state.js')).href);
  const qs  = await import(pathToFileURL(path.join(ROOT, 'engine/quests.js')).href);
  const sample = ps.makePlayerState({ name: '<sample>', pathway: 'seer' });
  qs.initQuests(sample);
  return qs.questsList();
}

function printHelp() {
  console.log(`pixelgame agent CLI

  status                                — overview of project state
  list <kind> [map]                     — kind: palette | tiles | sprites | maps
                                                  | regions | events | decorations | quests
  validate [map]                        — schema + cross-ref check (default map: ${DEFAULT_MAP})
  scaffold tile <NAME>                  — write empty 8x8 tile + registry hint
  scaffold sprite <NAME> [w] [h]        — write empty WxH sprite + registry hint (default 16x16)
  scaffold quest <id> <region>          — print quest object to paste
  scaffold region <name> <x> <y> <w> <h> [enter|tick] [reward.json]
  scaffold event <tx> <ty> [--interact|--step] [--text "..."] [--reward k:v,k:v] [--cost k:v] [--speaker "name"] [--once]
  help                                  — this message
`);
}
