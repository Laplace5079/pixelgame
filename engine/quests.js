// Quests — open-world quest log + completion engine.
//
// Quests are pathway-aware: when initialized with the player's chosen
// pathway, the main-line quests are templated to point at the correct
// church / brewing recipe / sequence-9 potion.
//
// Completion modes:
//   { type: 'region',  region: '<name>' }         — auto on entering a named region
//   { type: 'tag',     tag: '<flag>' }            — fires when player.tags has the flag
//   { type: 'has_item',item: '<id>' }             — when item appears in inventory
//   { type: 'sequence',sequence: <num> }          — when player.sequence <= num
//
// notifyRegionEnter / notifyTag / notifyItem / notifySequence drive evaluation.

import { applyReward } from './player_state.js';
import { showBanner } from './banner.js';
import { has } from './inventory.js';
import { getPathway } from './potions.js';

let QUESTS_LIST = [];
let bound = false;

const state = {
  active: null,
  completed: new Set(),
  unlocked: new Set(),
  visitedRegions: new Set(),
};

// Build the quest list from the chosen pathway. Called once after the user
// picks a path in character.js.
export function initQuests(playerState) {
  const path = getPathway(playerState.pathway);
  if (!path) throw new Error('initQuests: pathway not chosen');

  QUESTS_LIST = [
    // ===== MAIN STORY =====
    {
      id: 'main_visit_church', chapter: '主线 1',
      title: `寻找${path.church}`,
      desc: `去${path.churchRegion}找到${path.church}的神职人员，向他们购买【${path.seq9.title}】配方。`,
      target: { region: path.churchRegion },
      complete: { type: 'region', region: path.churchRegion },
      unlock: null,
      reward: { mp: 5 },
    },
    {
      id: 'main_buy_recipe', chapter: '主线 2',
      title: '购买入门配方',
      desc: `从${path.church}购入【${path.seq9.title}】配方（5 先令）。`,
      target: { region: path.churchRegion },
      complete: { type: 'has_item', item: path.seq9.recipe },
      unlock: { quest: 'main_visit_church' },
      reward: {},
    },
    {
      id: 'main_learn_recipe', chapter: '主线 3',
      title: '学会配方',
      desc: '打开物品袋（按 I），将配方"学习"——你要把它牢牢记在脑海里。',
      target: { region: '自家 · 戴利大街公寓' },
      complete: { type: 'tag', tag: `learned_${path.seq9.recipe}` },
      unlock: { quest: 'main_buy_recipe' },
      reward: {},
    },
    {
      id: 'main_collect_materials', chapter: '主线 4',
      title: `收集${path.seq9.title}魔药材料`,
      desc: `凑齐 4 种材料：${path.seq9.materials.map((m) => '·').join(' ')}。商店、教会、黑市、郊野怪物身上都可能找到。打开 I 包看进度。`,
      target: { region: '自家 · 戴利大街公寓' },
      complete: { type: 'all_items', items: path.seq9.materials },
      unlock: { quest: 'main_learn_recipe' },
      reward: {},
    },
    {
      id: 'main_brew', chapter: '主线 5',
      title: `酿造${path.seq9.title}魔药`,
      desc: '回到自家公寓，与酿药桌互动，选择配方酿造。',
      target: { region: '自家 · 戴利大街公寓' },
      complete: { type: 'has_item', item: path.seq9.potion },
      unlock: { quest: 'main_collect_materials' },
      reward: {},
    },
    {
      id: 'main_digest', chapter: '主线 6',
      title: `服用魔药晋升序列 9`,
      desc: '打开物品袋，选择魔药——服用。这是你成为非凡者的第一步。',
      target: { region: '自家 · 戴利大街公寓' },
      complete: { type: 'sequence', sequence: 9 },
      unlock: { quest: 'main_brew' },
      reward: { hp: 20, mp: 20, san: 20 },
    },

    // ===== SIDE QUESTS =====
    {
      id: 'side_explore_north', chapter: '支线',
      title: '熟悉廷根北区',
      desc: '到红月亮街周边走走。教堂、墓园、雕像广场——它们的位置你以后会反复用到。',
      target: { region: '北区 · 红月亮街' },
      complete: { type: 'region', region: '北区 · 红月亮街' },
      unlock: null,
      reward: { mp: 5, pence: 12 },
    },
    {
      id: 'side_visit_market', chapter: '支线',
      title: '逛逛下街黑市',
      desc: '老麦肯的店里能买到不少买不到的东西。即使现在不需要，记住地点也好。',
      target: { region: '下街' },
      complete: { type: 'region', region: '下街' },
      unlock: null,
      reward: { pence: 24 },
    },
    {
      id: 'side_first_hunt', chapter: '支线',
      title: '第一次出城',
      desc: '北门外是廷根郊野，能采到城里买不到的材料。但要小心怪物。',
      target: { region: '廷根郊野' },
      complete: { type: 'region', region: '廷根郊野' },
      unlock: null,
      reward: { hp: 10, pence: 24 },
    },
    {
      id: 'side_eat_well', chapter: '支线',
      title: '吃点东西',
      desc: '人是铁饭是钢——花点钱买点面包或咖啡，对你的身体会有好处。',
      target: { region: '北区 · 红月亮街' },
      complete: { type: 'tag', tag: 'ate_food' },
      unlock: null,
      reward: { hp: 5, san: 5 },
    },
  ];

  // First-pass: unlock anything with no prereq
  state.active = null;
  state.completed.clear();
  state.unlocked.clear();
  state.visitedRegions.clear();
  for (const q of QUESTS_LIST) if (canUnlock(q.id)) state.unlocked.add(q.id);
  pickNextActive();
  bound = true;
  return state;
}

