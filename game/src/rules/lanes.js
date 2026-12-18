// Lane resolution: effective values, the winner, damage, suit powers and the defection.
// Pure functions over plain data, shared by the table, the forecast and the rival's planner.

import { EMBER_BONUS, THORN_STING, CROWN_AURA } from './suits.js';

// lanes: [{ terrain, cards: [cardOfSide0|null, cardOfSide1|null] }]
export function effectiveValue(lanes, laneIndex, side) {
  const lane = lanes[laneIndex];
  const card = lane.cards[side];
  if (!card) return 0;
  let value = card.value;
  const boost = lane.terrain.suitBoost;
  if (boost && card.suit === boost.suit) value += boost.by;
  for (const n of [laneIndex - 1, laneIndex + 1]) {
    const neighbour = lanes[n]?.cards[side];
    if (neighbour && neighbour.suit === 'crown') value += CROWN_AURA;
  }
  return value;
}

export function resolveLane(lanes, laneIndex) {
  const lane = lanes[laneIndex];
  const values = [effectiveValue(lanes, laneIndex, 0), effectiveValue(lanes, laneIndex, 1)];
  const result = {
    lane: laneIndex, values, winner: -1, margin: 0,
    damage: [0, 0], notes: [], defects: false, exiled: false,
  };
  if (values[0] === values[1]) {
    result.exiled = true;
    result.notes.push('tie: both exiled');
    return result;
  }
  const highSide = values[0] > values[1] ? 0 : 1;
  const winner = lane.terrain.lowWins ? 1 - highSide : highSide;
  const loser = 1 - winner;
  const win = lane.cards[winner];
  const lose = lane.cards[loser];
  result.winner = winner;
  result.margin = Math.abs(values[0] - values[1]);

  let hit = result.margin;
  if (win && win.suit === 'ember') { hit += EMBER_BONUS; result.notes.push(`Ember +${EMBER_BONUS}`); }
  if (lane.terrain.damageMul) { hit *= lane.terrain.damageMul; result.notes.push(`Crown Hill ×${lane.terrain.damageMul}`); }
  if (lose && lose.suit === 'tide') { hit = Math.floor(hit / 2); result.notes.push('Tide halves'); }
  result.damage[loser] += hit;
  if (lose && lose.suit === 'thorn') { result.damage[winner] += THORN_STING; result.notes.push(`Thorn stings ${THORN_STING}`); }

  result.defects = Boolean(win) && !lane.terrain.noDefect;
  if (!result.defects && win) result.notes.push('Sanctuary: no defection');
  return result;
}

// What would happen in this lane if `side` put `card` there, everything else unchanged.
export function forecastLane(lanes, laneIndex, side, card) {
  const trial = lanes.map((l) => ({ terrain: l.terrain, cards: [...l.cards] }));
  trial[laneIndex].cards[side] = card;
  return resolveLane(trial, laneIndex);
}
