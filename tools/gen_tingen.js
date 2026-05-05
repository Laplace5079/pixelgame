// Procedurally generate Tingen City — the Vol. 1 setting of Lord of the
// Mysteries (《诡秘之主》). 160 x 140 tiles = 1280 x 1120 px. Run from
// repo root: node tools/gen_tingen.js
//
// 7 canonical districts laid out top-to-bottom:
//   1. North District (北区)    — red moon street + cathedrals + Klein's
//                                  flat / Welch's house / Blackthorn
//   2. Golden Phoenix (金梧桐区) — upper-class park, mansions, art museum
//   3. West / Civic               — police HQ, bank, theatre, city hall,
//                                   museum, post office, theatre
//      East District (东区)      — clinics, public school, tenements
//      University Quarter (大学区)— Tingen + Hoy universities + library
//                                   alongside the Hoy River
//   4. Backstreets (下街)        — left/right/upper/lower crossroads,
//                                   Moretti family old address, "middle
//                                   street", pubs, pawn shops, slums
//   5. South District (南区)     — Tingen Central Station + factories
//   6. Tussock River              — west-to-southeast, multiple bridges
//   7. Harbour District (码头区) — quayside, warehouses, lighthouse,
//                                   fish market, customs house, beach
// Hoy River descends along the eastern edge through the University
// Quarter and merges into the Tussock at the south-east.

import { writeFile } from 'node:fs/promises';

const W = 160;
const H = 140;

const grid = Array.from({ length: H }, () => Array(W).fill('.'));

// =============================================================================
// HELPERS
// =============================================================================

function inBounds(x, y, w = 1, h = 1) {
  return x >= 0 && y >= 0 && x + w <= W && y + h <= H;
}
function rect(x, y, w, h, ch) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = ch;
}
function hline(x, y, len, ch) { for (let i = 0; i < len; i++) grid[y][x + i] = ch; }
function vline(x, y, len, ch) { for (let j = 0; j < len; j++) grid[y + j][x] = ch; }

function lamppost(x, y) { grid[y][x] = 'L'; grid[y + 1][x] = 'l'; }
function chimney(x, y)  { grid[y][x] = 'C'; grid[y + 1][x] = 'h'; }
function tree(x, y) {
  grid[y    ][x] = '1'; grid[y    ][x + 1] = '2';
  grid[y + 1][x] = '3'; grid[y + 1][x + 1] = '4';
}
function lighthouse(x, y, h) {
  for (let j = 1; j < h; j++) grid[y + j][x] = '|';
  grid[y][x] = '%';
}
function safe(x, y, ch) {
  if (grid[y][x] === '.') grid[y][x] = ch;
}

// Generic Tingen building: tiled roof, brick walls, plank interior, door at
// bottom-center (walkable). opts: roof ('r' red / 'R' slate), wall ('b'
// brick / 'A' cathedral ashlar), door ('p' plank / 'D' arched).
function building(x, y, w, h, opts = {}) {
  if (!inBounds(x, y, w, h)) throw new Error(`building OOB at ${x},${y}+${w}x${h}`);
  const roof = opts.roof || 'r';
  const wall = opts.wall || 'b';
  const door = opts.door || 'p';
  for (let i = 0; i < w; i++) grid[y][x + i] = roof;
  for (let j = 1; j < h - 1; j++) {
    grid[y + j][x] = wall;
    grid[y + j][x + w - 1] = wall;
    for (let i = 1; i < w - 1; i++) grid[y + j][x + i] = 'p';
  }
  for (let i = 0; i < w; i++) grid[y + h - 1][x + i] = wall;
  grid[y + h - 1][x + Math.floor(w / 2)] = door;
  return { doorX: x + Math.floor(w / 2), doorY: y + h - 1 };
}

// Cathedral with stained-glass windows + arched door + optional tower.
function cathedral(x, y, w, h, opts = {}) {
  building(x, y, w, h, { roof: 'R', wall: 'A', door: 'D' });
  const winRow = y + Math.floor(h / 2) - 1;
  for (let i = 2; i < w - 2; i += 3) grid[winRow][x + i] = 'W';
  if (opts.tower) {
    const tx = x + 1, ty = y - opts.tower;
    if (ty < 0) throw new Error('cathedral tower OOB');
    for (let j = 0; j < opts.tower; j++) {
      grid[ty + j][tx]     = 'A';
      grid[ty + j][tx + 1] = 'A';
    }
    grid[ty][tx] = 'S'; grid[ty][tx + 1] = 'S';
  }
}

// Mansion = building inside an iron-fenced garden with garden grass + bushes.
function mansion(x, y, w, h, opts = {}) {
  ironRect(x, y, w, h);
  for (let j = y + 1; j < y + h - 1; j++)
    for (let i = x + 1; i < x + w - 1; i++) grid[j][i] = ',';
  const bw = w - 4, bh = h - 4;
  building(x + 2, y + 2, bw, bh, opts);
  // Garden gate — door faces south
  grid[y + h - 1][x + Math.floor(w / 2)] = ',';
  // Bushes in corners of the garden
  if (grid[y + 1][x + 1] === ',') grid[y + 1][x + 1] = 'o';
  if (grid[y + 1][x + w - 2] === ',') grid[y + 1][x + w - 2] = 'o';
  if (grid[y + h - 2][x + 1] === ',') grid[y + h - 2][x + 1] = 'o';
  if (grid[y + h - 2][x + w - 2] === ',') grid[y + h - 2][x + w - 2] = 'o';
}

function ironRect(x, y, w, h) {
  for (let i = 0; i < w; i++) { grid[y][x + i] = 'f'; grid[y + h - 1][x + i] = 'f'; }
  for (let j = 1; j < h - 1; j++) { grid[y + j][x] = 'f'; grid[y + j][x + w - 1] = 'f'; }
}

// Public park — iron-fenced rectangle with garden grass, scattered trees,
// flowerbeds, a central fountain, and lampposts at the corners.
function park(x, y, w, h) {
  ironRect(x, y, w, h);
  for (let j = y + 1; j < y + h - 1; j++)
    for (let i = x + 1; i < x + w - 1; i++) grid[j][i] = ',';
  // gate on south
  grid[y + h - 1][x + Math.floor(w / 2)] = ',';
  // Central fountain
  grid[y + Math.floor(h / 2)][x + Math.floor(w / 2)] = 'F';
  // Scatter trees + flowerbeds
  const inset = 3;
  tree(x + inset,         y + inset);
  tree(x + w - inset - 2, y + inset);
  tree(x + inset,         y + h - inset - 2);
  tree(x + w - inset - 2, y + h - inset - 2);
  grid[y + 2][x + Math.floor(w / 2)] = '*';
  grid[y + h - 3][x + Math.floor(w / 2)] = '*';
  grid[y + Math.floor(h / 2)][x + 2] = '*';
  grid[y + Math.floor(h / 2)][x + w - 3] = '*';
  // Corner lampposts (must be within fence interior so we have 2 vertical tiles)
  if (h > 5) {
    safe(x + 2, y + h - 3, 'L'); safe(x + 2, y + h - 2, 'l');
    safe(x + w - 3, y + h - 3, 'L'); safe(x + w - 3, y + h - 2, 'l');
  }
}

// Factory — slate roof, smoking chimneys above the roof line.
function factory(x, y, w, h, nChimneys = 2) {
  building(x, y, w, h, { roof: 'R' });
  const stride = Math.floor(w / (nChimneys + 1));
  for (let i = 1; i <= nChimneys; i++) {
    const cx = x + i * stride;
    if (y - 2 >= 0) chimney(cx, y - 2);
  }
}

// Steam train: an engine followed by N cars on a single rail row.
function steamTrain(x, y, cars = 2) {
  grid[y - 1][x] = 'E';
  for (let i = 1; i <= cars; i++) grid[y - 1][x + i] = 'X';
  for (let i = 0; i <= cars; i++) grid[y][x + i] = '=';
}

// Pier: vertical strip of dock planks projecting into water.
function pier(x, yTop, len) {
  for (let j = 0; j < len; j++) grid[yTop + j][x] = 'k';
}

// =============================================================================
// LAYOUT
// =============================================================================

// Outer city wall on north / west / east edges.
for (let x = 0; x < W; x++) grid[0][x] = '#';
for (let y = 0; y < H; y++) { grid[y][0] = '#'; grid[y][W - 1] = '#'; }

// Northern forest belt (just under the city wall, before the cathedral row).
for (let i = 4; i < W - 4; i += 6) tree(i, 2);

