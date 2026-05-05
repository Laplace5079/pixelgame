// Quick offline validation: load the registry + the tingen map JSON
// through the same parseMap that the browser uses, and report.
import { readFile } from 'node:fs/promises';
import { parseMap } from '../engine/loader.js';

const json = JSON.parse(await readFile('./assets/maps/tingen.json', 'utf8'));
const loaded = parseMap(json, './assets/maps/tingen.json');
console.log(`OK ${loaded.name} ${loaded.tilemap.width}x${loaded.tilemap.height}`);
console.log(`  decorations=${loaded.decorations.length} events=${loaded.events.length}`);
console.log(`  tile names used: ${loaded.nameOrder.join(', ')}`);
