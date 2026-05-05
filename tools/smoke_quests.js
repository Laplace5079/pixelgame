// Headless smoke test — exercises the quest engine without a browser.
// Stubs out the banner.js DOM dependency by faking `window`/`document`.

// Minimal browser shims so banner.js & quest_log.js can import safely.
globalThis.window = { addEventListener: () => {} };
globalThis.document = {
  createElement: () => ({ style: {}, appendChild: () => ({}), id: '' }),
  getElementById: () => ({ style: {}, textContent: '', innerHTML: '' }),
  body: { appendChild: () => {} },
};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};

const { makePlayerState } = await import('../engine/player_state.js');
const { initQuests, notifyRegionEnter, questsState, getActiveQuest, QUESTS } =
  await import('../engine/quests.js');

const state = makePlayerState();
initQuests(state);

const qs = questsState();
console.log('=== Initial ===');
console.log('Active:', getActiveQuest()?.id);
console.log('Unlocked:', [...qs.unlocked].join(', '));
console.log(`HP=${state.hp} MP=${state.mp} SAN=${state.san} pence=${state.pence}`);

console.log('\n=== After visiting 北区 (spawn) ===');
notifyRegionEnter('北区 · 红月亮街', state);
console.log('Active:', getActiveQuest()?.id);
console.log('Completed:', [...qs.completed].join(', ') || '(none)');

console.log('\n=== After walking to 下街 (chain trigger) ===');
notifyRegionEnter('下街', state);
console.log('Active:', getActiveQuest()?.id);
console.log('Completed:', [...qs.completed].join(', '));
console.log('Unlocked:', [...qs.unlocked].join(', '));
console.log(`HP=${state.hp} MP=${state.mp} SAN=${state.san} pence=${state.pence}`);

console.log('\n=== After visiting 东区 (mist patrol) ===');
notifyRegionEnter('东区 · 平民住宅', state);
console.log('Completed mist_patrol?', qs.completed.has('mist_patrol'));
console.log(`HP=${state.hp} MP=${state.mp} SAN=${state.san} pence=${state.pence}`);

console.log('\n=== After visiting 大学区 (go home) ===');
notifyRegionEnter('大学区', state);
console.log('Completed go_home_rest?', qs.completed.has('go_home_rest'));
console.log(`HP=${state.hp} MP=${state.mp} SAN=${state.san} pence=${state.pence}`);

console.log('\n=== After all side regions ===');
['金梧桐区', '西区 · 政务中心', '塔索克河', '码头区'].forEach((r) => notifyRegionEnter(r, state));
console.log('Completed:', qs.completed.size, '/', QUESTS.length);
console.log(`Final HP=${state.hp} MP=${state.mp} SAN=${state.san} pence=${state.pence}`);

if (qs.completed.size !== QUESTS.length) {
  console.error('FAIL: not all quests completed');
  process.exit(1);
}
console.log('\nOK — all quests fired in expected chain.');