// =============================================================================
// 1. NORTH DISTRICT (Y=5..32) — Red Moon Street belt
// =============================================================================

// SAINT SELENA CATHEDRAL — Goddess-of-Night HQ. Massive double-spire
// gothic, set on a wide ashlar base.
cathedral(4, 6, 14, 12, { tower: 5 });

// Cathedral graveyard (Black Night Yard) east of the cathedral.
ironRect(20, 7, 12, 11);
for (let j = 8; j < 17; j++) for (let i = 21; i < 31; i++) grid[j][i] = ',';
for (const [gx, gy] of [[22,9],[25,9],[28,9],[22,12],[28,12],[22,15],[25,15],[28,15]]) grid[gy][gx] = 'g';
grid[17][26] = ','; // gate gap

// Statue plaza (黑夜女神塑像广场) — pavement + central statue + flowers.
rect(34, 7, 10, 11, 'c');
grid[12][39] = 'T'; // statue
grid[10][37] = '*'; grid[10][41] = '*';
grid[14][37] = '*'; grid[14][41] = '*';

// RIVER-AND-SEA CHURCH — Storm-Lord parish.
cathedral(46, 7, 10, 11, { tower: 4 });

// Hols Street #13 — Divination Club (2nd floor).
building(58, 8, 9, 10, { roof: 'r' });
for (let i = 60; i < 66; i++) grid[12][i] = 'b'; // 2nd-storey window row

// Welch's residence — Iron Cross Street, garden villa.
mansion(69, 7, 11, 11, { roof: 'r' });

// Blackthorn Security / Nighthawks HQ — Zoutland Street #36, second floor.
building(82, 8, 9, 10, { roof: 'R' });
for (let i = 84; i < 90; i++) grid[12][i] = 'b';

// Klein Moretti's apartment — Daly Avenue #X.
building(93, 9, 6, 9, { roof: 'r' });

// Awwa Counties Coffee House — student / diviner hangout.
building(101, 9, 8, 9, { roof: 'r' });
grid[17][105] = 'N'; // awning above the door

// Tingen Private Academy — small upper-class day school.
building(111, 8, 11, 10, { roof: 'r' });

// North Hospital — clergy infirmary annex with red roof.
building(124, 8, 10, 10, { roof: 'r' });

// Northern Tea House.
building(136, 9, 8, 9, { roof: 'r' });
grid[17][140] = 'N';

// Stone gate to north square.
building(146, 8, 8, 10, { roof: 'R' });

// Red Moon Street — long horizontal cobblestone main street.
rect(1, 19, W - 2, 2, 'c');
for (let lx = 5; lx <= W - 5; lx += 8) lamppost(lx, 17);
for (let lx = 5; lx <= W - 5; lx += 8) lamppost(lx, 21);

// Postboxes + signs along Red Moon Street
grid[18][2]   = 'm';
grid[18][W-3] = 'm';
grid[18][30]  = 's';
grid[18][70]  = 's';
grid[18][110] = 's';
grid[18][150] = 's';

// North-of-RMS small park (between cathedral plaza and Welch).
park(22, 22, 10, 8);

// Decorative trees along the residential strip.
tree(40, 23); tree(60, 23); tree(80, 23); tree(100, 23);
tree(120, 23); tree(140, 23);

// Fence-block between Red Moon Street and Golden Phoenix District.
for (let x = 1; x < W - 1; x++) {
  if (grid[31][x] === '.') grid[31][x] = 'o';
}

// =============================================================================
// 2. GOLDEN PHOENIX DISTRICT (Y=33..56) — upper-class living
// =============================================================================

// Mansions row (north side of district)
mansion(3,  34, 12, 10);   // Mayor's residence
mansion(17, 34, 12, 10);   // Old Tingen Family
mansion(31, 34, 12, 10);   // Banking magnate
mansion(45, 34, 12, 10);   // Industrialist
mansion(59, 34, 12, 10);   // Foreign consul

// Tingen Central Park — large iron-fenced park with fountain, statues,
// flowerbeds, and benches (lampposts).
park(74, 34, 28, 18);
grid[42][88] = 'T'; // additional statue inside park
grid[38][82] = '*'; grid[38][94] = '*';
grid[48][82] = '*'; grid[48][94] = '*';

// East golden phoenix mansions
mansion(104, 34, 12, 10);  // Senator
mansion(118, 34, 12, 10);  // Famous opera singer
mansion(132, 34, 14, 10);  // Aristocrat estate

// Tingen Art Museum — slate roof, prominent, on south side of park.
building(74, 53, 14, 8, { roof: 'R' });

// Grand Hotel — slate roof, Golden Phoenix Avenue.
building(90, 53, 12, 8, { roof: 'R' });

// Golden Phoenix Avenue — runs east-west along south of district.
rect(1, 56, W - 2, 2, 'c');
for (let lx = 5; lx <= W - 5; lx += 9) lamppost(lx, 54);
for (let lx = 9; lx <= W - 5; lx += 9) lamppost(lx, 58);

// Postboxes along Golden Phoenix Avenue
grid[55][3] = 'm'; grid[55][W-4] = 'm';
grid[55][20] = 's'; grid[55][70] = 's'; grid[55][120] = 's';

// Fountain plaza in the south of golden phoenix
grid[55][50] = 'F';
grid[55][108] = 'F';

// Mansions extending south
mansion(3,  46, 14, 9);
mansion(19, 46, 14, 9);
mansion(35, 46, 14, 9);
mansion(51, 46, 14, 9);
mansion(104, 46, 14, 9);
mansion(120, 46, 14, 9);
mansion(136, 46, 14, 9);

// =============================================================================
// 3. CIVIC + EAST + UNIVERSITY (Y=59..94)
//    West (X=1..58)   civic buildings
//    East (X=59..104) east district residential
//    Univ (X=105..156) university quarter
// =============================================================================

// --- WEST / CIVIC ---

// Tingen City Hall — large brick block with a clock tower.
building(3, 60, 14, 10, { roof: 'R' });
// Clock tower rising 4 tiles above the roof, capped with the clock face.
for (let j = 56; j < 60; j++) { grid[j][9] = 'b'; grid[j][10] = 'b'; }
grid[55][9] = 'O'; grid[55][10] = 'O';

// Tingen Police Department.
building(19, 60, 12, 10, { roof: 'R' });

// Tingen Bank (vault entrance).
building(33, 60, 11, 10, { roof: 'R' });

// Tingen Post Office.
building(46, 60, 10, 10, { roof: 'r' });

// Tingen Theatre.
building(3, 72, 14, 9, { roof: 'R' });

// Tingen Magistrates' Court.
building(19, 72, 14, 9, { roof: 'R' });

// Tingen Public Library.
building(35, 72, 12, 9, { roof: 'R' });

// Tingen Customs Branch (small).
building(49, 72, 10, 9, { roof: 'r' });

// Tingen Newspaper Office.
building(3, 83, 14, 9, { roof: 'r' });

// Tingen General Hospital.
building(19, 83, 14, 9, { roof: 'r' });

// Tingen Fire Station.
building(35, 83, 11, 9, { roof: 'R' });

// Civic plaza fountain in front of City Hall
grid[71][10] = 'F';

// --- EAST DISTRICT (residential / commercial) ---

// East-district shop row (with awnings to read as storefronts)
for (let i = 0; i < 5; i++) {
  const bx = 60 + i * 9;
  building(bx, 60, 8, 6, { roof: 'r' });
  if (grid[66][bx + 4] === '.') grid[66][bx + 4] = 'N';
}

// East tenement blocks
building(60, 68, 8, 6, { roof: 'r' });
building(70, 68, 8, 6, { roof: 'r' });
building(80, 68, 8, 6, { roof: 'r' });
building(90, 68, 8, 6, { roof: 'r' });

building(60, 76, 8, 6, { roof: 'r' });
building(70, 76, 8, 6, { roof: 'r' });
building(80, 76, 8, 6, { roof: 'r' });
building(90, 76, 8, 6, { roof: 'r' });

// East-district public school.
building(60, 84, 13, 9, { roof: 'r' });

// East-district clinic.
building(75, 84, 10, 9, { roof: 'r' });

// East-district market square.
rect(87, 84, 14, 9, 'c');
grid[88][94] = 'F';   // small market fountain
grid[91][89] = '*'; grid[91][98] = '*';
grid[85][89] = 's'; // market signpost on the grass strip just north

