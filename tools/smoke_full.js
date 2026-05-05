// End-to-end smoke — character → recipe → materials → brew → digest.
// Stubs DOM globals so engine modules importing dialog/banner/UI don't crash.

globalThis.window = { addEventListener: () => {} };
const stubNode = () => ({ style: {}, appendChild: () => stubNode(), id: '', innerHTML: '', textContent: '', querySelectorAll: () => [], remove: () => {}, focus: () => {} });
globalThis.document = {
  createElement: () => stubNode(),
  createTextNode: () => stubNode(),
  getElementById: () => stubNode(),
  body: { appendChild: () => {} },
};
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = () => {};

const { makePlayerState } = await import('../engine/player_state.js');
const { initQuests, questsState, questsList, tickQuests } = await import('../engine/quests.js');
const { add, has, summary } = await import('../engine/inventory.js');
const { learnRecipe, brewPotion, digestPotion, getPathway } = await import('../engine/potions.js');
const { ITEMS } = await import('../engine/items.js');

function checkpoint(label, state) {
  console.log(`\n=== ${label} ===`);
  console.log(`HP=${state.hp}/${state.hpMax} MP=${state.mp}/${state.mpMax} SAN=${state.san}/${state.sanMax} pence=${state.pence} seq=${state.sequence}`);
  console.log(`recipes=${[...state.recipes].join(',')||'-'} tags=${[...state.tags].join(',')||'-'}`);
  const inv = summary(state.inventory).map((s) => `${ITEMS[s.id].name}×${s.count}`).join(', ');
  console.log(`inv: ${inv || '(空)'}`);
  console.log(`quests: active=${questsState().active}  done=${questsState().completed.size}/${questsList().length}`);
}

const state = makePlayerState({ name: 'Edmund Crane', pathway: 'seer' });
initQuests(state);
checkpoint('STEP 0  init', state);

// Step 1: visit church → quest 1 done
const path = getPathway('seer');
questsState().visitedRegions.add(path.churchRegion);
tickQuests(state);
checkpoint('STEP 1  visited church', state);

// Step 2: buy + learn recipe
add(state.inventory, path.seq9.recipe, 1);
tickQuests(state);
checkpoint('STEP 2  recipe in bag', state);
learnRecipe(state, path.seq9.recipe);
tickQuests(state);
checkpoint('STEP 3  recipe learned', state);

// Step 3: collect 4 materials (simulate buys + drops)
for (const m of path.seq9.materials) add(state.inventory, m, 1);
tickQuests(state);
checkpoint('STEP 4  4 materials', state);

// Step 4: brew (need 5 MP — start has 50, fine)
questsState().visitedRegions.add('自家 · 戴利大街公寓');
const br = brewPotion(state, path.seq9.recipe);
console.log('\nbrew result:', br);
tickQuests(state);
checkpoint('STEP 5  brewed', state);

// Step 5: digest
const dg = digestPotion(state, path.seq9.potion);
console.log('\ndigest result:', dg);
tickQuests(state);
checkpoint('STEP 6  digested', state);

const qs = questsState();
console.log(`\nfinal: completed ${qs.completed.size}/${questsList().length}, sequence=${state.sequence}`);
if (state.sequence !== 9) { console.error('FAIL: sequence not 9'); process.exit(1); }
if (qs.completed.size < 6) { console.error('FAIL: main story not complete'); process.exit(1); }
console.log('\nOK — pathway-9 loop works end-to-end.');
