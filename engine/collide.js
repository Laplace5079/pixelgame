import { isSolid } from './tilemap.js';

// Move (dx, dy) and resolve against solid tiles.
//
// Strategy: substep movement so no single step exceeds tile size, then for
// each step axis-separated AABB-vs-tile check (X first, then Y). Substepping
// prevents tunneling at high speeds; axis separation gives wall sliding.
//
// Entity shape:
//   x, y           position (top-left of sprite)
//   cx, cy, cw, ch collision box, relative to (x, y)
export function moveAndCollide(entity, dx, dy, map) {
  const maxStep = map.tileSize - 1;
  const dist = Math.max(Math.abs(dx), Math.abs(dy));
  const steps = Math.max(1, Math.ceil(dist / maxStep));
  const sx = dx / steps;
  const sy = dy / steps;

  let hitX = false;
  let hitY = false;

  for (let i = 0; i < steps; i++) {
    const r = singleStep(entity, sx, sy, map);
    hitX = hitX || r.hitX;
    hitY = hitY || r.hitY;
  }

  return { hitX, hitY };
}

function singleStep(entity, dx, dy, map) {
  const ts = map.tileSize;
  let hitX = false, hitY = false;

  // -------- X axis --------
  entity.x += dx;
  if (dx > 0) {
    const right = entity.x + entity.cx + entity.cw - 1;
    const tx = Math.floor(right / ts);
    const ty0 = Math.floor((entity.y + entity.cy) / ts);
    const ty1 = Math.floor((entity.y + entity.cy + entity.ch - 1) / ts);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (isSolid(map, tx, ty)) {
        entity.x = tx * ts - entity.cw - entity.cx;
        hitX = true;
        break;
      }
    }
  } else if (dx < 0) {
    const left = entity.x + entity.cx;
    const tx = Math.floor(left / ts);
    const ty0 = Math.floor((entity.y + entity.cy) / ts);
    const ty1 = Math.floor((entity.y + entity.cy + entity.ch - 1) / ts);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (isSolid(map, tx, ty)) {
        entity.x = (tx + 1) * ts - entity.cx;
        hitX = true;
        break;
      }
    }
  }

  // -------- Y axis --------
  entity.y += dy;
  if (dy > 0) {
    const bottom = entity.y + entity.cy + entity.ch - 1;
    const ty = Math.floor(bottom / ts);
    const tx0 = Math.floor((entity.x + entity.cx) / ts);
    const tx1 = Math.floor((entity.x + entity.cx + entity.cw - 1) / ts);
    for (let tx = tx0; tx <= tx1; tx++) {
      if (isSolid(map, tx, ty)) {
        entity.y = ty * ts - entity.ch - entity.cy;
        hitY = true;
        break;
      }
    }
  } else if (dy < 0) {
    const top = entity.y + entity.cy;
    const ty = Math.floor(top / ts);
    const tx0 = Math.floor((entity.x + entity.cx) / ts);
    const tx1 = Math.floor((entity.x + entity.cx + entity.cw - 1) / ts);
    for (let tx = tx0; tx <= tx1; tx++) {
      if (isSolid(map, tx, ty)) {
        entity.y = (ty + 1) * ts - entity.cy;
        hitY = true;
        break;
      }
    }
  }

  return { hitX, hitY };
}
