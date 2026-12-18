// The match state machine: rounds, drawing, placing, lane-by-lane resolution, defection and the end.
// Side 0 is the player, side 1 the rival. No DOM here: the table only reads this state.

import { createRng, shuffleInPlace } from '../core/rng.js';
import { dealOpeningDecks } from './deck.js';
import { drawTerrains } from './terrains.js';
import { resolveLane } from './lanes.js';
import { detectCombos, TRIAD_BONUS } from './combos.js';

export const START_LIFE = 30;
export const HAND_SIZE = 5;
export const LANE_COUNT = 3;
export const FATIGUE_DAMAGE = 3;

function newSide() {
  return {
    life: START_LIFE, deck: [], hand: [], discard: [], extraDraw: 0,
    stats: { dealt: 0, taken: 0, lanesWon: 0, gaveAway: 0, tookIn: 0, combos: 0, biggestHit: 0, exiled: 0 },
  };
}

// mods: [your boons combined, the rival's edict] (rules/mods.js).
export function createMatch({ seed = 1, rivalId = 0, rivalLife = START_LIFE, mods = [{}, {}] } = {}) {
  const rng = createRng(seed);
  const sides = [newSide(), newSide()];
  sides[0].life = START_LIFE + (mods[0].lifeBonus ?? 0);
  sides[1].life = rivalLife + (mods[1].lifeBonus ?? 0);
  const decks = dealOpeningDecks(rng);
  sides[0].deck = decks[0];
  sides[1].deck = decks[1];
  return {
    seed, rng, rivalId, sides, mods,
    maxLife: [sides[0].life, sides[1].life],
    round: 0, leader: 1, turn: 0, phase: 'ready',
    lanes: [], results: [], combos: [[], []], exiled: [],
    events: [], history: [{ round: 0, life: [sides[0].life, sides[1].life] }],
    winner: -1,
  };
}

function emit(m, type, data) {
  const event = { type, round: m.round, ...data };
  m.events.push(event);
  return event;
}

export function drawCard(m, side) {
  const s = m.sides[side];
  if (s.deck.length === 0 && s.discard.length > 0) {
    s.deck = shuffleInPlace(s.discard.splice(0), m.rng);
    emit(m, 'reshuffle', { side, count: s.deck.length });
  }
  const card = s.deck.pop();
  if (card) s.hand.push(card);
  return card ?? null;
}

export function startRound(m) {
  m.round += 1;
  m.leader = 1 - m.leader;
  m.turn = m.leader;
  m.phase = 'place';
  m.results = [];
  m.combos = [[], []];
  m.lanes = drawTerrains(m.rng, LANE_COUNT).map((terrain) => ({ terrain, cards: [null, null] }));
  const drawn = [[], []];
  for (const side of [0, 1]) {
    const s = m.sides[side];
    const target = Math.max(3, HAND_SIZE + s.extraDraw + (m.mods[side].handPlus ?? 0));
    s.extraDraw = 0;
    while (s.hand.length < target) {
      const card = drawCard(m, side);
      if (!card) break;
      drawn[side].push(card);
    }
    if (s.hand.length === 0) {
      s.life -= FATIGUE_DAMAGE;
      emit(m, 'fatigue', { side, damage: FATIGUE_DAMAGE });
    }
  }
  emit(m, 'round', { leader: m.leader, terrains: m.lanes.map((l) => l.terrain.id), drawn });
  // Fatigue can be lethal; a leader with nothing to place is skipped (both empty: straight to resolve).
  if (endIfLethal(m)) m.history.push({ round: m.round, life: [m.sides[0].life, m.sides[1].life] });
  else if (!needsToPlace(m, m.turn)) passTurn(m, m.turn);
  return drawn;
}

export function openLanes(m, side) {
  return m.lanes.map((lane, i) => (lane.cards[side] ? -1 : i)).filter((i) => i >= 0);
}

export function needsToPlace(m, side) {
  return m.sides[side].hand.length > 0 && openLanes(m, side).length > 0;
}

export function legalPlacements(m, side) {
  const moves = [];
  for (const card of m.sides[side].hand) {
    for (const lane of openLanes(m, side)) moves.push({ cardId: card.id, lane });
  }
  return moves;
}

export function place(m, side, cardId, laneIndex) {
  if (m.phase !== 'place' || m.turn !== side) throw new Error(`not side ${side}'s turn`);
  const s = m.sides[side];
  const at = s.hand.findIndex((c) => c.id === cardId);
  if (at < 0 || m.lanes[laneIndex].cards[side]) throw new Error('illegal placement');
  const [card] = s.hand.splice(at, 1);
  m.lanes[laneIndex].cards[side] = card;
  emit(m, 'place', { side, cardId, lane: laneIndex, hidden: Boolean(m.lanes[laneIndex].terrain.hidden) });
  passTurn(m, side);
  return card;
}

