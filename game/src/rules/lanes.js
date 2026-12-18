// Lane resolution: effective values, the winner, damage, suit powers and the defection.
// Pure functions over plain data, shared by the table, the forecast and the rival's planner.
// `mods` is [player modifiers, rival modifiers] from rules/mods.js (edicts and boons).

import { EMBER_BONUS, THORN_STING, CROWN_AURA } from './suits.js';

export const NO_MODS = [{}, {}];

// lanes: [{ terrain, cards: [cardOfSide0|null, cardOfSide1|null] }]
export function effectiveValue(lanes, laneIndex, side, mods = NO_MODS) {
  const lane = lanes[laneIndex];
  const card = lane.cards[side];
  if (!card) return 0;
  const my = mods[side];
  let value = card.value;
  const boost = lane.terrain.suitBoost;
  if (boost && card.suit === boost.suit) value += boost.by;
  for (const n of [laneIndex - 1, laneIndex + 1]) {
    const neighbour = lanes[n]?.cards[side];
    if (neighbour && neighbour.suit === 'crown') value += CROWN_AURA + (my.crownAura ?? 0);
  }
  value += my.laneBonus?.[laneIndex] ?? 0;
  if (lane.terrain.hidden) value += my.fogBonus ?? 0;
  if (my.turncoatBonus && card.origin !== side) value += my.turncoatBonus;
  value += my.suitPlus?.[card.suit] ?? 0;
  if (lane.terrain.cap) value = Math.min(value, lane.terrain.cap);
  return value;
}

export function resolveLane(lanes, laneIndex, mods = NO_MODS) {
  const lane = lanes[laneIndex];
  const values = [effectiveValue(lanes, laneIndex, 0, mods), effectiveValue(lanes, laneIndex, 1, mods)];
  const result = {
    lane: laneIndex, values, winner: -1, margin: 0,
    damage: [0, 0], heal: [0, 0], notes: [], defects: false, exiled: false,
  };
  const present = [0, 1].filter((s) => lane.cards[s]);
  let winner;
  if (present.length === 0) {
    // Nobody played here: no contest, nothing moves.
    result.notes.push('no contest');
    return result;
  }
  if (present.length === 1) {
    // An empty slot never beats a played card, whatever the terrain.
    winner = present[0];
  } else if (values[0] === values[1]) {
    // A tie is taken only when exactly one side holds a tie-winning rule; otherwise both burn.
    const takers = [0, 1].filter((s) => mods[s].winsTies);
    if (takers.length !== 1) {
      result.exiled = true;
      result.notes.push('tie: both exiled');
      for (const s of [0, 1]) if (mods[s].tieHeal) result.heal[s] = mods[s].tieHeal;
      return result;
    }
    winner = takers[0];
    result.notes.push(`${winner === 0 ? 'Coin Weigher' : 'Exact Change'} takes the tie`);
  } else {
    const highSide = values[0] > values[1] ? 0 : 1;
    winner = lane.terrain.lowWins ? 1 - highSide : highSide;
  }
  const loser = 1 - winner;
  const win = lane.cards[winner];
  const lose = lane.cards[loser];
  result.winner = winner;
  result.margin = Math.abs(values[0] - values[1]);

  let hit = result.margin;
  if (win && win.suit === 'ember') {
    const bonus = EMBER_BONUS + (mods[winner].emberPlus ?? 0);
    hit += bonus;
    result.notes.push(`Ember +${bonus}`);
  }
  if (mods[winner].winPlus) hit += mods[winner].winPlus;
  if (lane.terrain.damagePlus) { hit += lane.terrain.damagePlus; result.notes.push(`Gallows +${lane.terrain.damagePlus}`); }
  if (lane.terrain.damageMul) { hit *= lane.terrain.damageMul; result.notes.push(`Crown Hill ×${lane.terrain.damageMul}`); }
  if (lose && lose.suit === 'tide') {
    const div = mods[loser].tideDiv ?? 2;
    hit = Math.floor(hit / div);
    result.notes.push(div === 2 ? 'Tide halves' : `Tide ÷${div}`);
  }
  result.damage[loser] += hit;
  if (lose && lose.suit === 'thorn') {
    const sting = (THORN_STING + (mods[loser].stingPlus ?? 0)) * (lane.terrain.stingMul ?? 1);
    result.damage[winner] += sting;
    result.notes.push(`Thorn stings ${sting}`);
  }
  if (lane.terrain.noDamage) {
    result.damage = [0, 0];
    result.notes.push('Truce: no damage');
  }
  if (lose && mods[loser].lossHeal) result.heal[loser] = mods[loser].lossHeal;

  const sealed = win && mods[winner].keepHigh !== undefined && win.value > mods[winner].keepHigh;
  result.banished = Boolean(win) && Boolean(lane.terrain.banishWinner);
  result.defects = Boolean(win) && !lane.terrain.noDefect && !sealed && !result.banished;
  if (win && lane.terrain.noDefect) result.notes.push('Sanctuary: no defection');
  else if (result.banished) result.notes.push('winner exiled');
  else if (sealed) result.notes.push('sealed: no defection');
  return result;
}

// What would happen in this lane if `side` put `card` there, everything else unchanged.
export function forecastLane(lanes, laneIndex, side, card, mods = NO_MODS) {
  const trial = lanes.map((l) => ({ terrain: l.terrain, cards: [...l.cards] }));
  trial[laneIndex].cards[side] = card;
  return resolveLane(trial, laneIndex, mods);
}
