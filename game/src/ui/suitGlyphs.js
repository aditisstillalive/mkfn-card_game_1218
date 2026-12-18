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

// The picture in each card's medallion, drawn in the suit's own colours (classes k/d/g/w/s in cards.css):
// Ember a brazier throwing sparks, Tide a sail under the moon, Thorn a rose on its briar, Crown a crown
// on its cushion before the throne.
const SCENES = {
  ember: '<circle class="g" cx="50" cy="44" r="32"/><path class="k" d="M50 8C64 27 75 40 68 56C65 64 35 64 32 56C27 42 40 34 42 21C46 32 50 34 53 30C56 24 53 15 50 8Z"/>'
    + '<path class="w" d="M50 31C57 41 60 50 56 57C53 61 47 61 44 57C41 50 46 42 50 31Z"/><path class="d" d="M22 57H78L69 74H31Z"/>'
    + '<path class="s" d="M38 74L30 94M62 74L70 94M50 74V96"/><circle class="k" cx="24" cy="30" r="2.6"/><circle class="k" cx="77" cy="20" r="2"/><circle class="k" cx="74" cy="40" r="2.6"/>',
  tide: '<circle class="w" cx="72" cy="26" r="12"/><path class="k" d="M41 60V20L64 58Z"/><path class="g" d="M38 60V30L24 58Z"/>'
    + '<path class="d" d="M20 61H70L62 70H28Z"/><path class="k" d="M0 66Q12 57 25 66T50 66T75 66T100 66V100H0Z"/>'
    + '<path class="d" d="M0 81Q12 73 25 81T50 81T75 81T100 81V100H0Z"/>',
  thorn: '<path class="s" d="M50 100V48M8 100C22 82 12 62 28 50M92 100C78 82 88 62 72 50"/>'
    + '<path class="d" d="M50 88l-10-4 10-2zM50 72l10-4-10-2zM22 78l-8-2 6-5zM79 74l8-2-6-5z"/>'
    + '<path class="k" d="M50 80C40 71 29 73 22 80C31 86 42 86 50 80ZM50 64C60 56 71 58 78 64C70 70 59 70 50 64Z"/>'
    + '<circle class="k" cx="50" cy="33" r="17"/><path class="s" d="M50 24c9 2 9 14 0 15c-7 0-7-8 0-8"/>',
  crown: '<path class="d" d="M28 64V24Q50 4 72 24V64Z"/><ellipse class="g" cx="50" cy="64" rx="32" ry="8"/>'
    + '<path class="k" d="M24 58L21 30L37 43L50 20L63 43L79 30L76 58Z"/><circle class="w" cx="50" cy="47" r="4.5"/>'
    + '<circle class="w" cx="35" cy="51" r="2.8"/><circle class="w" cx="65" cy="51" r="2.8"/><path class="d" d="M14 78H86V88H14Z"/><path class="k" d="M4 88H96V100H4Z"/>',
};

export function suitScene(suitId) {
  return `<svg class="scene" viewBox="0 0 100 100" aria-hidden="true">${SCENES[suitId]}</svg>`;
}

export function suitSvg(suitId, size, { emblem = true, stroke = true } = {}) {
  const suit = SUITS[suitId];
  const s = suit.shape;
  const edge = stroke ? ` stroke="${suit.deep}" stroke-width="5" stroke-linejoin="round"` : '';
  const inner = emblem ? `<g fill="${suit.glow}" stroke="${suit.glow}" opacity=".9">${EMBLEMS[s]}</g>` : '';
  return `<svg class="glyph glyph-${s}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="${suit.name}">`
    + `<g fill="${suit.color}"${edge}>${OUTLINES[s]}</g>${inner}</svg>`;
}
