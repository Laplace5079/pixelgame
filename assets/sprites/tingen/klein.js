// Klein Moretti — 16x16 idle. Copper-red hair, no hat (just-graduated student
// look from early Vol. 1), pale waistcoat under dark jacket, no top hat yet.
// Anchored to the same feet position as the hero (cols ~3-12, feet rows 13-15).
const _ = -1;

export const KLEIN = [
  [_, _, _, _, _, _, 9, 9, 9, 9, _, _, _, _, _, _], //  0  hair top (orange)
  [_, _, _, _, _, 9, 9, 9, 9, 9, 9, _, _, _, _, _], //  1
  [_, _, _, _, _, 9, 9, 4, 4, 9, 9, _, _, _, _, _], //  2  hair sides w/ darker shade
  [_, _, _, _, _, 9,15,15,15,15, 9, _, _, _, _, _], //  3  forehead
  [_, _, _, _, _, _,15, 0,15, 0,15, _, _, _, _, _], //  4  eyes
  [_, _, _, _, _, _,15,15,15,15,15, _, _, _, _, _], //  5
  [_, _, _, _, _, _,15,15,15,15,15, _, _, _, _, _], //  6  cheeks
  [_, _, _, _, _, _, _,15, 8,15, _, _, _, _, _, _], //  7  chin + tie tip (red)
  [_, _, _, _, 0, 7, 7, 5, 5, 7, 7, 0, _, _, _, _], //  8  collar
  [_, _, _, _, 0, 5, 5, 7, 7, 5, 5, 0, _, _, _, _], //  9  waistcoat over shirt
  [_, _, _, _, 0, 0, 5, 7, 7, 5, 0, 0, _, _, _, _], // 10  jacket open
  [_, _, _, _, 0, 0, 0, 5, 5, 0, 0, 0, _, _, _, _], // 11
  [_, _, _, _, 0, 0, 0, 0, 0, 0, 0, 0, _, _, _, _], // 12  jacket bottom
  [_, _, _, _, _, 5, 5, _, _, 5, 5, _, _, _, _, _], // 13  trousers
  [_, _, _, _, _, 5, 5, _, _, 5, 5, _, _, _, _, _], // 14
  [_, _, _, _, _, 0, 0, _, _, 0, 0, _, _, _, _, _], // 15  boots
];