// --- UNIVERSITY QUARTER ---

// Tingen University main quad — large, slate roof.
building(106, 60, 18, 12, { roof: 'R' });
// Tingen University clock tower
for (let j = 56; j < 60; j++) { grid[j][114] = 'b'; grid[j][115] = 'b'; }
grid[55][114] = 'O'; grid[55][115] = 'O';

// Tingen University library.
building(126, 60, 12, 12, { roof: 'R' });

// Hoy University east block.
building(140, 60, 12, 12, { roof: 'R' });

// Student dormitories
building(106, 74, 10, 8, { roof: 'r' });
building(118, 74, 10, 8, { roof: 'r' });
building(130, 74, 10, 8, { roof: 'r' });
building(142, 74, 10, 8, { roof: 'r' });

// University chapel (small).
cathedral(106, 84, 8, 9);

// University tavern (student haunt).
building(116, 84, 9, 9, { roof: 'r' });
grid[92][120] = 'N';

// Botanic garden corner
park(127, 84, 12, 9);

// Mid-city avenue at Y=95.
rect(1, 95, W - 2, 2, 'c');
for (let lx = 5; lx <= W - 5; lx += 9) lamppost(lx, 93);

// =============================================================================
// 4. BACKSTREETS / DOWN-STREET (Y=98..114)
// =============================================================================

// 主十字 left/right + upper/lower at (X=80, Y=106)
rect(3, 106, W - 6, 2, 'c');           // horizontal: left + right streets
rect(80, 98, 2, 17, 'c');              // vertical: upper + lower streets

// Moretti family former address — SW corner of the cross.
building(70, 100, 6, 5, { roof: 'r' });
grid[105][72] = 's';        // sign just outside their door

// Tenement blocks NE of the cross (左街上侧 row)
for (let i = 0; i < 6; i++) {
  building(8 + i * 11, 99, 9, 5, { roof: 'r' });
}

// 左街下侧 row (bakery / pawn shop / cheap inn)
for (let i = 0; i < 6; i++) {
  building(8 + i * 11, 109, 9, 5, { roof: 'r' });
}

// 右街上侧 row (taverns / shops)
for (let i = 0; i < 6; i++) {
  const bx = 84 + i * 12;
  if (bx + 9 < W - 1) building(bx, 99, 9, 5, { roof: 'r' });
}

// 右街下侧 row (warehouses)
for (let i = 0; i < 6; i++) {
  const bx = 84 + i * 12;
  if (bx + 9 < W - 1) building(bx, 109, 9, 5, { roof: 'r' });
}

// 中街 sign — between Moretti residence and the crossroad.
grid[105][78] = 's';

// Lampposts along down-streets
for (let lx = 12; lx < 78; lx += 11) { lamppost(lx, 104); lamppost(lx, 115); }
for (let lx = 86; lx < W - 5; lx += 11) { lamppost(lx, 104); lamppost(lx, 115); }

// =============================================================================
// 5. SOUTH DISTRICT (Y=117..127) — Tingen Central Station + factories
// =============================================================================

// Tingen Central Station — long facade, slate roof.
building(3, 117, 22, 8, { roof: 'R' });

// Train shed: rails + steam train south of the station.
rect(3, 126, 22, 1, '=');
steamTrain(5, 126, 4);  // engine at (5,125), 4 cars trailing

// Three-factory industrial belt
factory(28, 117, 12, 8, 3);
factory(42, 117, 12, 8, 3);
factory(56, 117, 12, 8, 3);

// Worker tenements
building(70, 117, 10, 8, { roof: 'r' });
building(82, 117, 10, 8, { roof: 'r' });

// Trade Union hall.
building(94, 117, 10, 8, { roof: 'R' });

// More factories on the east side
factory(106, 117, 12, 8, 3);
factory(120, 117, 12, 8, 3);

// Worker tenements on east edge
building(134, 117, 10, 8, { roof: 'r' });
building(146, 117, 8, 8, { roof: 'r' });

// =============================================================================
// 6. TUSSOCK RIVER (Y=129..134)
// =============================================================================

for (let j = 129; j < 135; j++) for (let i = 1; i < W - 1; i++) grid[j][i] = 'v';

// Three river crossings: stone pedestrian, iron rail bridge, stone again.
for (let j = 129; j < 135; j++) { grid[j][20] = 'B'; grid[j][21] = 'B'; }
for (let j = 129; j < 135; j++) { grid[j][80] = 'I'; grid[j][81] = 'I'; }
for (let j = 129; j < 135; j++) { grid[j][130] = 'B'; grid[j][131] = 'B'; }

// Boats moored along the river
grid[133][35]  = 'a';
grid[133][55]  = 'a';
grid[133][105] = 'a';
grid[133][125] = 'a';
grid[133][148] = 'a';

// =============================================================================
// 7. HARBOUR DISTRICT (Y=135..139)
// =============================================================================

// Sand strip along the south bank.
rect(1, 135, W - 2, 1, 'd');

// Harbour quay — cobblestone strip behind the sand.
rect(1, 136, W - 2, 1, 'c');

// Wooden piers projecting north into the river.
for (const x of [10, 30, 50, 70, 100, 120, 145]) {
  for (let j = 132; j < 136; j++) grid[j][x] = 'k';
}

// Harbour warehouses — slate-roofed.
building(3,   137, 14, 3, { roof: 'R' });
building(19,  137, 14, 3, { roof: 'R' });
building(35,  137, 14, 3, { roof: 'R' });
building(51,  137, 14, 3, { roof: 'R' });
// Skip 65-77 to leave space for fish market
building(78,  137, 14, 3, { roof: 'R' });
building(94,  137, 14, 3, { roof: 'R' });
building(110, 137, 14, 3, { roof: 'R' });
// Skip 124-138 to leave space for lighthouse + customs
building(126, 137, 14, 3, { roof: 'R' });
building(142, 137, 12, 3, { roof: 'R' });

// Fish market pavilion — at gap (65..77).
rect(67, 136, 11, 4, 'c');

// Customs house — small but slate-roofed, between warehouses near the lighthouse.
// (Already covered by the 126 warehouse — repurpose as customs in dialog.)

// Lighthouse — corner, eastern harbour mouth.
lighthouse(155, 130, 6);

// =============================================================================
// HOY RIVER (east edge, Y=1..134) — descends from the north and merges
// into the Tussock at the south-east. Two columns of river plus a footbridge.
// =============================================================================
for (let j = 1; j < 134; j++) { grid[j][W - 3] = 'v'; grid[j][W - 2] = 'v'; }
// Bridges across the Hoy:
for (let i = W - 3; i < W - 1; i++) grid[19][i] = 'B';   // Red Moon level
for (let i = W - 3; i < W - 1; i++) grid[56][i] = 'B';   // Golden Phoenix level
for (let i = W - 3; i < W - 1; i++) grid[95][i] = 'B';   // Mid-city level
for (let i = W - 3; i < W - 1; i++) grid[114][i] = 'I';  // Down-street level (iron)

// Restore the east city wall on the very last column.
for (let y = 0; y < H; y++) grid[y][W - 1] = '#';

// =============================================================================
// SCATTER STREET SIGNS / postboxes on grass strips
// =============================================================================
for (const [sx, sy] of [
  [44, 5],   // Red Moon Street (cathedral side)
  [80, 5],   // Hols Street block
  [98, 5],   // Daly Avenue
  [86, 5],   // Zoutland Street
  [3,  5],   // North gate sign
  [W-4,5],   // North-east gate sign
  [21, 33],  // Golden Phoenix entrance
  [73, 33],  // Park west sign
  [105,33],  // Park east sign
  [46, 70],  // Civic block sign
  [105,70],  // University Quarter sign
  [55, 105], // Down-street west sign
  [115,105], // Down-street east sign
  [25, 116], // South District sign
  [85, 116], // Industrial belt sign
  [3, 134],  // Harbour west sign
  [W-5, 134],// Harbour east sign (lighthouse pier)
]) safe(sx, sy, 's');

// =============================================================================
// MAP JSON
// =============================================================================

const rows = grid.map((r) => r.join(''));

