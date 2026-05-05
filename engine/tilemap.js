import { makeSprite, drawSprite } from './sprite.js';

// A tilemap is a grid of tile ids, with a parallel array of Sprite objects
// indexed by id. solidSet marks which ids are blocking for collision.
export function makeTilemap({ width, height, tileSize, data, tilePixels, solidIds }) {
  const tileSprites = tilePixels.map(makeSprite);
  return {
    width,
    height,
    tileSize,
    data: data instanceof Int8Array ? data : Int8Array.from(data),
    tileSprites,
    solidSet: new Set(solidIds),
  };
}

export function tileAt(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return -1;
  return map.data[ty * map.width + tx];
}

// Out-of-bounds counts as solid so entities can't escape the map.
export function isSolid(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  return map.solidSet.has(map.data[ty * map.width + tx]);
}

// Camera-aware draw: only iterates tiles visible in the current viewport.
// camera is optional ({x, y} in world pixels). Pass null for fixed (0,0).
export function drawTilemap(screen, map, camera) {
  const ts = map.tileSize;
  const cx = camera ? camera.x : 0;
  const cy = camera ? camera.y : 0;
  const tx0 = Math.max(0, Math.floor(cx / ts));
  const ty0 = Math.max(0, Math.floor(cy / ts));
  const tx1 = Math.min(map.width - 1, Math.floor((cx + screen.width - 1) / ts));
  const ty1 = Math.min(map.height - 1, Math.floor((cy + screen.height - 1) / ts));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const id = map.data[ty * map.width + tx];
      const sprite = map.tileSprites[id];
      if (!sprite) continue;
      drawSprite(screen, sprite, tx * ts - cx, ty * ts - cy);
    }
  }
}
