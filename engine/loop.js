// requestAnimationFrame-driven game loop.
// dt is clamped to 50ms so a paused tab doesn't tunnel through walls
// when the user comes back. Render is called every frame after update.
export function startLoop(update, render) {
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