const map = {
  name: 'tingen',
  tileSize: 8,
  width: W,
  height: H,
  tiles: {
    '.': 'grass', '#': 'stone', '~': 'water', ':': 'dirt',
    'c': 'cobblestone', 'b': 'brick', 'f': 'iron_fence',
    'p': 'wood_plank',  'r': 'roof_red', 'o': 'bush',
    '1': 'tree_nw', '2': 'tree_ne', '3': 'tree_sw', '4': 'tree_se',
    'L': 'lamppost_top', 'l': 'lamppost_bot',
    'A': 'cathedral_wall', 'W': 'cathedral_window', 'D': 'cathedral_door',
    'R': 'roof_slate',     'S': 'spire_top',
    'g': 'gravestone',     's': 'signpost',
    'C': 'chimney_top',    'h': 'chimney_bot',
    'k': 'dock',           'B': 'bridge',
    '=': 'rail_h',         ',': 'garden',
    'v': 'river',
    '%': 'lighthouse_top', '|': 'lighthouse_bot',
    'F': 'fountain',       'T': 'statue',
    'O': 'clock_face',
    'E': 'train_engine',   'X': 'train_car',
    'a': 'boat',           '*': 'flowerbed',
    'm': 'postbox',        '+': 'rail_v',
    'I': 'iron_bridge',    'N': 'awning',
    'd': 'sand',
  },
  solid: [
    'stone', 'water', 'brick', 'iron_fence', 'roof_red',
    'tree_sw', 'tree_se', 'lamppost_bot',
    'cathedral_wall', 'cathedral_window', 'roof_slate', 'spire_top',
    'chimney_top', 'chimney_bot', 'river',
    'lighthouse_top', 'lighthouse_bot',
    'statue', 'clock_face', 'train_engine', 'train_car',
  ],
  rows,
  // Spawn just outside the cathedral on Red Moon Street.
  spawn: { tx: 11, ty: 22 },
  decorations: buildDecorations(),
  events: buildEvents(),
  regions: buildRegions(),
  // POI markers — drawn on the minimap so the player can see destinations
  // at a glance.  Colours come from engine/poi.js KIND_COLOR map.
  pois: [
    // homes
    { kind: 'home',   name: '你的公寓 (戴利大街)',     tx: 96, ty: 17 },
    // churches
    { kind: 'church', name: '永夜教会 · 圣赛琳娜大教堂', tx: 11, ty: 17 },
    { kind: 'church', name: '风暴教会 · 河与海教堂',     tx: 51, ty: 17 },
    { kind: 'church', name: '太阳教会 · 金梧桐礼拜堂',   tx: 55, ty: 45 },
    { kind: 'church', name: '知识教会 · 守典阁',         tx: 130,ty: 75 },
    // shops
    { kind: 'shop',   name: '北区杂货店',     tx: 105, ty: 17 },
    { kind: 'shop',   name: '金梧桐珠宝商',   tx: 37,  ty: 39 },
    { kind: 'shop',   name: '南区铁匠铺',     tx: 30,  ty: 120 },
    { kind: 'shop',   name: '码头老渔工',     tx: 100, ty: 137 },
    // black market
    { kind: 'market', name: '下街黑市 · 老麦肯', tx: 78, ty: 100 },
    // city exits
    { kind: 'exit',   name: '北门 → 廷根郊野', tx: 3, ty: 4 },
  ],
  // Exits referenced by transition events — coordinates the player lands on
  // when arriving here from another map.
  exits: {
    north_gate:   { tx: 3,  ty: 5  },
    home:         { tx: 96, ty: 18 },
    cathedral:    { tx: 12, ty: 18 },
  },
};

// =============================================================================
// REGIONS — 7 canonical Tingen districts plus the river belt.
// `enter` fires once per session (banner + reward).
// `tick` fires every second while standing inside.
// =============================================================================
function buildRegions() {
  return [
    // Player apartment — small overlay region inside 北区. Matched first
    // because the regions array is searched in order.
    { name: '自家 · 戴利大街公寓', sub: 'YOUR APARTMENT',
      x: 94, y: 16, w: 5, h: 3,
      enter: { hp: +2, san: +3 },
      banner: true,
    },
    { name: '北区 · 红月亮街', sub: 'NORTH DISTRICT',
      x: 1, y: 1, w: W - 2, h: 31,
      enter: { san: +5 },
    },
    { name: '金梧桐区',        sub: 'GOLDEN PHOENIX DISTRICT',
      x: 1, y: 32, w: W - 2, h: 25,
      enter: { mp: +5 },
    },
    { name: '西区 · 政务中心', sub: 'CIVIC / WEST DISTRICT',
      x: 1, y: 58, w: 58, h: 36,
      enter: { hp: +5 },
    },
    { name: '东区 · 平民住宅', sub: 'EAST DISTRICT',
      x: 59, y: 58, w: 46, h: 36,
      tick: { hp: -1 },
    },
    { name: '大学区',          sub: 'UNIVERSITY QUARTER',
      x: 105, y: 58, w: W - 106, h: 36,
      enter: { mp: +10, sanMax: +5 },
    },
    { name: '下街',            sub: 'BACKSTREETS',
      x: 1, y: 96, w: W - 2, h: 19,
      enter: { pence: -3 },      // 被扒手摸走 3 便士
      tick: { san: -1 },
    },
    { name: '南区 · 工业区',   sub: 'SOUTH / INDUSTRIAL',
      x: 1, y: 115, w: W - 2, h: 13,
      tick: { hp: -1 },
    },
    { name: '塔索克河',        sub: 'TUSSOCK RIVER',
      x: 1, y: 128, w: W - 2, h: 7,
      enter: { mp: +5 },
    },
    { name: '码头区',          sub: 'HARBOUR DISTRICT',
      x: 1, y: 135, w: W - 2, h: 5,
      enter: { pence: +6 },      // 帮卸一箱货 6 便士
    },
  ];
}

// =============================================================================
// DECORATIONS — 100+ NPCs distributed to give each district occupation flavor.
// =============================================================================
function buildDecorations() {
  const d = [];
  const add = (sprite, tx, ty) => d.push({ sprite, tx, ty });

  // ---- North District ----
  add('priest',    11, 19);     // Cathedral steps
  add('priest',    27, 19);     // Cemetery side
  add('priest',    51, 19);     // River-and-Sea Church
  add('diviner',   62, 19);     // Hols Street #13 entrance
  add('diviner',   65, 22);
  add('gentleman', 73, 19);     // Welch's gate
  add('lady',      75, 19);
  add('nighthawk', 86, 19);     // Blackthorn doorway
  add('dunn',      88, 19);     // Captain Dunn outside Blackthorn
  add('klein',     96, 19);     // Klein outside his apartment
  add('gentleman', 105,19);     // Coffee house
  add('lady',      107,19);
  add('urchin',    115,19);     // Private academy out-front
  add('lady',      129,19);     // Hospital
  add('gentleman', 140,19);     // Tea house
  add('bobby',     150,19);     // North gate
  add('gentleman', 27, 26);     // North park stroll
  add('lady',      29, 26);

  // ---- Golden Phoenix District ----
  add('rich_lady',  9, 45);
  add('merchant',  23, 45);
  add('rich_lady', 37, 45);
  add('merchant',  51, 45);
  add('gentleman', 65, 45);
  add('lady',      88, 45);    // Central Park stroller
  add('gentleman', 90, 45);
  add('rich_lady', 110,45);
  add('merchant',  124,45);
  add('rich_lady', 139,45);
  add('lady',      80, 50);    // Park
  add('gentleman', 96, 50);
  add('urchin',    87, 60);    // Outside hotel/museum
  add('merchant',  96, 60);
  // South-edge mansions
  add('rich_lady',  9, 55);
  add('merchant',  25, 55);
  add('lady',      41, 55);
  add('gentleman', 57, 55);
  add('rich_lady', 110,55);
  add('merchant',  126,55);
  add('rich_lady', 142,55);

  // ---- Civic / West ----
  add('gentleman', 10, 71);   // City Hall
  add('bobby',     25, 71);   // Police HQ
  add('merchant',  38, 71);   // Bank
  add('lady',      51, 71);   // Post Office
  add('gentleman',  9, 81);   // Theatre
  add('lady',      11, 81);
  add('scholar',   25, 81);   // Court / Library
  add('scholar',   41, 81);   // Library
  add('lady',      54, 81);   // Customs
  add('gentleman', 10, 92);   // Newspaper
  add('lady',      26, 92);   // Hospital
  add('bobby',     40, 92);   // Fire Station

  // ---- East District ----
  add('worker',    65, 67);
  add('lady',      75, 67);
  add('urchin',    85, 67);
  add('worker',    95, 67);
  add('worker',    65, 75);
  add('worker',    85, 75);
  add('urchin',    65, 83);
  add('lady',      80, 83);
  add('worker',    93, 83);
  add('urchin',    90, 92);   // Market
  add('lady',      95, 92);

  // ---- University Quarter ----
  add('scholar',   115,72);
  add('scholar',   132,72);
  add('scholar',   146,72);
  add('student',   110,82);
  add('student',   122,82);
  add('student',   135,82);
  add('student',   147,82);
  add('priest',    110,93);   // University chapel
  add('student',   120,93);   // Tavern entrance
  add('student',   122,93);
  add('scholar',   132,93);   // Botanic garden

  // ---- Backstreets ----
  add('benson',    73, 105);  // Benson outside Moretti house
  add('melissa',   74, 105);  // Melissa
  add('urchin',    20, 105);
  add('thief',     32, 105);
  add('worker',    45, 105);
  add('urchin',    58, 105);
  add('thief',     90, 105);
  add('urchin',    102,105);
  add('worker',    115,105);
  add('thief',     128,105);
  add('urchin',    140,105);
  add('worker',    20, 115);
  add('worker',    50, 115);
  add('thief',     90, 115);
  add('worker',    120,115);
  add('urchin',    140,115);

  // ---- South / Industrial ----
  add('worker',    14, 124);
  add('gentleman',  8, 124);  // Station passenger
  add('lady',      11, 124);
  add('worker',    34, 124);
  add('worker',    48, 124);
  add('worker',    62, 124);
  add('worker',    76, 124);
  add('worker',    88, 124);
  add('worker',    99, 124);
  add('worker',    112,124);
  add('worker',    126,124);
  add('worker',    140,124);

  // ---- Harbour ----
  add('fisherman', 12, 136);
  add('fisherman', 32, 136);
  add('worker',    52, 136);
  add('fisherman', 72, 136);   // Fish market
  add('worker',    74, 136);
  add('fisherman', 102,136);
  add('worker',    122,136);
  add('fisherman', 145,136);
  add('keeper',    154,136);   // Lighthouse keeper
  add('worker',    10, 138);
  add('worker',    25, 138);
  add('fisherman', 80, 138);
  add('worker',   115, 138);

  return d;
}

