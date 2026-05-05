// Pathways + Beyonder potion engine.
//
// Five pathways each map to one of three orthodox churches. A pathway has a
// known recipe (sold by its church), a list of materials, and a Sequence-9
// stat bonus applied on digestion.
//
// Brewing: at the home brewing pot. Requires the recipe to be LEARNED (in
// player.recipes), all materials in inventory, and 5 MP. Consumes the
// materials and produces 1 potion.
//
// Digestion: drink a potion that matches your chosen pathway and exactly
// one sequence below your current. Per-canon, drinking a potion you cannot
// digest is *catastrophic* — we model it as -50 SAN and -30 HP.

import { add, remove, has } from './inventory.js';
import { applyReward } from './player_state.js';
import { getItem } from './items.js';
import { showDialog } from './dialog.js';
import { showBanner } from './banner.js';

export const PATHWAYS = {
  seer: {
    id: 'seer',
    name: '占卜家途径',
    deity: '永夜女神',
    church: '永夜教会',
    churchRegion: '北区 · 红月亮街',
    color: '#bda7ff',                                 // hint colour for UI
    desc: '感知、占卜、命运。永夜教会传承的女神途径。',
    seq9: {
      recipe: 'recipe_seer_9',
      potion: 'potion_seer_9',
      materials: ['mat_moon_wax', 'mat_grey_mist_grass', 'mat_seer_finger', 'mat_silver_powder'],
      bonus: { mpMax: 20, sanMax: 10 },
      title: '占卜家',
    },
  },
  clown: {
    id: 'clown',
    name: '小丑途径',
    deity: '永夜女神',
    church: '永夜教会',
    churchRegion: '北区 · 红月亮街',
    color: '#ff7be0',
    desc: '盗窃、戏法、欺骗。永夜下的另一条路。',
    seq9: {
      recipe: 'recipe_clown_9',
      potion: 'potion_clown_9',
      materials: ['mat_butterfly_dust', 'mat_silver_powder', 'mat_moon_wax', 'mat_amber_powder'],
      bonus: { hpMax: 15, mpMax: 15 },
      title: '小丑',
    },
  },
  sailor: {
    id: 'sailor',
    name: '水手途径',
    deity: '风暴之主',
    church: '风暴教会',
    churchRegion: '西区 · 政务中心',                    // 风暴教会在西区
    color: '#5dc9ff',
    desc: '驾驭潮汐与雷霆。风暴教会授予。',
    seq9: {
      recipe: 'recipe_sailor_9',
      potion: 'potion_sailor_9',
      materials: ['mat_thunderbird_feather', 'mat_seaking_blood', 'mat_storm_grass', 'mat_salty_tide_salt'],
      bonus: { hpMax: 30, mpMax: 10 },
      title: '水手',
    },
  },
  warrior: {
    id: 'warrior',
    name: '武者途径',
    deity: '风暴之主',
    church: '风暴教会',
    churchRegion: '西区 · 政务中心',
    color: '#ff5d4d',
    desc: '钢与雷。风暴教会的攻战途径。',
    seq9: {
      recipe: 'recipe_warrior_9',
      potion: 'potion_warrior_9',
      materials: ['mat_war_horn', 'mat_steel_blood', 'mat_thunder_copper', 'mat_battle_glue'],
      bonus: { hpMax: 50 },
      title: '武者',
    },
  },
  apprentice: {
    id: 'apprentice',
    name: '学徒途径',
    deity: '知识与智慧之神',
    church: '知识教会',
    churchRegion: '大学区',                             // 知识教会与霍伊大学相邻
    color: '#7fff9e',
    desc: '研究、推演、模仿。知识教会的标志途径。',
    seq9: {
      recipe: 'recipe_apprentice_9',
      potion: 'potion_apprentice_9',
      materials: ['mat_ancient_paper', 'mat_ink_powder', 'mat_moonstone', 'mat_gold_powder'],
      bonus: { mpMax: 25, sanMax: 15 },
      title: '学徒',
    },
  },
  sun: {
    id: 'sun',
    name: '太阳信徒途径',
    deity: '永恒燃烧的太阳',
    church: '太阳教会',
    churchRegion: '金梧桐区',                          // 太阳教会在富人区
    color: '#ffc24a',
    desc: '光与净化。太阳教会的入门途径。',
    seq9: {
      recipe: 'recipe_sun_9',
      potion: 'potion_sun_9',
      materials: ['mat_holy_oil', 'mat_sunflower_heart', 'mat_fire_narcissus', 'mat_amber_powder'],
      bonus: { hpMax: 20, sanMax: 25 },
      title: '太阳信徒',
    },
  },
};

