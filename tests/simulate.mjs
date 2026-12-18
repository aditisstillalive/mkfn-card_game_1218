// Headless balance check: the advisor (side 0) plays each rival (side 1) over many seeds.
// Reports win rate, rounds per match and defections, and fails on any rules error.
// usage: node tests/simulate.mjs [matchesPerRival]

import { createMatch, startRound, place, resolveRound } from '../game/src/rules/match.js';
import { chooseMove, ADVISOR } from '../game/src/ai/planner.js';
import { RIVALS } from '../game/src/ai/rivals.js';
import { createRng } from '../game/src/core/rng.js';
import { matchMods, rivalLifeFor, BOONS } from '../game/src/rules/mods.js';

const perRival = Number(process.argv[2] ?? 200);
// With 'run', the advisor carries one boon per rival already beaten, as on a ladder run.
const run = process.argv[3] === 'run';
let failures = 0;

RIVALS.forEach((rival, id) => {
  let wins = 0, rounds = 0, defections = 0, combos = 0;
  for (let seed = 1; seed <= perRival; seed++) {
    const boons = run ? BOONS.slice(0, id).map((b) => b.id) : [];
    const m = createMatch({ seed: seed * 7919 + id, rivalId: id, rivalLife: rivalLifeFor(rival.life, boons), mods: matchMods(id, boons) });
    const rng = createRng(seed);
    while (m.phase !== 'over' && m.round < 60) {
      startRound(m);
      while (m.phase === 'place') {
        const side = m.turn;
        const move = chooseMove(m, side, side === 0 ? ADVISOR : rival, rng);
        place(m, side, move.cardId, move.lane);
      }
      resolveRound(m);
      const total = m.sides.reduce((n, s) => n + s.deck.length + s.hand.length + s.discard.length, 0) + m.exiled.length;
      if (total !== 40) { failures++; console.error(`card count ${total} seed ${seed}`); break; }
    }
    if (m.winner === 0) wins++;
    rounds += m.round;
    defections += m.sides[0].stats.gaveAway + m.sides[1].stats.gaveAway;
    combos += m.sides[0].stats.combos + m.sides[1].stats.combos;
  }
  console.log(`${String(id + 1).padStart(2)} ${rival.name.padEnd(20)} advisor wins ${(100 * wins / perRival).toFixed(0).padStart(3)}%  rounds ${(rounds / perRival).toFixed(1)}  defections/match ${(defections / perRival).toFixed(1)}  combos ${(combos / perRival).toFixed(1)}`);
});
if (failures) { console.error(`${failures} failures`); process.exit(1); }
