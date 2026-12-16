// The site's colours: white paper and real Risograph ink colours (Bright Red,
// Medium Blue, Sunflower, Green). Each section names a tone (data-tone); the
// WebGL scene and the CSS variables fade to its palette as you scroll.
//   bg:   page background (WebGL clear colour); white, or a light ink tint
//   a:    the section's ink, used flat for fills, buttons and particles
//   text: the ink as text on bg (red, green and sunflower are too light to
//         read at small sizes, so they get a deeper shade of the same ink)
//   on:   text colour on a solid `a` fill
//   dot:  the main particle colour
// No gradients and no glows: every colour is used flat.

export const INK = '#1d1d1b';
export const WHITE = '#ffffff';
export const RED = '#f15060';
export const BLUE = '#3255a4';
export const SUN = '#ffb511';
export const GREEN = '#00a95c';

export const PALETTES = {
  red: { bg: WHITE, a: RED, text: '#c8303f', on: INK, dot: INK, tone: 'red' },
  blue: { bg: WHITE, a: BLUE, text: BLUE, on: WHITE, dot: INK, tone: 'blue' },
  green: { bg: WHITE, a: GREEN, text: '#00804a', on: INK, dot: INK, tone: 'green' },
  // Tinted sections: a very light wash of the ink behind the whole section.
  sun: { bg: '#fff5de', a: SUN, text: '#9a5b00', on: INK, dot: INK, tone: 'sun' },
  sky: { bg: '#eef2fa', a: BLUE, text: BLUE, on: WHITE, dot: INK, tone: 'sky' },
  // A solid block of blue with white type (Contact, the next case file).
  stamp: { bg: BLUE, a: SUN, text: SUN, on: INK, dot: WHITE, tone: 'stamp' },
};

export const DEFAULT_PALETTE = 'red';

export const paletteOf = (key) => PALETTES[key] || PALETTES[DEFAULT_PALETTE];
