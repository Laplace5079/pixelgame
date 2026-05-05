// PICO-8 16-color palette — classic, balanced, well-tested for pixel art.
// Stored both as hex (for inspection) and as packed Uint32 (for fast blit).
const HEX = [
  '#000000', // 0  black
  '#1D2B53', // 1  dark blue
  '#7E2553', // 2  dark purple
  '#008751', // 3  dark green
  '#AB5236', // 4  brown
  '#5F574F', // 5  dark grey
  '#C2C3C7', // 6  light grey
  '#FFF1E8', // 7  white
  '#FF004D', // 8  red
  '#FFA300', // 9  orange
  '#FFEC27', // 10 yellow
  '#00E436', // 11 green
  '#29ADFF', // 12 blue
  '#83769C', // 13 lavender
  '#FF77A8', // 14 pink
  '#FFCCAA', // 15 light peach
];

// Canvas ImageData stores RGBA bytes; on little-endian systems a Uint32 view
// reads them as 0xAABBGGRR. We pre-pack (alpha=0xFF) so blits are one store.
function pack(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return ((0xFF << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export const PALETTE = HEX.map(pack);
export const PALETTE_HEX = HEX;
