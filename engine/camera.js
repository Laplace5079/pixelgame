// Scrolling camera. The world can be larger than the screen; the camera
// holds a (x, y) offset in world pixels. Renderers subtract camera from
// world coordinates to get screen coordinates.
//
// Coordinates always integer-rounded so pixel art stays crisp.

export function makeCamera() {
  return { x: 0, y: 0 };
}

// Clamp camera so it never reveals area outside the map. If the map is
// smaller than the screen on an axis, camera stays at 0 on that axis.
function clampCamera(camera, screen, mapPxW, mapPxH) {
  const maxX = Math.max(0, mapPxW - screen.width);
  const maxY = Math.max(0, mapPxH - screen.height);
  if (camera.x < 0) camera.x = 0;
  if (camera.y < 0) camera.y = 0;
  if (camera.x > maxX) camera.x = maxX;
  if (camera.y > maxY) camera.y = maxY;
}

export function followPlayer(camera, player, screen, map) {
  const cx = player.x + (player.cx + player.cw / 2);
  const cy = player.y + (player.cy + player.ch / 2);
  camera.x = Math.round(cx - screen.width / 2);
  camera.y = Math.round(cy - screen.height / 2);
  clampCamera(camera, screen, map.width * map.tileSize, map.height * map.tileSize);
}

export function panCamera(camera, dx, dy, screen, map) {
  camera.x += dx;
  camera.y += dy;
  clampCamera(camera, screen, map.width * map.tileSize, map.height * map.tileSize);
}

// Center camera on a tile (used by editor "go to player" / "center on point").
export function centerOnTile(camera, tx, ty, screen, map) {
  const ts = map.tileSize;
  camera.x = Math.round(tx * ts + ts / 2 - screen.width / 2);
  camera.y = Math.round(ty * ts + ts / 2 - screen.height / 2);
  clampCamera(camera, screen, map.width * map.tileSize, map.height * map.tileSize);
}
