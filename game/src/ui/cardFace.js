// One card's DOM: a front (value, suit glyph, power line, origin crest) and a back, on a flipping inner.

import { SUITS } from '../rules/suits.js';
import { suitSvg, suitScene } from './suitGlyphs.js';

const SHORT_POWER = {
  ember: 'WIN +2',
  tide: 'LOSE ½',
  thorn: 'LOSE: STING 2',
  crown: 'AURA +1 ⟷',
};

export function createCardElement(card) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = `card suit-${card.suit}`;
  el.dataset.id = card.id;
  el.style.setProperty('--suit', suit.color);
  el.style.setProperty('--suit-deep', suit.deep);
  el.style.setProperty('--suit-glow', suit.glow);
  el.innerHTML = `
    <div class="card-inner">
      <div class="face front">
        <div class="corner tl"><b>${card.value}</b>${suitSvg(card.suit, 22, { emblem: false })}</div>
        <div class="corner br"><b>${card.value}</b></div>
        <div class="art">${suitScene(card.suit)}</div>
        <div class="heart">${suitSvg(card.suit, 32)}</div>
        <div class="power">${SHORT_POWER[card.suit]}</div>
        <div class="crest crest-${card.origin === 0 ? 'you' : 'rival'}"><i></i><span class="turn">⇄</span></div>
      </div>
      <div class="face back"><div class="back-art"><span>T</span></div></div>
    </div>
    <div class="fog-veil">FOG</div>`;
  return el;
}

// Badges that change during play: whether it sits with the side it did not start on.
export function updateCardMarks(el, card, holderSide) {
  const turned = holderSide >= 0 && holderSide !== card.origin;
  el.classList.toggle('defector', turned);
  el.classList.toggle('origin-you', card.origin === 0);
  el.classList.toggle('origin-rival', card.origin === 1);
}
