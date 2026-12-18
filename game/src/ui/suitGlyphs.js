// Suit glyphs as inline SVG: Ember triangle, Tide circle, Thorn diamond, Crown star.
// Shape alone tells the suits apart, colour confirms it.

import { SUITS } from '../rules/suits.js';

const OUTLINES = {
  triangle: '<path d="M50 6 L95 90 L5 90 Z"/>',
  circle: '<circle cx="50" cy="50" r="44"/>',
  diamond: '<path d="M50 3 L93 50 L50 97 L7 50 Z"/>',
  star: '<path d="M50 4 L62 37 L97 38 L69 59 L79 94 L50 73 L21 94 L31 59 L3 38 L38 37 Z"/>',
};

// A small emblem inside each shape: a flame lick, a wave, a leaf vein, a crown.
const EMBLEMS = {
  triangle: '<path d="M50 34 C60 48 66 58 60 70 C57 77 43 77 40 70 C36 61 44 56 46 48 C49 55 52 56 54 52 C56 46 52 40 50 34 Z"/>',
  circle: '<path d="M18 52 C28 40 38 40 48 52 C58 64 68 64 82 52 L82 62 C68 74 58 74 48 62 C38 50 28 50 18 62 Z"/>',
  diamond: '<path d="M50 20 C64 34 66 58 50 80 C34 58 36 34 50 20 Z M50 26 L50 76" stroke-width="3"/>',
  star: '<path d="M34 60 L36 44 L43 52 L50 40 L57 52 L64 44 L66 60 Z"/>',
};

export function suitSvg(suitId, size, { emblem = true, stroke = true } = {}) {
  const suit = SUITS[suitId];
  const s = suit.shape;
  const edge = stroke ? ` stroke="${suit.deep}" stroke-width="5" stroke-linejoin="round"` : '';
  const inner = emblem ? `<g fill="${suit.glow}" stroke="${suit.glow}" opacity=".9">${EMBLEMS[s]}</g>` : '';
  return `<svg class="glyph glyph-${s}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="${suit.name}">`
    + `<g fill="${suit.color}"${edge}>${OUTLINES[s]}</g>${inner}</svg>`;
}
