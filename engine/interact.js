// Interaction — when the player presses Z, fire an interact-trigger event
// at the tile in front of them (or under them as a fallback). If nothing
// matches, show a generic "examine" line for the tile or NPC there.

import { tryInteract } from './events.js';
import { showDialog } from './dialog.js';

// Generic examine fallbacks per tile name. Keyed off registry tile names.
const EXAMINE = {
  grass:        '一片普通的青草。',
  cobblestone:  '蒸汽时代铺设的鹅卵石路面，被无数车轮磨得发亮。',
  stone:        '厚重的石墙——廷根的城墙之一段。',
  brick:        '维多利亚式的红砖墙，缝隙里残留着煤烟。',
  wood_plank:   '油漆斑驳的木地板。',
  roof_red:     '红陶屋瓦——廷根北区常见的样式。',
  roof_slate:   '深灰板岩屋瓦，多见于教堂与公共建筑。',
  iron_fence:   '锻铁栅栏。栏杆顶端有花纹。',
  cathedral_wall: '冷硬的石灰岩石块。手贴上去——像在贴月光。',
  cathedral_window: '彩色玻璃。即使在阴天里，也透出柔和的光。',
  cathedral_door:  '高大的拱形木门。门把手是黑铁打的。',
  spire_top:     '尖塔顶端，只有教堂钟司能上去。',
  gravestone:    '一块石十字架。下面是某位虔诚的黑夜信徒。',
  bush:          '修剪整齐的灌木。鸟在里面筑巢。',
  tree_nw:       '一棵老橡树，伸展的枝干遮去阳光。',
  tree_ne:       '一棵老橡树。',
  tree_sw:       '橡树的躯干上爬满青苔。',
  tree_se:       '一棵老橡树。',
  lamppost_top:  '黄铜煤气灯。傍晚自动点亮。',
  lamppost_bot:  '煤气灯的铸铁立柱。',
  fountain:      '雕花喷泉。水声让人安静下来。',
  statue:        '黑夜女神的大理石雕像，目光低垂。',
  clock_face:    '钟楼的指针正指向半点。',
  bridge:        '石桥。塔索克河在脚下静静流过。',
  iron_bridge:   '工业铁桥——粗大的铆钉透着工艺时代的傲气。',
  river:         '塔索克河的河水。顺流而下，是贝克兰德的方向。',
  water:         '一汪静水。',
  dock:          '码头的木板。脚下传来海水拍打桩子的声音。',
  garden:        '修剪整齐的私家草坪。',
  rail_h:        '铁路。耳朵贴上去，能听到远方的轰鸣。',
  rail_v:        '铁路。',
  train_engine:  '一辆蒸汽机车。烟囱仍在冒着余烬的烟。',
  train_car:     '客运车厢。窗里坐着衣装齐整的旅客。',
  boat:          '一条小渔船。船底糊着海藻。',
  flowerbed:     '红粉相间的花坛。园丁刚刚浇过水。',
  postbox:       '英式立柱邮筒。投递口写着"由廷根中央邮局每日两收"。',
  awning:        '红白条纹店招棚——这家店主肯花钱在体面上。',
  sand:          '海港边的细沙。鞋里灌进去就出不来。',
  signpost:      '木制街牌。',
  chimney_top:   '工厂的烟囱不知疲倦地吐着黑烟。',
  chimney_bot:   '砖砌的烟囱。',
  lighthouse_top:'灯塔顶端的灯火。',
  lighthouse_bot:'灯塔身上斜涂着白红条纹。',
};

// Try interact at the tile the player faces. `dir` is { dx, dy } in tile units.
export function attemptInteract(loaded, state, player, dir) {
  const ts = loaded.tilemap.tileSize;
  // Player center tile
  const cx = player.x + player.cx + player.cw / 2;
  const cy = player.y + player.cy + player.ch / 2;
  const myTx = Math.floor(cx / ts);
  const myTy = Math.floor(cy / ts);

  // Try the tile in front (and one further) first, then under feet.
  const candidates = [
    [myTx + dir.dx,     myTy + dir.dy],
    [myTx + dir.dx * 2, myTy + dir.dy * 2],
    [myTx,              myTy],
  ];

  for (const [tx, ty] of candidates) {
    if (tryInteract(loaded, state, tx, ty)) return;
  }

  // Fallback: examine the front tile.
  const [fx, fy] = candidates[0];
  if (fx < 0 || fy < 0 || fx >= loaded.tilemap.width || fy >= loaded.tilemap.height) {
    showDialog('那是廷根的城墙之外。');
    return;
  }
  const id = loaded.tilemap.data[fy * loaded.tilemap.width + fx];
  const name = loaded.nameOrder[id];
  showDialog(EXAMINE[name] || `（${name}）`);
}

// Compute current facing direction as a tile-unit vector.
export function facingFromAxis(player, ax) {
  // Update on input.
  if (ax.x === 0 && ax.y === 0) {
    return player._facing || { dx: 0, dy: 1 };
  }
  // Pick the dominant axis (avoid diagonal interact ambiguity).
  let dx = 0, dy = 0;
  if (Math.abs(ax.x) > Math.abs(ax.y)) {
    dx = ax.x > 0 ? 1 : -1;
  } else {
    dy = ax.y > 0 ? 1 : -1;
  }
  player._facing = { dx, dy };
  return player._facing;
}
