// Screenshot scenes (?shot=table|title|win|loss&seed=N): real matches played out by the planner on
// both sides from a fixed seed, stopped at a telling moment and rendered with motion off.

import { createMatch, startRound, place, resolveRound } from '../rules/match.js';
import { createRng } from '../core/rng.js';
import { chooseMove, ADVISOR } from '../ai/planner.js';
import { intentLine } from '../ai/voice.js';
import { RIVALS } from '../ai/rivals.js';
import { matchMods, rivalLifeFor } from '../rules/mods.js';

// The boons a run would hold on reaching each rival: one per rival beaten, in this order.
const RUN_BOONS = ['loyalist', 'ember-oath', 'second-sight', 'thick-skin', 'bramble', 'iron-seal',
  'vanguard', 'scavenger', 'royal-patron', 'masked', 'deep-tide', 'long-reach'];
const runBoons = (rivalId) => RUN_BOONS.slice(0, rivalId);

function playOut(seed, rivalId, { stopRound = Infinity, stopAfterPlacements = 0 } = {}) {
  const rival = RIVALS[rivalId];
  const boons = runBoons(rivalId);
  const m = createMatch({ seed, rivalId, rivalLife: rivalLifeFor(rival.life, boons), mods: matchMods(rivalId, boons) });
  m.boons = boons;
  const rng = createRng(seed ^ 0x5bd1e995);
  let lastRivalMove = null;
  while (m.phase !== 'over') {
    startRound(m);
    let placed = 0;
    while (m.phase === 'place') {
      if (m.round === stopRound && placed >= stopAfterPlacements && m.turn === 0) return { m, lastRivalMove };
      const side = m.turn;
      const move = chooseMove(m, side, side === 0 ? ADVISOR : rival, rng);
      if (side === 1) lastRivalMove = move;
      place(m, side, move.cardId, move.lane);
      placed++;
    }
    resolveRound(m);
  }
  return { m, lastRivalMove };
}

// Find the first seed from `seed` whose finished match ends the way the scene needs.
function seedWhere(seed, rivalId, test) {
  for (let s = seed; s < seed + 400; s++) {
    const { m } = playOut(s, rivalId);
    if (test(m)) return s;
  }
  return seed;
}

export function runScene(name, seed, flow, showTitleScreen) {
  if (name === 'title') {
    showTitleScreen({ beaten: [0, 1, 2, 3, 4], matches: 9, boons: runBoons(5) });
    return;
  }
  if (name === 'win' || name === 'loss') {
    const rivalId = name === 'win' ? 6 : 11;
    const wantWin = name === 'win';
    const s = seedWhere(seed, rivalId, (m) => (m.winner === 0) === wantWin && m.round >= 5);
    const { m } = playOut(s, rivalId);
    flow.loadScene(m, { intent: '' }, rivalId);
    flow.endInstant();
    return;
  }
  // table: Orrin Vex the Thief, mid-round, your turn with a card lifted and forecasts on the lanes
  // The first seed whose moment shows your old cards face-up in the rival's hand and both sides
  // with a card down in a lane you can read.
  const rivalId = 5;
  const telling = (s) => {
    const { m } = playOut(s, rivalId, { stopRound: 4, stopAfterPlacements: 3 });
    if (m.phase !== 'place') return false;
    const turncoats = m.sides[1].hand.filter((c) => c.origin === 0).length;
    const visibleRival = m.lanes.filter((l) => l.cards[1] && !l.terrain.hidden).length;
    const close = Math.abs(m.sides[0].life - m.sides[1].life) <= 10;
    return turncoats >= 1 && visibleRival >= 2 && m.sides[0].hand.length >= 4 && close;
  };
  let pickSeed = seed;
  while (pickSeed < seed + 300 && !telling(pickSeed)) pickSeed++;
  const { m, lastRivalMove } = playOut(pickSeed, rivalId, { stopRound: 4, stopAfterPlacements: 3 });
  const pick = chooseMove(m, 0, ADVISOR, createRng(seed));
  flow.loadScene(m, {
    selected: pick?.cardId ?? null, hoverLane: pick?.lane ?? -1, canPlay: true,
    intent: lastRivalMove ? intentLine(lastRivalMove) : '',
  }, rivalId);
}