export const QUESTS = new Proxy([], { get: (_, k) => QUESTS_LIST[k] });
export function questsList() { return QUESTS_LIST; }
export function questsState() { return state; }
export function getQuestById(id) { return QUESTS_LIST.find((q) => q.id === id) || null; }
export function getActiveQuest() { return state.active ? getQuestById(state.active) : null; }
export function setActiveQuest(id) {
  if (!state.unlocked.has(id) || state.completed.has(id)) return false;
  state.active = id;
  return true;
}

export function notifyRegionEnter(regionName, playerState) {
  if (!regionName || !bound) return;
  state.visitedRegions.add(regionName);
  evaluate(playerState);
}

export function notifyItem(_itemId, playerState)    { if (bound) evaluate(playerState); }
export function notifyTag(_tag, playerState)        { if (bound) evaluate(playerState); }
export function notifySequence(_seq, playerState)   { if (bound) evaluate(playerState); }
// Cheap per-frame re-evaluation — quests are few and checks are O(1) each.
// Call from main.js update() so item/tag/sequence transitions are picked up
// without each subsystem having to remember to notify.
export function tickQuests(playerState) { if (bound) evaluate(playerState); }

function evaluate(playerState) {
  let changed = true;
  let safety = 30;
  while (changed && safety-- > 0) {
    changed = false;
    for (const q of QUESTS_LIST) {
      if (state.completed.has(q.id)) continue;
      if (!state.unlocked.has(q.id)) continue;
      if (checkComplete(q, playerState)) {
        complete(q, playerState);
        changed = true;
      }
    }
    for (const q of QUESTS_LIST) {
      if (state.unlocked.has(q.id) || state.completed.has(q.id)) continue;
      if (canUnlock(q.id)) { state.unlocked.add(q.id); changed = true; }
    }
  }
  if (!state.active || state.completed.has(state.active)) pickNextActive();
}

function checkComplete(q, ps) {
  const c = q.complete;
  if (!c) return false;
  switch (c.type) {
    case 'region':    return state.visitedRegions.has(c.region);
    case 'has_item':  return has(ps.inventory, c.item);
    case 'all_items': return c.items.every((id) => has(ps.inventory, id));
    case 'tag':       return ps.tags.has(c.tag);
    case 'sequence':  return ps.sequence <= c.sequence;
  }
  return false;
}

function complete(q, ps) {
  state.completed.add(q.id);
  if (q.reward) applyReward(ps, q.reward);
  showBanner('任务完成', q.title);
  if (state.active === q.id) state.active = null;
}

function canUnlock(qid) {
  const q = getQuestById(qid);
  if (!q || state.completed.has(qid)) return false;
  if (!q.unlock) return true;
  if (q.unlock.quest)  return state.completed.has(q.unlock.quest);
  if (q.unlock.region) return state.visitedRegions.has(q.unlock.region);
  return true;
}

function pickNextActive() {
  for (const q of QUESTS_LIST) {
    if (state.unlocked.has(q.id) && !state.completed.has(q.id)) {
      state.active = q.id;
      return;
    }
  }
  state.active = null;
}

export function resetQuests() {
  QUESTS_LIST = [];
  bound = false;
  state.active = null;
  state.completed.clear();
  state.unlocked.clear();
  state.visitedRegions.clear();
}