// =============================================================================
// EVENTS — 60+ Chinese dialog markers for every landmark.
// =============================================================================
function buildEvents() {
  const e = [];
  const D = (tx, ty, text) => e.push({ type: 'dialog', tx, ty, trigger: 'step', text, once: false });

  // ---- North District ----
  D(11, 17, '【圣赛琳娜大教堂 · 红月亮街】黑夜女神教会的廷根市总部。教堂里供奉着圣赛琳娜的骨灰，钟楼的影子很长，但钟声很温柔。');
  D(25, 12, '【教堂墓园】墓碑大多刻着信奉黑夜女神的字句。月亮升起时，这里的草会反着光。');
  D(39, 12, '【黑夜女神塑像广场】夜里有人在雕像脚下点亮蜡烛，烛火被风吹得歪斜，却很少熄灭。');
  D(51, 17, '【河与海教堂】风暴之主教会在廷根市的据点之一。门楣上是船锚与浪花的浮雕。');
  D(62, 17, '【豪尔斯街13号 · 占卜俱乐部】二楼的牌局每周举行——你可以在那里听到全廷根最离奇的传闻。');
  D(74, 17, '【铁十字街 · 韦尔奇宅邸】带花园的独栋出租房。客厅有大理石茶几和皮制沙发。一切的开端就在这里。');
  D(86, 17, '【佐特兰街36号 · 黑荆棘安保公司】对外是私人安保，对内是阿霍瓦郡警察厅特殊行动部第七小组——值夜者。');
  D(96, 17, '【戴利大街 · 克莱因公寓】廉价单间，暖气总坏。门牌号每隔几个月就会被房东重新刷一次。');
  D(105,17, '【阿霍瓦郡咖啡馆】玻璃后面飘着香气。常有大学生和占卜家在此对坐良久。');
  D(116,17, '【廷根私立学院】资产阶级子弟的小型走读学校。');
  D(129,17, '【北区医院】教士作辅助护理。深夜里值班的护士能看到月光从窗子里淌进走廊。');
  D(140,17, '【北区茶馆】上午是绅士的、下午是女士的、晚上谁来都行。');
  D(150,17, '【北门望楼】出门往北是廷根森林，再走两天可到莫纳什村。');
  D(2, 18,  '【街牌】红月亮街——北区主干道，南北两侧分布着廷根最重要的教堂、俱乐部和私邸。');
  D(27, 25, '【北区小公园】铁栏杆漆得很新，孩子在喷泉边追皮球。');

  // ---- Golden Phoenix District ----
  D(9, 38,  '【金梧桐 · 市长官邸】一年之中只对几位贵客开放后园。');
  D(23, 38, '【金梧桐 · 老廷根家族宅】祖宅。门口的石狮子比屋子还古老。');
  D(37, 38, '【金梧桐 · 银行家宅邸】玻璃窗后能看到镀金的吊灯。');
  D(51, 38, '【金梧桐 · 工业巨头宅】门前马车进进出出，常有报社记者守候。');
  D(65, 38, '【金梧桐 · 外国领事馆】门口飘着费内波特的国旗。');
  D(88, 42, '【廷根中央公园】一片绿洲。喷泉的水声盖过了城市的轰鸣。');
  D(82, 60, '【廷根艺术博物馆】常设展览：第二纪元工艺品、维奥莱塔学派油画。');
  D(96, 60, '【廷根大酒店】新落成的金梧桐大酒店，门厅的水晶吊灯有三层。');
  D(120,42, '【金梧桐 · 参议员私宅】');
  D(140,42, '【金梧桐 · 贵族庄园】门后是廷根最大的玫瑰园。');
  D(20, 55, '【街牌】金梧桐大道——廷根最体面的街区，也最容易让钱包变薄。');
  D(50, 55, '【喷泉广场】周末有弦乐四重奏。');
  D(108,55, '【公园南门喷泉】');

  // ---- Civic / West ----
  D(10, 70, '【廷根市政厅】大钟楼每隔半小时敲一次。市长办公室在三楼东南角。');
  D(25, 70, '【廷根警察局】普通刑事案件归这里。"特殊"事件会被悄悄移送给佐特兰街的同行。');
  D(38, 70, '【廷根银行】铁门后面，是阿霍瓦郡商人和教授们的存款。');
  D(51, 70, '【廷根中央邮局】大堂里同时挂着六个国家的时钟。');
  D(10, 80, '【廷根剧院】今晚上演《星辰下的歌剧院之鬼》。');
  D(26, 80, '【廷根治安法庭】');
  D(41, 80, '【廷根公共图书馆】二楼的密室收藏一些不外借的"研究材料"。');
  D(54, 80, '【廷根海关分支】负责由内河来的报关。');
  D(10, 91, '【廷根早报社】"今日头条：东区夜市发生离奇盗窃，主犯仍未归案。"');
  D(26, 91, '【廷根综合医院】');
  D(40, 91, '【廷根消防局】红色的消防马车在门口列队。');

  // ---- East District ----
  D(64, 65, '【东区商业街】小店铺密集，做的都是工人和小职员的生意。');
  D(82, 70, '【东区出租公寓】房间狭小但便宜。门口的猫永远是同一只。');
  D(66, 88, '【东区公立学校】学费由市政补贴。下午三点能听见整齐的诵读声。');
  D(80, 88, '【东区诊所】廉价的诊治和稍微便宜一点点的药。');
  D(94, 88, '【东区集市广场】鱼贩、面包贩、报童围着喷泉转圈。');

  // ---- University Quarter ----
  D(115,72, '【廷根大学 · 主楼】大学之城的两所名校之一。东侧大门正对霍伊河。');
  D(132,72, '【廷根大学图书馆】半数书架属于神学院。');
  D(146,72, '【霍伊大学 · 东楼】历史系最老的教学楼。克莱因和韦尔奇都从这里毕业。');
  D(110,80, '【大学生宿舍 A 栋】');
  D(122,80, '【大学生宿舍 B 栋】');
  D(135,80, '【大学生宿舍 C 栋】');
  D(110,92, '【大学礼拜堂】黑夜女神教会下属。');
  D(120,92, '【学生酒馆】"霍伊河"——学生集体反对涨价的胜利之地。');
  D(132,92, '【大学植物园】');

  // ---- Backstreets ----
  D(81, 105,'【下街十字路口】居民自创了"中街"这个名词，用来和两百米外真正的贫民聚居地划清界限。');
  D(73, 105,'【莫雷蒂家旧址】克莱因从这里搬走时，留给本森的是一双母亲缝过的旧手套。');
  D(20, 102,'【上街面包房】凌晨四点就开始烤面包，廉价的麦香盖住了这里其他的味道。');
  D(31, 102,'【下街裁缝铺】给工人修补的多，做新衣服的少。');
  D(42, 102,'【廉价旅馆 "塔索克之歌"】房间按钟点收钱。');
  D(53, 102,'【二手书店】克莱因在这里淘到过一本《诡秘之主：占卜家手册》——后来证实是仿制品。');
  D(64, 102,'【下街小酒馆 "黑乌鸦"】');
  D(90, 102,'【右街当铺】店主声称什么都收。门口贴着一张："不要带活物来。"');
  D(102,102,'【右街杂货铺】');
  D(126,102,'【右街赌坊】');
  D(140,102,'【右街黑市入口】没有招牌，只有一个圆圈里画了一只眼睛。');
  D(20, 112,'【下街仓库 A】');
  D(50, 112,'【下街棺材铺】');
  D(90, 112,'【下街铁匠铺】本森工作的地方就在这条街上。');
  D(120,112,'【下街仓库 B】');

  // ---- South District ----
  D(13, 122,'【廷根中央火车站】每天三班开往贝克兰德，两班去间海郡。煤烟味比海风味更先到。');
  D(34, 122,'【廷根纺织厂】机器昼夜不停。');
  D(48, 122,'【廷根钢铁厂】');
  D(62, 122,'【廷根化学品厂】这一带的雾里有时带着一股奇怪的甜味。');
  D(75, 122,'【纺织厂工人住宿】六个人一间。');
  D(88, 122,'【廷根工会大楼】定期组织工人请愿。');
  D(112,122,'【廷根制糖厂】');
  D(126,122,'【廷根机械厂】');
  D(140,122,'【东南工人住宿】');

  // ---- Harbour ----
  D(20, 132,'【塔索克河 · 西石桥】塔索克河源自西北明尔明斯克山脉，廷根只是它漫长旅途中的一站。');
  D(80, 132,'【塔索克河 · 中央铁桥】最重要的过河通道。运货马车整日络绎不绝。');
  D(130,132,'【塔索克河 · 东石桥】');
  D(72, 137,'【廷根鱼市场】凌晨开市，渔妇们的吆喝声传出几条街。');
  D(20, 138,'【廷根海关大楼】铅封的木箱被推上岸。有些箱子，没人愿意开。');
  D(50, 138,'【码头仓库 #4】');
  D(100,138,'【码头仓库 #7】');
  D(130,138,'【码头仓库 #10】');
  D(155,134,'【廷根灯塔】塔顶的火光据说在十英里外都能看到。守塔人总是同一位老海员。');

  // ---- Hoy River + east-edge bridges ----
  D(W-4, 56,'【霍伊河】发源于北面的约克山，流过东区郊外的大学区，最终汇入塔索克河。');
  D(W-4, 95,'【霍伊河 · 大学桥】晚自习结束，学生从这座桥上排成一行回宿舍。');
  D(W-4, 114,'【霍伊河 · 工业铁桥】两河相会的方向就在不远的南方。');

  // ============= INTERACT EVENTS — Z 键互动 =============
  // 通用语法：I(tx, ty, text, opts) opts.{speaker, reward, cost}
  const I = (tx, ty, text, opts = {}) => e.push({
    type: 'dialog', tx, ty, trigger: 'interact', text, once: false,
    speaker: opts.speaker, reward: opts.reward, cost: opts.cost,
  });

  // ---- NPC 互动（坐标对应 buildDecorations 中的位置）----
  I(11, 19, '昏暗的烛光下，神父对你抬了抬下巴。"你愿意为黑夜女神祈祷吗？"',
    { speaker: '黑夜神父', reward: { san: +8 } });
  I(27, 19, '"墓园的钥匙不外借。但你可以站在外面祷告。"',
    { speaker: '看守神父', reward: { san: +3 } });
  I(51, 19, '"风暴之主的庇护与你同在。出海前来一炷香。"',
    { speaker: '河海神父', reward: { mp: +5 } });
  I(62, 19, '"占卜俱乐部今天有空位。一次三金镑。"',
    { speaker: '占卜师', cost: { pence: 60 }, reward: { mp: +15 } });
  I(65, 22, '"我是阿尔杰。塔罗牌？或者我可以替你看星图。"',
    { speaker: '阿尔杰', cost: { pence: 36 }, reward: { mp: +8 } });
  I(73, 19, '"韦尔奇先生上周回了趟乡下。等他回来的话——"',
    { speaker: '韦尔奇宅管家', reward: { san: +2 } });
  I(75, 19, '"先生不在家，请改日再来。"',
    { speaker: '韦尔奇宅佣人' });
  I(86, 19, '深色风衣下露出枪柄。他冷漠地看着你。"无关人士请离开。"',
    { speaker: '夜不收' });
  I(88, 19, '老人沉吟片刻：「年轻人，你的眼神不太对。要不要进来谈谈？」',
    { speaker: '邓恩·史密斯队长', reward: { mp: +3, san: +2 } });
  I(96, 19, '"嘿，你是？……抱歉，我刚下班，脑子还没转过来。"',
    { speaker: '克莱因·莫雷蒂', reward: { san: +1 } });
  I(105,19, '"咖啡两便士。学生半价。"',
    { speaker: '咖啡馆女老板', cost: { pence: 3 }, reward: { hp: +10, mp: +5 } });
  I(107,19, '"今天的报纸有没有看？东区又出事了。"',
    { speaker: '咖啡馆常客', reward: { san: +1 } });
  I(115,19, '"先生，要做家庭教师吗？私立学院在招人。"',
    { speaker: '招生小吏' });
  I(129,19, '"挂号请到隔壁。轻症收费两金镑。"',
    { speaker: '北区医院护士', cost: { pence: 60 }, reward: { hp: +30 } });
  I(140,19, '"绅士的茶，红茶配奶油。一杯三便士。"',
    { speaker: '茶馆侍者', cost: { pence: 4 }, reward: { hp: +5, san: +3 } });
  I(150,19, '"出城需要登记。要走北门去莫纳什村吗？"',
    { speaker: '北门守卫' });
  I(27, 26, '"金梧桐的早晨真好啊。"',
    { speaker: '北区绅士', reward: { san: +1 } });
  I(29, 26, '"先生，要不要看看新到的丝绸？"',
    { speaker: '北区淑女' });

  // 金梧桐
  I(9, 45,  '"啊，先生。市长今日不在城里。"',
    { speaker: '市长夫人' });
  I(23, 45, '"老廷根家族向来不接受陌生人造访。"',
    { speaker: '老家族管家' });
  I(37, 45, '"行长正在会客。请改日。"',
    { speaker: '银行家秘书' });
  I(51, 45, '"工业巨头先生今晚有歌剧。明早再来。"',
    { speaker: '工业巨头管家' });
  I(65, 45, '"领事馆 9 点开门。"',
    { speaker: '领事馆门房' });
  I(88, 45, '"中央公园周末有弦乐表演。免费。"',
    { speaker: '公园游人', reward: { mp: +5 } });
  I(90, 45, '"要不要来一场散步？"',
    { speaker: '公园游人' });
  I(110,45, '"参议员先生不见客。"',
    { speaker: '参议员宅管家' });
  I(124,45, '"商队这周从普利兹港回来。要订货吗？"',
    { speaker: '商人', cost: { pence: 60 }, reward: { pence: +144 } });
  I(139,45, '"贵族夫人今晚有舞会。请柬随时缺。"',
    { speaker: '贵族管家' });
  I(80, 50, '"中央公园的玫瑰开了。"',
    { speaker: '游人', reward: { san: +3 } });
  I(96, 50, '"听说艺术博物馆下周展出一幅维奥莱塔的真迹。"',
    { speaker: '艺术爱好者' });
  I(87, 60, '"小姐，请别在博物馆前奔跑。"',
    { speaker: '街头小孩' });
  I(96, 60, '"我可以替您订一间套房。每晚二十金镑。"',
    { speaker: '大酒店门房', cost: { pence: 240 }, reward: { hp: +50, san: +15 } });
  I( 9, 55, '"今早的茶有点凉。"',
    { speaker: '贵妇' });
  I(25, 55, '"来一支雪茄？"',
    { speaker: '商人', cost: { pence: 24 }, reward: { hp: -3, san: +5 } });
  I(41, 55, '"先生看着面熟。"',
    { speaker: '贵妇' });
  I(57, 55, '"今日真是好天气。"',
    { speaker: '绅士' });
  I(110,55, '"金梧桐的雾气总比别处稀薄。"',
    { speaker: '贵妇' });
  I(126,55, '"明天有股票交易，要不要联手？"',
    { speaker: '商人' });
  I(142,55, '"贵妇人散步的时间还没到。"',
    { speaker: '贵妇' });

  // Civic / West
  I(10, 71, '"市政厅的请愿窗口在二楼。"',
    { speaker: '市政厅守卫' });
  I(25, 71, '警官扫了你一眼。"廷根最近不太平，自己注意。"',
    { speaker: '廷根警员', reward: { san: -2 } });
  I(38, 71, '"存款利率每年百分之二。"',
    { speaker: '银行职员' });
  I(51, 71, '"这封信寄到贝克兰德要五便士。"',
    { speaker: '邮局职员', cost: { pence: 5 } });
  I( 9, 81, '"今晚的票还有三张——前排座。"',
    { speaker: '剧院售票员', cost: { pence: 48 }, reward: { mp: +10, san: +10 } });
  I(11, 81, '"先生很喜欢歌剧吗？"',
    { speaker: '剧院常客' });
  I(25, 81, '"法庭今天审一宗骗婚案。要旁听吗？"',
    { speaker: '法庭书记官' });
  I(41, 81, '学者把一本厚书塞给你。"借出三天，押金一金镑。"',
    { speaker: '图书管理员', cost: { pence: 12 }, reward: { mp: +12 } });
  I(54, 81, '"申报货物请到那边窗口。"',
    { speaker: '海关职员' });
  I(10, 92, '"今日头版：东区夜市离奇盗窃案！"',
    { speaker: '报童', cost: { pence: 1 }, reward: { mp: +3 } });
  I(26, 92, '"请挂号。常规问诊三金镑，急诊五金镑。"',
    { speaker: '医院护士', cost: { pence: 60 }, reward: { hp: +25 } });
  I(40, 92, '"消防局今早出动了两次。又是工厂着火。"',
    { speaker: '消防员' });

  // 东区
  I(65, 67, '"喂，搭一把手——这箱面粉真重。"',
    { speaker: '搬运工', reward: { hp: -3, pence: +6 } });
  I(75, 67, '"洗衣的活做不完。"',
    { speaker: '东区主妇' });
  I(85, 67, '"叔叔买点麦片不？又便宜又顶饿。"',
    { speaker: '街头孩童', cost: { pence: 2 }, reward: { hp: +8 } });
  I(95, 67, '"老板叫我加班到天亮。"',
    { speaker: '工厂工人' });
  I(65, 75, '"先生，要修鞋吗？"',
    { speaker: '修鞋匠', cost: { pence: 3 }, reward: { hp: +2 } });
  I(85, 75, '"今晚还要值通宵。"',
    { speaker: '工厂工人' });
  I(65, 83, '"老师叫我们写大字。我写得真不好。"',
    { speaker: '小学生', reward: { san: +3 } });
  I(80, 83, '"出门记得带伞。雾里有臭味。"',
    { speaker: '诊所护士' });
  I(93, 83, '"市集今天卖鳕鱼，新到的。"',
    { speaker: '鱼贩', cost: { pence: 8 }, reward: { hp: +12 } });
  I(90, 92, '"听见铃铛声没？面包车来了。"',
    { speaker: '街头孩童' });
  I(95, 92, '"借点零钱？我儿子病了。"',
    { speaker: '主妇', cost: { pence: 6 }, reward: { san: +5 } });

  // 大学区
  I(115,72, '"研究历史的，最忌讳轻信。"',
    { speaker: '历史学教授', reward: { mp: +5, san: +3 } });
  I(132,72, '"图书馆有些书，普通人不该借。"',
    { speaker: '图书管理员' });
  I(146,72, '"霍伊大学今晚有讲座：第二纪元考古发现。"',
    { speaker: '霍伊讲师', reward: { mp: +6 } });
  I(110,82, '"今天考试糟透了。"',
    { speaker: '大学生' });
  I(122,82, '"借我五便士？我下周还。"',
    { speaker: '穷学生', cost: { pence: 5 } });
  I(135,82, '"听说有个新社团叫"夜莺"——你听过吗？"',
    { speaker: '大学生' });
  I(147,82, '"图书馆的咖啡机又坏了。"',
    { speaker: '大学生' });
  I(110,93, '"礼拜堂每周日开放。"',
    { speaker: '大学神父', reward: { san: +5 } });
  I(120,93, '"老板，再来一杯！"',
    { speaker: '醉酒学生', cost: { pence: 8 }, reward: { hp: +5, san: -3 } });
  I(122,93, '"明早就要交论文了。"',
    { speaker: '熬夜学生' });
  I(132,93, '"植物园里有第三纪元留下的奇花。要看吗？"',
    { speaker: '植物学家', reward: { mp: +5 } });

  // 下街
  I(73,105, '本森抬起头，眼眶有些红。"克莱因，是你吗？"',
    { speaker: '本森·莫雷蒂', reward: { san: +10, hp: +5 } });
  I(74,105, '梅丽莎抬头一笑：「哥哥说你今天会回来。我已经把汤热好了。」',
    { speaker: '梅丽莎·莫雷蒂', reward: { san: +12, hp: +8 } });
  I(20,105, '"叔叔，给点零钱呗？"',
    { speaker: '街头孩子', cost: { pence: 1 }, reward: { san: +3 } });
  I(32,105, '猛然间，你感觉裤袋一松——回头看时，那人已经消失了。',
    { speaker: '???', reward: { pence: -6, san: -2 } });
  I(45,105, '"老板，再要一壶劣酒。"',
    { speaker: '工人' });
  I(58,105, '"大爷我饿——"',
    { speaker: '小乞丐', cost: { pence: 1 }, reward: { san: +5 } });
  I(90,105, '"先生面相不错，要不要让我看看口袋的分量？"',
    { speaker: '可疑男人', reward: { pence: -3, san: -3 } });
  I(102,105,'"今天不收典当。"',
    { speaker: '当铺伙计' });
  I(115,105,'"杂货齐全。要不要试试腌鱼？"',
    { speaker: '杂货老板', cost: { pence: 6 }, reward: { hp: +8 } });
  I(128,105,'男人贴近，低声说："想要点……不一样的，跟我来？"',
    { speaker: '黑市掮客', reward: { mp: +5, san: -8, pence: -60 } });
  I(140,105,'"快走开，这里不欢迎你。"',
    { speaker: '黑市守卫' });
  I(20,115, '"再加一把劲，今天能多挣两便士。"',
    { speaker: '苦力' });
  I(50,115, '"棺材现做现卖，六金镑一副。"',
    { speaker: '棺材匠', cost: { pence: 72 }, reward: { san: -10 } });
  I(90,115, '可疑男人转身就跑。',
    { speaker: '???', reward: { pence: -1 } });
  I(120,115,'"码头那边今天结工钱。"',
    { speaker: '搬运工' });
  I(140,115,'"叔叔买根糖糕？"',
    { speaker: '小贩', cost: { pence: 2 }, reward: { hp: +6 } });

  // 南区/工业
  I(14,124, '"装煤的活儿。一天三金镑。"',
    { speaker: '车站搬运工', reward: { hp: -8, pence: +12 } });
  I( 8,124, '"开往贝克兰德的车票，二等四金镑。"',
    { speaker: '售票员', cost: { pence: 48 } });
  I(11,124, '"先生看着面生，是从乡下来？"',
    { speaker: '车站旅客' });
  I(34,124, '"纺织厂招女工，一天工钱十二便士。"',
    { speaker: '工厂监工' });
  I(48,124, '"钢水溅到衣服上，一辈子都洗不掉。"',
    { speaker: '钢铁工人' });
  I(62,124, '"化学厂出过事，没人愿意提。"',
    { speaker: '化学工人' });
  I(76,124, '"你有手有脚，怎么不去码头干活？"',
    { speaker: '工人' });
  I(88,124, '"工会今晚开会，能来吗？"',
    { speaker: '工会代表' });
  I(99,124, '"今天加班加薪三倍。"',
    { speaker: '工头' });
  I(112,124,'"机械厂在试新蒸汽机。"',
    { speaker: '工程师' });
  I(126,124,'"机械厂噪音大，习惯了就好。"',
    { speaker: '工人' });
  I(140,124,'"租房了，每月一金镑。"',
    { speaker: '房东', cost: { pence: 60 }, reward: { hp: +20, san: +5 } });

  // 码头
  I(12,136, '老渔夫递来一根烟。"今早的鱼能卖个好价。"',
    { speaker: '老渔夫', reward: { san: +5 } });
  I(32,136, '"船刚靠岸，要不要帮忙卸货？两金镑。"',
    { speaker: '码头工头', reward: { hp: -5, pence: +12 } });
  I(52,136, '"出海要看天意。今晚月亮挺亮。"',
    { speaker: '渔夫' });
  I(72,136, '"鳕鱼三便士一磅。要吗？"',
    { speaker: '鱼贩', cost: { pence: 4 }, reward: { hp: +8 } });
  I(74,136, '"虾子刚捞上来，还活的。"',
    { speaker: '虾贩', cost: { pence: 8 }, reward: { hp: +12 } });
  I(102,136,'"昨晚听见海里有奇怪的声音。"',
    { speaker: '老渔夫', reward: { san: -5 } });
  I(122,136,'"贵族包船周末就到。"',
    { speaker: '工头' });
  I(145,136,'"灯塔的光今晚要值班点亮。"',
    { speaker: '灯塔学徒' });
  I(154,136,'"我守这座灯塔三十二年了。海上的事，我多少知道一些。"',
    { speaker: '灯塔守卫', reward: { mp: +10, san: +5 } });
  I(10,138, '"叔叔，往哪走？"',
    { speaker: '码头小孩' });
  I(25,138, '"船舱漏了，要修。"',
    { speaker: '码头工人' });
  I(80,138, '"今天捕了一筐七鳃鳗。"',
    { speaker: '渔夫' });
  I(115,138,'"夜里的雾有时是白的，有时是青的。青的雾最不要碰。"',
    { speaker: '老工人', reward: { san: -3 } });

  // ---- 地标互动 ----
  I(11, 17, '走进圣赛琳娜大教堂，一缕月光似的清辉从彩窗洒下。',
    { reward: { san: +20, mp: +5 } });
  I(25, 12, '走进墓园。冷意从脚底升起。',
    { reward: { san: -5 } });
  I(39, 12, '抚摸冰冷的雕像底座，你听到极远处似乎有钟声回应。',
    { reward: { mp: +3, san: -2 } });
  I(155,134,'你绕灯塔一圈，海风把脸吹得生疼，但脑子格外清醒。',
    { reward: { hp: +5, mp: +5, san: +3 } });

  // =============================================================================
  // PATHWAY HOOKS — churches sell recipes, home brews potions, gate goes wild.
  // =============================================================================

  // ---- 永夜教会 (圣赛琳娜大教堂) — 占卜家 + 小丑配方
  e.push({
    type: 'shop', tx: 12, ty: 17, trigger: 'interact',
    title: '永夜教会 · 修士',
    items: [
      { id: 'recipe_seer_9' },
      { id: 'recipe_clown_9' },
      { id: 'mat_moon_wax', stock: 12 },
      { id: 'mat_silver_powder', stock: 8 },
      { id: 'misc_pray_charm', stock: 20 },
    ],
  });

  // ---- 风暴教会 (河与海教堂) — 水手 + 武者
  e.push({
    type: 'shop', tx: 52, ty: 17, trigger: 'interact',
    title: '风暴教会 · 牧师',
    items: [
      { id: 'recipe_sailor_9' },
      { id: 'recipe_warrior_9' },
      { id: 'mat_storm_grass', stock: 10 },
      { id: 'mat_salty_tide_salt', stock: 20 },
      { id: 'weapon_blessed_blade', stock: 1 },
    ],
  });

  // ---- 知识教会 (大学区南边新建小教堂) — 学徒
  e.push({
    type: 'shop', tx: 130, ty: 75, trigger: 'interact',
    title: '知识教会 · 守典人',
    items: [
      { id: 'recipe_apprentice_9' },
      { id: 'mat_ancient_paper', stock: 14 },
      { id: 'mat_ink_powder', stock: 16 },
      { id: 'mat_moonstone', stock: 6 },
    ],
  });
  // landmark
  D(130, 75, '【知识与智慧之神教会 · 守典阁】霍伊大学西侧的小教堂，外表朴素，藏书惊人。');

  // ---- 太阳教会 (金梧桐区) — 太阳信徒
  e.push({
    type: 'shop', tx: 55, ty: 45, trigger: 'interact',
    title: '太阳教会 · 司光者',
    items: [
      { id: 'recipe_sun_9' },
      { id: 'mat_holy_oil', stock: 5 },
      { id: 'mat_amber_powder', stock: 10 },
      { id: 'mat_sunflower_heart', stock: 8 },
    ],
  });
  D(55, 45, '【永恒燃烧的太阳教会 · 金梧桐礼拜堂】穹顶贴金，午后阳光从顶窗直射祭坛。');

  // ---- 杂货店 (北区咖啡馆改) — 廉价材料 + 食物
  e.push({
    type: 'shop', tx: 105, ty: 17, trigger: 'interact',
    title: '北区杂货店 · 老板娘',
    items: [
      { id: 'misc_bread', stock: 30 },
      { id: 'misc_coffee', stock: 30 },
      { id: 'misc_newspaper', stock: 10 },
      { id: 'mat_silver_powder', stock: 6 },
      { id: 'mat_thunder_copper', stock: 12 },
      { id: 'weapon_dagger', stock: 2 },
    ],
  });

  // ---- 金梧桐珠宝商 — 高端材料 + 武器
  e.push({
    type: 'shop', tx: 37, ty: 39, trigger: 'interact',
    title: '金梧桐珠宝商',
    items: [
      { id: 'mat_gold_powder', stock: 6 },
      { id: 'mat_amber_powder', stock: 6 },
      { id: 'weapon_walking_stick', stock: 2 },
    ],
  });

  // ---- 下街黑市 — 稀有材料 + 左轮
  e.push({
    type: 'shop', tx: 78, ty: 100, trigger: 'interact',
    title: '下街黑市 · 老麦肯',
    items: [
      { id: 'mat_seer_finger', stock: 3 },
      { id: 'mat_butterfly_dust', stock: 5 },
      { id: 'mat_seaking_blood', stock: 4 },
      { id: 'mat_holy_oil', stock: 2 },
      { id: 'weapon_revolver', stock: 1 },
    ],
  });
  D(78, 100, '【下街 · 老麦肯黑市】门口挂着"修鞋"招牌，进门以后就是另一番天地。');

  // ---- 工人 (南区) — 钢血结晶
  e.push({
    type: 'shop', tx: 30, ty: 120, trigger: 'interact',
    title: '南区铁匠铺',
    items: [
      { id: 'mat_steel_blood', stock: 4 },
      { id: 'mat_thunder_copper', stock: 12 },
      { id: 'weapon_dagger', stock: 3 },
    ],
  });
  // ---- 老渔工 (码头) — 海皇之血
  e.push({
    type: 'shop', tx: 100, ty: 137, trigger: 'interact',
    title: '码头老渔工',
    items: [
      { id: 'mat_seaking_blood', stock: 3 },
      { id: 'mat_salty_tide_salt', stock: 30 },
    ],
  });

  // ---- 自家公寓 (戴利大街) — 床 + 酿药桌 + 牌子
  D(96, 17, '【戴利大街 · 你的公寓】二楼单间。租来的，钥匙在你口袋里。');
  e.push({ type: 'sleep', tx: 95, ty: 17, trigger: 'interact' });
  e.push({ type: 'brew',  tx: 97, ty: 17, trigger: 'interact' });

  // ---- 北门 (城外) — transition to wilderness
  D(3, 4, '【北门望楼】值班的卫兵向你点头。门外是廷根森林——夜里有非寻常事物出没。');
  e.push({
    type: 'transition', tx: 3, ty: 4, trigger: 'interact',
    target: { map: 'wilderness', exit: 'south_gate' },
  });

  return e;
}

await writeFile('./assets/maps/tingen.json', JSON.stringify(map, null, 2) + '\n');
console.log(`generated ${W}x${H} tiles (${W * 8}x${H * 8} px) -> assets/maps/tingen.json`);
console.log(`  decorations=${map.decorations.length} events=${map.events.length}`);
