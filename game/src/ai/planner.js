// The rival's move planner: scores every (card, lane) placement with the rival's weights.
// A lane whose opposing card is visible is forecast exactly; a hidden or empty one is
// averaged over the cards the planner believes its opponent might hold.

import { legalPlacements } from '../rules/match.js';
import { forecastLane } from '../rules/lanes.js';

const GUESS_VALUES = [2, 4, 6, 8, 9];
const GUESS_SUITS = ['ember', 'tide', 'thorn', 'crown'];

// The cards the planner imagines in an empty or fogged lane: known defectors from the opponent's
// hand (cards that started on the planner's side are face-up to it) plus a spread of guesses.
function imaginedOpponents(m, side) {
  const foe = 1 - side;
  const known = m.sides[foe].hand.filter((c) => c.origin === side);
  const guesses = [];
  GUESS_VALUES.forEach((value, i) => guesses.push({ id: `guess-${i}`, suit: GUESS_SUITS[i % 4], value, origin: foe }));
  return [...known, ...known, ...guesses];
}

function cardWorth(card) {
  return card.value + (card.suit === 'crown' ? 1.5 : 0) + (card.suit === 'ember' ? 0.5 : 0);
}

// Score one lane outcome from `side`'s point of view.
function scoreOutcome(r, side, mine, theirs, w) {
  const foe = 1 - side;
  let score = w.greed * r.damage[foe] - w.guard * r.damage[side];
  if (r.winner === side && r.defects) score -= w.gift * Math.max(0, cardWorth(mine) - 4) * 0.7;
  if (r.winner === side && r.banished) score -= w.gift * Math.max(0, cardWorth(mine) - 3) * 0.5;
  if (r.winner === foe && r.defects && theirs) score += (0.3 + w.steal) * Math.max(0, cardWorth(theirs) - 4) * 0.6;
  if (r.exiled) score -= 0.25 * (cardWorth(mine) - (theirs ? cardWorth(theirs) : 0));
  return score;
}

export function scorePlacement(m, side, card, lane, w) {
  const foe = 1 - side;
  const theirs = m.lanes[lane].cards[foe];
  const visible = theirs && (!m.lanes[lane].terrain.hidden || m.mods?.[side]?.seeFog);
  let score;
  let forecast = null;
  if (visible) {
    forecast = forecastLane(m.lanes, lane, side, card, m.mods);
    score = scoreOutcome(forecast, side, card, theirs, w);
  } else {
    const pool = imaginedOpponents(m, side);
    score = 0;
    for (const guess of pool) {
      const trial = m.lanes.map((l) => ({ terrain: l.terrain, cards: [...l.cards] }));
      trial[lane].cards[foe] = guess;
      score += scoreOutcome(forecastLane(trial, lane, side, card, m.mods), side, card, guess, w);
    }
    score /= pool.length;
  }
  // Hoarders keep high cards back for lanes they can see.
  if (!visible) score -= w.hoard * card.value * 0.25;
  // A favoured suit pulls toward a Triad.
  if (w.suit && card.suit === w.suit) score += 0.8;
  const sameSuit = m.lanes.filter((l) => l.cards[side]?.suit === card.suit).length;
  score += sameSuit * 0.6;
  return { score, forecast, visible };
}

export function chooseMove(m, side, rival, rng) {
  const handById = new Map(m.sides[side].hand.map((c) => [c.id, c]));
  let best = null;
  for (const move of legalPlacements(m, side)) {
    const card = handById.get(move.cardId);
    const scored = scorePlacement(m, side, card, move.lane, rival);
    const noisy = scored.score + (rng.next() - 0.5) * rival.temper;
    if (!best || noisy > best.noisy) best = { ...move, card, noisy, ...scored };
  }
  return best;
}

// A neutral advisor for the player's hint key: the same planner with even weights.
export const ADVISOR = { greed: 1.1, guard: 1.0, gift: 0.9, steal: 0.5, hoard: 0.3, suit: null, temper: 0 };
