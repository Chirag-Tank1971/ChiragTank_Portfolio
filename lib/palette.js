// The site's three colours, taken from the records it is about: ink, aged
// paper, and the red of an official seal. Each section names a tone
// (data-tone); the WebGL scene and the CSS variables fade to its palette.
//   bg:  page background (WebGL clear colour)
//   a:   the accent (seal red, or ink on the red sections)
//   dot: the main particle colour
// No gradients: every colour is used flat.

export const INK = '#15130f';
export const PAPER = '#efe8d8';
export const STAMP = '#d8401f';

export const PALETTES = {
  ink: { bg: INK, a: STAMP, dot: PAPER, tone: 'ink' },
  paper: { bg: PAPER, a: '#c23519', dot: INK, tone: 'paper' },
  stamp: { bg: STAMP, a: INK, dot: PAPER, tone: 'stamp' },
};

export const DEFAULT_PALETTE = 'ink';

export const paletteOf = (key) => PALETTES[key] || PALETTES[DEFAULT_PALETTE];
