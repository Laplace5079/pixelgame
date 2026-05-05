// Keyboard input — held-key set + axis helper + edge-trigger for action keys.
const keys = new Set();
const justPressed = new Set();

const PREVENT = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyZ', 'KeyX', 'KeyQ', 'KeyI', 'KeyB',
]);

window.addEventListener('keydown', (e) => {
  if (!keys.has(e.code)) justPressed.add(e.code);
  keys.add(e.code);
  if (PREVENT.has(e.code)) e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => keys.clear());

export function keyDown(code) {
  return keys.has(code);
}

// One-shot edge-trigger: returns true on the frame the key first went down,
// then resets on subsequent calls until released and pressed again.
export function consumePress(code) {
  if (justPressed.has(code)) {
    justPressed.delete(code);
    return true;
  }
  return false;
}

// Returns a normalized 2D direction { x, y } in [-1, 1].
// Diagonals are kept at length 1 so movement speed stays uniform.
export function axis() {
  let x = 0, y = 0;
  if (keyDown('ArrowLeft') || keyDown('KeyA')) x -= 1;
  if (keyDown('ArrowRight') || keyDown('KeyD')) x += 1;
  if (keyDown('ArrowUp') || keyDown('KeyW')) y -= 1;
  if (keyDown('ArrowDown') || keyDown('KeyS')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.sqrt(2);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}