export function getPathway(id) { return PATHWAYS[id]; }
export function pathwayList() { return Object.values(PATHWAYS); }

// "Learn" a recipe in inventory: removes the slot, adds the id to player.recipes.
export function learnRecipe(state, recipeItemId) {
  if (!has(state.inventory, recipeItemId)) return { ok: false, reason: 'no_recipe' };
  remove(state.inventory, recipeItemId, 1);
  state.recipes.add(recipeItemId);
  state.tags.add(`learned_${recipeItemId}`);
  showBanner('学会配方', getItem(recipeItemId).name);
  return { ok: true };
}

// Try to brew a potion at the home brewing pot. The user picks the recipe
// they want — UI calls this directly with the recipe id (already learned).
export function brewPotion(state, recipeItemId) {
  if (!state.recipes.has(recipeItemId)) return { ok: false, reason: 'not_learned' };
  const recipe = getItem(recipeItemId);
  const path = PATHWAYS[recipe.pathway];
  if (!path || recipe.sequence !== 9) return { ok: false, reason: 'no_pathway' };
  const seq = path.seq9;
  // Material check
  const missing = seq.materials.filter((m) => !has(state.inventory, m));
  if (missing.length) return { ok: false, reason: 'missing_materials', missing };
  if (state.mp < 5) return { ok: false, reason: 'no_mp' };
  // Consume + produce
  for (const m of seq.materials) remove(state.inventory, m, 1);
  applyReward(state, { mp: -5 });
  if (!add(state.inventory, seq.potion, 1)) {
    // Rollback materials? rare. Just refund as a single emergency.
    return { ok: false, reason: 'inventory_full' };
  }
  showBanner('酿造完成', getItem(seq.potion).name);
  return { ok: true, produced: seq.potion };
}

// Drink a potion. Returns { ok, reason } or { ok:true, sequence }.
export function digestPotion(state, potionItemId) {
  if (!has(state.inventory, potionItemId)) return { ok: false, reason: 'no_potion' };
  const potion = getItem(potionItemId);
  if (potion.kind !== 'potion') return { ok: false, reason: 'not_potion' };

  const targetSeq = potion.sequence;
  const path = PATHWAYS[potion.pathway];

  // Wrong pathway → catastrophic
  if (state.pathway !== path.id) {
    remove(state.inventory, potionItemId, 1);
    applyReward(state, { hp: -30, san: -50 });
    showDialog(`你饮下了不属于你的魔药——「${path.name}」的力量与你撕扯。\n（HP -30，SAN -50）`);
    return { ok: false, reason: 'wrong_pathway' };
  }

  // Already at this sequence or higher (lower number) → can't drink same again
  if (state.sequence <= targetSeq) {
    showDialog('你已经吸收了这一序列的魔药，再次饮下会失序。');
    return { ok: false, reason: 'already_at_or_above' };
  }

  // Must be exactly one sequence below
  if (state.sequence !== targetSeq + 1) {
    showDialog(`这魔药对应序列 ${targetSeq}，但你目前在序列 ${state.sequence}。\n跨级服用会失序。`);
    return { ok: false, reason: 'wrong_sequence' };
  }

  // OK — apply
  remove(state.inventory, potionItemId, 1);
  state.sequence = targetSeq;
  applyReward(state, path.seq9.bonus);
  state.digestion = 0;
  state.tags.add(`pathway_${path.id}_${targetSeq}`);
  showDialog(
    `${state.name} 饮下了「${getItem(potionItemId).name}」。\n` +
    `灵魂深处亮起了第一缕属于「${path.seq9.title}」的微光。\n` +
    `——你正式踏入了非凡者的世界。`
  );
  showBanner(`晋升 · 序列 ${targetSeq}`, path.seq9.title);
  return { ok: true, sequence: targetSeq };
}
