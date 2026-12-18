// Screenshot scenes (?shot=table|title|win|loss&seed=N): real matches played out by the planner on
// both sides from a fixed seed and stopped at a telling moment. The scene then starts the game's own
// animations (a lane falling, a deal, a flash, a drain) and pauses every one of them on a single
// frame, so the still shows real motion caught mid-flight rather than a mock-up.

import { createMatch, startRound, place, resolveRound } from '../rules/match.js';
import { resolveLane } from '../rules/lanes.js';
import { createRng } from '../core/rng.js';
import { chooseMove, ADVISOR } from '../ai/planner.js';
import { intentLine } from '../ai/voice.js';
import { RIVALS } from '../ai/rivals.js';
import { matchMods, rivalLifeFor } from '../rules/mods.js';

// The boons a run would hold on reaching each rival: one per rival beaten, in this order.
const RUN_BOONS = ['loyalist', 'long-reach', 'ember-oath', 'second-sight', 'thick-skin', 'bramble',
  'iron-seal', 'vanguard', 'scavenger', 'royal-patron', 'masked', 'deep-tide'];
const runBoons = (rivalId) => RUN_BOONS.slice(0, rivalId);

// Milliseconds into each scene's animations at which the frame is held.
const HOLD = { table: 515, title: 1000, win: 190, loss: 2300 };

function playOut(seed, rivalId, { stopAtResolve = Infinity } = {}) {
  const rival = RIVALS[rivalId];
  const boons = runBoons(rivalId);
  const m = createMatch({ seed, rivalId, rivalLife: rivalLifeFor(rival.life, boons), mods: matchMods(rivalId, boons) });
  m.boons = boons;
  const rng = createRng(seed ^ 0x5bd1e995);
  let lastRivalMove = null;
  while (m.phase !== 'over') {
    startRound(m);
    while (m.phase === 'place') {
      const side = m.turn;
      const move = chooseMove(m, side, side === 0 ? ADVISOR : rival, rng);
      if (side === 1) lastRivalMove = move;
      place(m, side, move.cardId, move.lane);
    }
    if (m.round === stopAtResolve) return { m, lastRivalMove };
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

function hold(ms) {
  for (const anim of document.getAnimations()) {
    anim.pause();
    anim.currentTime = ms;
  }
}

// The cover: every lane full, and the left lane falling. Your card has just beaten theirs, the hit
// lands on their card, and your winner arcs face-up toward their deck. Your three lane cards make a
// combo, and you still hold four (Long Reach plus last round's Run bonus card).
function coverMoment(seed, rivalId) {
  const good = (m, strict) => {
    if (m.phase !== 'resolve' || m.lanes.some((l) => !l.cards[0] || !l.cards[1] || l.terrain.hidden)) return false;
    const r = resolveLane(m.lanes, 0, m.mods);
    if (r.winner !== 0 || !r.defects || r.damage[1] < 4 || m.sides[1].life - r.damage[1] <= 0) return false;
    if (!strict) return true;
    return m.combos[0].length > 0 && m.sides[0].hand.length >= 4 && Math.abs(m.sides[0].life - m.sides[1].life) <= 14;
  };
  for (const strict of [true, false]) {
    for (let s = seed; s < seed + 300; s++) {
      for (const round of [4, 3, 5, 6, 2]) {
        const out = playOut(s, rivalId, { stopAtResolve: round });
        if (good(out.m, strict)) return out;
      }
    }
  }
  return playOut(seed, rivalId, { stopAtResolve: 3 });
}

export function runScene(name, seed, flow, showTitleScreen) {
  if (name === 'title') {
    showTitleScreen({ beaten: [0, 1, 2, 3, 4], matches: 9, boons: runBoons(5) });
    hold(HOLD.title);
    return;
  }
  if (name === 'win' || name === 'loss') {
    const rivalId = name === 'win' ? 6 : 11;
    const wantWin = name === 'win';
    // Victory: you won standing, well ahead on life, and took the left lane in the last round, so its
    // flash shows beside the result card. Defeat: a few of your cards already serve the rival, and
    // they are what drains away.
    const turned = (m) => [...m.sides[1].deck, ...m.sides[1].hand, ...m.sides[1].discard].filter((c) => c.origin === 0).length;
    const s = seedWhere(seed, rivalId, (m) => (m.winner === 0) === wantWin && m.round >= 5
      && (wantWin ? m.results[0]?.winner === 0 && m.sides[0].life >= 8 && m.sides[0].life - m.sides[1].life >= 10
        : turned(m) >= 3 && !m.results[0]?.exiled));
    const { m } = playOut(s, rivalId);
    flow.loadScene(m, { intent: '' }, rivalId);
    flow.endInstant();
    if (wantWin) flow.sceneFlash(0);
    hold(HOLD[name]);
    return;
  }
  // table: Orrin Vex the Thief, round resolving, the left lane caught mid-defection
  const rivalId = 5;
  const { m, lastRivalMove } = coverMoment(seed, rivalId);
  flow.loadScene(m, { intent: lastRivalMove ? intentLine(lastRivalMove) : '' }, rivalId);
  flow.sceneLand(0);
  hold(HOLD.table);
}
