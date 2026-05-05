// Item registry — all consumables, materials, recipes, and weapons referenced
// by inventory / brewing / shops / drops live here. Each item has a stable id,
// kind (so inventory_ui can group it), display name, description, and stack
// behavior. Add new items by appending to ITEMS below; the rest of the engine
// looks them up by id.
//
// Kinds:
//   material — crafting ingredients (stack)
//   recipe   — once "学习" → adds to player_state.recipes; consumed
//   potion   — once "服用" → digestion logic in potions.js (no stack)
//   weapon   — equippable; one slot
//   misc     — sellable junk

export const ITEMS = {
  // ============== Materials (魔药材料) — 20 items ==============
  // common (shop)
  mat_moon_wax:           { kind: 'material', name: '月光蜡油',     desc: '凝结的月晕。占卜途径常用。',                stack: 99, sellPrice: 4,   buyPrice: 6 },
  mat_silver_powder:      { kind: 'material', name: '银粉',         desc: '细如尘的炼金银粉。',                          stack: 99, sellPrice: 6,   buyPrice: 9 },
  mat_storm_grass:        { kind: 'material', name: '暴风草',       desc: '海边暴风过后才会冒出的青色细叶。',           stack: 99, sellPrice: 8,   buyPrice: 12 },
  mat_salty_tide_salt:    { kind: 'material', name: '咸潮盐',       desc: '塔索克河入海口结晶的盐。',                   stack: 99, sellPrice: 2,   buyPrice: 3 },
  mat_ink_powder:         { kind: 'material', name: '墨石粉',       desc: '黑曜石研磨。学者写禁书的墨。',               stack: 99, sellPrice: 3,   buyPrice: 5 },
  mat_ancient_paper:      { kind: 'material', name: '古册纸',       desc: '霍伊大学图书馆裁下的副本纸。',               stack: 99, sellPrice: 5,   buyPrice: 8 },
  mat_moonstone:          { kind: 'material', name: '月光石',       desc: '冷而润的灰白晶。',                            stack: 99, sellPrice: 9,   buyPrice: 14 },
  mat_gold_powder:        { kind: 'material', name: '金粉',         desc: '金梧桐区珠宝铺切下来的薄屑。',               stack: 99, sellPrice: 7,   buyPrice: 11 },
  mat_thunder_copper:     { kind: 'material', name: '雷霆铜片',     desc: '蒸汽机械教会工坊的副产品。',                 stack: 99, sellPrice: 2,   buyPrice: 4 },
  mat_amber_powder:       { kind: 'material', name: '琥珀粉',       desc: '碾碎的金色琥珀。太阳教会礼器之一。',         stack: 99, sellPrice: 5,   buyPrice: 8 },
  // mid-tier (specific NPCs)
  mat_seaking_blood:      { kind: 'material', name: '海皇之血',     desc: '某种深海生物的暗紫体液。码头老渔工偶有。',   stack: 99, sellPrice: 8,   buyPrice: 14 },
  mat_steel_blood:        { kind: 'material', name: '钢血结晶',     desc: '工伤工人血与铁屑的混合结晶。',               stack: 99, sellPrice: 6,   buyPrice: 10 },
  // rare (church / black market / gravestone)
  mat_holy_oil:           { kind: 'material', name: '圣光油',       desc: '太阳教会祭坛专供的金黄油。',                  stack: 99, sellPrice: 12,  buyPrice: 24 },
  mat_seer_finger:        { kind: 'material', name: '占卜师指骨碎片', desc: '已亡占卜师骨灰中的微小骨片。',               stack: 99, sellPrice: 14,  buyPrice: 30 },
  mat_butterfly_dust:     { kind: 'material', name: '蝴蝶尘',       desc: '小丑面具上的反光鳞粉。',                      stack: 99, sellPrice: 10,  buyPrice: 18 },
  // wilderness drops
  mat_thunderbird_feather:{ kind: 'material', name: '雷鸟羽毛',     desc: '雷鸟身上掉落的羽毛，触手有麻痹感。',         stack: 99, sellPrice: 18,  buyPrice: 36 },
  mat_grey_mist_grass:    { kind: 'material', name: '灰雾草',       desc: '雾魂出没处生长的发灰青草。',                 stack: 99, sellPrice: 14,  buyPrice: 28 },
  mat_war_horn:           { kind: 'material', name: '战炎牛角',     desc: '战炎牛低头冲撞时折下的角尖。',               stack: 99, sellPrice: 22,  buyPrice: 44 },
  mat_battle_glue:        { kind: 'material', name: '战盾胶',       desc: '蛛魔分泌的强韧胶质。',                        stack: 99, sellPrice: 12,  buyPrice: 22 },
  mat_fire_narcissus:     { kind: 'material', name: '火水仙',       desc: '只在火妖游荡处开放的橙红色花。',              stack: 99, sellPrice: 16,  buyPrice: 30 },
  mat_sunflower_heart:    { kind: 'material', name: '向日葵心',     desc: '太阳一升即枯萎的小白心，从向日葵田采。',     stack: 99, sellPrice: 8,   buyPrice: 14 },

  // ============== Recipes (一次性，学会后消耗) ==============
  recipe_seer_9:        { kind: 'recipe', name: '占卜家配方',   desc: '永夜教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'seer',       sequence: 9, buyPrice: 60 /* 5s */ },
  recipe_clown_9:       { kind: 'recipe', name: '小丑配方',     desc: '永夜教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'clown',      sequence: 9, buyPrice: 60 },
  recipe_sailor_9:      { kind: 'recipe', name: '水手配方',     desc: '风暴教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'sailor',     sequence: 9, buyPrice: 60 },
  recipe_warrior_9:     { kind: 'recipe', name: '武者配方',     desc: '风暴教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'warrior',    sequence: 9, buyPrice: 72 },
  recipe_apprentice_9:  { kind: 'recipe', name: '学徒配方',     desc: '知识教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'apprentice', sequence: 9, buyPrice: 48 },
  recipe_sun_9:         { kind: 'recipe', name: '太阳信徒配方', desc: '太阳教会刻印。Sequence 9 入门魔药。', stack: 1, pathway: 'sun',        sequence: 9, buyPrice: 60 },

  // ============== Potions (酿造产物，服用即晋升) ==============
  potion_seer_9:        { kind: 'potion', name: '占卜家魔药',   desc: '冷月色的浓稠液体。', stack: 1, pathway: 'seer',       sequence: 9 },
  potion_clown_9:       { kind: 'potion', name: '小丑魔药',     desc: '七彩流转的迷之液。',  stack: 1, pathway: 'clown',      sequence: 9 },
  potion_sailor_9:      { kind: 'potion', name: '水手魔药',     desc: '深海蓝的滚烫液。',    stack: 1, pathway: 'sailor',     sequence: 9 },
  potion_warrior_9:     { kind: 'potion', name: '武者魔药',     desc: '殷红粘稠如血。',      stack: 1, pathway: 'warrior',    sequence: 9 },
  potion_apprentice_9:  { kind: 'potion', name: '学徒魔药',     desc: '金白色的细粉悬液。',  stack: 1, pathway: 'apprentice', sequence: 9 },
  potion_sun_9:         { kind: 'potion', name: '太阳信徒魔药', desc: '橘金光的暖液。',      stack: 1, pathway: 'sun',        sequence: 9 },

  // ============== Weapons ==============
  weapon_dagger:         { kind: 'weapon', name: '匕首',       desc: '钢柄黑刃，寻常防身用。',  stack: 1, atk: 5,  buyPrice: 24,  sellPrice: 8 },
  weapon_walking_stick:  { kind: 'weapon', name: '黑檀手杖',   desc: '富人区流行的硬木手杖。',  stack: 1, atk: 8,  buyPrice: 60,  sellPrice: 18 },
  weapon_revolver:       { kind: 'weapon', name: '左轮手枪',   desc: '黑荆棘标配，下街黑市可购。', stack: 1, atk: 18, buyPrice: 240, sellPrice: 80, ammo: 6 },
  weapon_blessed_blade:  { kind: 'weapon', name: '净化短剑',   desc: '太阳教会祝福的钢剑。',     stack: 1, atk: 12, buyPrice: 144, sellPrice: 40 },

  // ============== Misc ==============
  misc_newspaper:        { kind: 'misc',   name: '廷根晨报',     desc: '今日头条：圣赛琳娜大教堂将于周日加开夜祷。', stack: 99, buyPrice: 1, sellPrice: 0 },
  misc_bread:            { kind: 'consumable', name: '黑面包',   desc: '工人区粗粮。', stack: 99, buyPrice: 2, sellPrice: 1, use: { hp: 12 } },
  misc_coffee:           { kind: 'consumable', name: '咖啡',     desc: '北区咖啡馆现煮。', stack: 99, buyPrice: 3, sellPrice: 0, use: { hp: 8, mp: 6 } },
  misc_pray_charm:       { kind: 'consumable', name: '祷告符',   desc: '教堂派发。', stack: 99, buyPrice: 6, sellPrice: 1, use: { san: 15 } },
};

export function getItem(id) {
  const it = ITEMS[id];
  if (!it) throw new Error(`unknown item id: ${id}`);
  return it;
}

export function itemName(id) {
  return ITEMS[id]?.name || id;
}