// Hand the turn on from `side`: to the other side if it can still place, else to resolution once
// neither can. Also used when a side starts its turn with nothing to place, so it is skipped.
export function passTurn(m, side) {
  if (needsToPlace(m, 1 - side)) m.turn = 1 - side;
  else if (!needsToPlace(m, side)) {
    m.phase = 'resolve';
    beginResolve(m);
  }
}

// A side at 0 life ends the match (both at once: the higher life wins, the round's leader on a level).
function endIfLethal(m) {
  const [a, b] = [m.sides[0].life, m.sides[1].life];
  if (a > 0 && b > 0) return false;
  m.winner = a === b ? m.leader : (a > b ? 0 : 1);
  m.phase = 'over';
  emit(m, 'over', { winner: m.winner });
  return true;
}

function beginResolve(m) {
  m.combos = [0, 1].map((side) => detectCombos(m.lanes.map((l) => l.cards[side])));
}

// Resolve one lane, apply its damage and move its cards. Returns the lane result.
export function resolveLaneStep(m, laneIndex) {
  const lane = m.lanes[laneIndex];
  const r = resolveLane(m.lanes, laneIndex, m.mods);
  m.results[laneIndex] = r;
  for (const side of [0, 1]) {
    m.sides[side].life += r.heal[side] - r.damage[side];
    m.sides[side].stats.taken += r.damage[side];
    m.sides[1 - side].stats.dealt += r.damage[side];
    m.sides[1 - side].stats.biggestHit = Math.max(m.sides[1 - side].stats.biggestHit, r.damage[side]);
  }
  for (const side of [0, 1]) {
    const card = lane.cards[side];
    if (!card) continue;
    if (r.exiled || (r.banished && side === r.winner)) {
      m.exiled.push(card);
      m.sides[side].stats.exiled += 1;
    } else if (side === r.winner && r.defects) {
      // The turncoat is shuffled into the loser's draw pile at a random depth.
      card.defections += 1;
      const deck = m.sides[1 - side].deck;
      deck.splice(Math.floor(m.rng.next() * (deck.length + 1)), 0, card);
      m.sides[side].stats.gaveAway += 1;
      m.sides[1 - side].stats.tookIn += 1;
    } else {
      m.sides[side].discard.push(card);
    }
  }
  if (r.winner >= 0) m.sides[r.winner].stats.lanesWon += 1;
  emit(m, 'lane', { lane: laneIndex, result: r, cards: [lane.cards[0]?.id ?? null, lane.cards[1]?.id ?? null] });
  return r;
}

// After all lanes: combos land, then the round's end is checked.
export function finishRound(m) {
  for (const side of [0, 1]) {
    for (const combo of m.combos[side]) {
      m.sides[side].stats.combos += 1;
      if (combo.id === 'triad') {
        m.sides[1 - side].life -= TRIAD_BONUS;
        m.sides[1 - side].stats.taken += TRIAD_BONUS;
        m.sides[side].stats.dealt += TRIAD_BONUS;
      }
      if (combo.id === 'run') m.sides[side].extraDraw = 1;
      emit(m, 'combo', { side, combo: combo.id });
    }
  }
  // The lanes keep their cards for the table to show until startRound draws new terrains.
  m.history.push({ round: m.round, life: [m.sides[0].life, m.sides[1].life] });
  if (!endIfLethal(m)) m.phase = 'ready';
  return m.phase;
}

// Run the whole round's resolution at once (used by the planner's lookahead and the screenshot scenes).
export function resolveRound(m) {
  if (m.phase !== 'resolve') return [];
  const results = m.lanes.map((_, i) => resolveLaneStep(m, i));
  finishRound(m);
  return results;
}

// Every card the side can see belongs to: where each card of the match sits right now.
export function cardZones(m) {
  const zones = new Map();
  m.sides.forEach((s, side) => {
    s.deck.forEach((c, i) => zones.set(c.id, { card: c, zone: 'deck', side, index: i }));
    s.discard.forEach((c, i) => zones.set(c.id, { card: c, zone: 'discard', side, index: i }));
    s.hand.forEach((c, i) => zones.set(c.id, { card: c, zone: 'hand', side, index: i, count: s.hand.length }));
  });
  // A resolved lane's cards stay in m.lanes (Crown auras still count for later lanes) and already sit
  // in their new piles. Until the next deal the table keeps showing the cards that went to a discard
  // in the lane they fought in; a defector or an exiled card is drawn where it went.
  m.lanes.forEach((lane, li) => lane.cards.forEach((c, side) => {
    if (!c) return;
    const r = m.results[li];
    if (!r) zones.set(c.id, { card: c, zone: 'lane', side, lane: li, index: 0 });
    else if (!r.exiled && !((r.defects || r.banished) && side === r.winner)) zones.set(c.id, { card: c, zone: 'lane', side, lane: li, index: 0, resolved: true });
  }));
  m.exiled.forEach((c, i) => zones.set(c.id, { card: c, zone: 'exile', side: -1, index: i }));
  return zones;
}
