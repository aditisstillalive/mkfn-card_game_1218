// The 40-card pool and the opening deal. A card remembers its origin for the whole match:
// when it defects, its crest still shows whose side it started on.

import { SUIT_ORDER } from './suits.js';
import { shuffleInPlace } from '../core/rng.js';

export const VALUES_PER_SUIT = 10;
export const POOL_SIZE = SUIT_ORDER.length * VALUES_PER_SUIT;

export function buildPool() {
  const pool = [];
  for (const suit of SUIT_ORDER) {
    for (let value = 1; value <= VALUES_PER_SUIT; value++) {
      pool.push({ id: `${suit}-${value}`, suit, value, origin: -1, defections: 0 });
    }
  }
  return pool;
}

// Split the pool so both sides get 5 cards of each suit, one from each pair (1|10, 2|9 ...),
// so no side is dealt all the high cards of a suit.
export function dealOpeningDecks(rng) {
  const pool = buildPool();
  const decks = [[], []];
  for (const suit of SUIT_ORDER) {
    const run = pool.filter((card) => card.suit === suit);
    // Pairs that sum to 11 (1+10, 2+9 ...) are split one to each side.
    const pairs = [];
    for (let v = 1; v <= VALUES_PER_SUIT / 2; v++) pairs.push([run[v - 1], run[VALUES_PER_SUIT - v]]);
    for (const [a, b] of pairs) {
      const flip = rng.next() < 0.5;
      decks[flip ? 0 : 1].push(a);
      decks[flip ? 1 : 0].push(b);
    }
  }
  decks.forEach((deck, side) => {
    deck.forEach((card) => { card.origin = side; });
    shuffleInPlace(deck, rng);
  });
  return decks;
}
