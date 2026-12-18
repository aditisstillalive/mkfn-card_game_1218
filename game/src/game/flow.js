// The match controller: deals each round, alternates placements between you and the rival,
// plays the lane-by-lane resolution with its flips, hits and defection arcs, then ends the match.

import { createMatch, startRound, place, passTurn, resolveLaneStep, finishRound } from '../rules/match.js';
import { resolveLane } from '../rules/lanes.js';
import { createRng } from '../core/rng.js';
import { chooseMove, ADVISOR } from '../ai/planner.js';
import { intentLine } from '../ai/voice.js';
import { RIVALS, LANE_NAMES } from '../ai/rivals.js';
import { SUITS } from '../rules/suits.js';
import { sfx } from '../audio/sfx.js';
import { recordResult, addBoon } from './progress.js';
import { matchMods, rivalLifeFor, offerBoons } from '../rules/mods.js';

const PACE = { rivalThink: 650, afterPlace: 380, reveal: 380, verdict: 700, afterLane: 820, combo: 900, deal: 110 };

export function freshUi() {
  return {
    selected: null, selectedCard: null, hovered: null, hoverLane: -1, canPlay: false, intent: '', hint: '',
    revealed: [false, false, false], fogLanes: [false, false, false], previews: [], winners: new Set(), losers: new Set(),
  };
}

export function createFlow({ stage, table, ledger, cards, screens, flourish, progress, onShowTitle }) {
  let m = null;
  let rival = RIVALS[0];
  let ui = freshUi();
  let aiRng = createRng(1);
  let token = 0;

  const wait = (ms, t) => new Promise((done) => setTimeout(() => done(t === token), ms));

  // A heavy hit jolts the table.
  function shake() {
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
  }

  function render(opts) {
    if (!m) return;
    ui.fogLanes = m.lanes.map((l) => Boolean(l.terrain.hidden));
    ui.seeFog = Boolean(m.mods[0].seeFog);
    ui.selectedCard = m.sides[0].hand.find((c) => c.id === ui.selected) ?? null;
    cards.sync(m, ui, opts);
    table.update(m, rival, ui);
    ledger.update(m, rival);
  }

  async function startMatch(rivalId, seed = (Date.now() % 1e9) | 0) {
    const t = ++token;
    stage.classList.remove('ashen');
    flourish.clear();
    screens.hide();
    rival = RIVALS[rivalId];
    const boons = [...progress.boons];
    m = createMatch({ seed, rivalId, rivalLife: rivalLifeFor(rival.life, boons), mods: matchMods(rivalId, boons) });
    m.boons = boons;
    aiRng = createRng(seed ^ 0x5bd1e995);
    ui = freshUi();
    render();
    if (!(await wait(250, t))) return;
    nextRound(t);
  }

  async function nextRound(t) {
    const drawn = startRound(m);
    ui = { ...freshUi(), intent: ui.intent };
    const deal = [];
    for (let i = 0; i < Math.max(drawn[0].length, drawn[1].length); i++) {
      if (drawn[0][i]) deal.push(drawn[0][i].id);
      if (drawn[1][i]) deal.push(drawn[1][i].id);
    }
    render({ deal });
    deal.forEach((_, i) => sfx.deal(i));
    table.banner(`ROUND ${m.round} · ${m.leader === 0 ? 'YOU LEAD' : 'RIVAL LEADS'}`);
    if (!(await wait(deal.length * PACE.deal + 450, t))) return;
    proceed(t);
  }

  function proceed(t) {
    if (m.phase === 'over') return endMatch(t);
    if (m.phase === 'resolve') return resolveSequence(t);
    if (m.turn === 1) return rivalTurn(t);
    ui.canPlay = true;
    render();
    return null;
  }

  async function rivalTurn(t) {
    ui.canPlay = false;
    render();
    if (!(await wait(PACE.rivalThink, t))) return;
    const move = chooseMove(m, 1, rival, aiRng);
    if (!move) {
      // Nothing left to place: the turn passes on (or the round resolves).
      passTurn(m, 1);
      return proceed(t);
    }
    ui.intent = intentLine(move);
    place(m, 1, move.cardId, move.lane);
    sfx.snap();
    render();
    if (!(await wait(PACE.afterPlace, t))) return;
    proceed(t);
  }

  function playerPlace(cardId, lane) {
    if (!m || !ui.canPlay || m.turn !== 0 || m.phase !== 'place') return false;
    if (!m.sides[0].hand.some((c) => c.id === cardId) || m.lanes[lane].cards[0]) return false;
    place(m, 0, cardId, lane);
    ui.selected = null;
    ui.hint = '';
    ui.hoverLane = -1;
    ui.canPlay = false;
    sfx.snap();
    render();
    const t = token;
    wait(PACE.afterPlace, t).then((ok) => ok && proceed(t));
    return true;
  }

  // One lane falls: its damage lands, the winner's half flashes, and a winner that defects bursts out
  // of its slot and arcs face-up into the loser's deck.
  function landLane(i, { persist = false } = {}) {
    const cardsHere = [...m.lanes[i].cards];
    const r = resolveLaneStep(m, i);
    if (r.winner >= 0) table.laneFlash(i, r.winner);
    for (const side of [0, 1]) if (r.damage[side]) table.popDamage(side, r.damage[side], LANE_NAMES[i], i, { persist });
    if (r.damage[0] || r.damage[1]) sfx.hit(Math.max(...r.damage));
    if (Math.max(...r.damage) >= 7 && !persist) shake();
    const arcs = new Set();
    if (r.defects && cardsHere[r.winner]) {
      arcs.add(cardsHere[r.winner].id);
      table.defectBurst(i, r.winner, { persist });
      sfx.defect();
    }
    ui.winners.clear();
    ui.losers.clear();
    render({ arcs });
    return r;
  }

  async function resolveSequence(t) {
    ui.canPlay = false;
    for (let i = 0; i < m.lanes.length; i++) {
      if (ui.fogLanes[i]) {
        ui.revealed[i] = true;
        render();
        sfx.flip();
        if (!(await wait(PACE.reveal, t))) return;
      }
      const preview = resolveLane(m.lanes, i, m.mods);
      ui.previews[i] = preview;
      const cardsHere = m.lanes[i].cards;
      if (preview.winner >= 0) {
        if (cardsHere[preview.winner]) ui.winners.add(cardsHere[preview.winner].id);
        if (cardsHere[1 - preview.winner]) ui.losers.add(cardsHere[1 - preview.winner].id);
      }
      render();
      if (!(await wait(PACE.verdict, t))) return;
      landLane(i);
      if (!(await wait(PACE.afterLane, t))) return;
    }
    const combos = m.combos;
    finishRound(m);
    for (const side of [0, 1]) {
      for (const combo of combos[side]) {
        table.banner(`${side === 0 ? 'YOUR' : 'RIVAL'} ${combo.name.toUpperCase()}${combo.id === 'triad' ? ' · +3' : ' · +1 CARD'}`, 'combo');
        if (combo.id === 'triad') table.popDamage(1 - side, 3, 'triad');
        sfx.combo();
        render();
        if (!(await wait(PACE.combo, t))) return;
      }
    }
    render();
    if (m.phase === 'over') return endMatch(t);
    return nextRound(t);
  }

  async function endMatch(t, { instant = false } = {}) {
    const won = m.winner === 0;
    // A boon is offered only for the first win over each rival.
    const firstWin = won && !progress.beaten.includes(m.rivalId);
    if (!instant) recordResult(progress, m.rivalId, won);
    // Victory: three fountains of suit confetti from behind the result card. Defeat: the table turns to ash.
    const bursts = [{ x: 120, y: 700, seed: m.seed }, { x: 1160, y: 700, seed: m.seed + 1 }, { x: 640, y: 120, seed: m.seed + 2 }];
    if (won) {
      sfx.win();
      for (const b of bursts) {
        if (instant) flourish.stepTo({ ...b, count: 110 }, b.y > 400 ? 34 : 20);
        else flourish.play({ ...b, count: 110 });
      }
    } else {
      stage.classList.add('ashen');
      sfx.lose();
    }
    if (!instant && !(await wait(1100, t))) return;
    const offer = firstWin ? offerBoons(m.boons ?? progress.boons, createRng(m.seed + m.rivalId)) : [];
    screens.result({
      m, rival, won, offer,
      onBoon: (id) => addBoon(progress, id),
      onNext: () => startMatch(Math.min(11, m.rivalId + 1)),
      onRetry: () => startMatch(m.rivalId),
      onMenu: () => quit(),
    });
  }

  function quit() {
    token++;
    stage.classList.remove('ashen');
    flourish.clear();
    onShowTitle();
  }

  // ---- input handlers ----
  function selectCard(cardId) {
    if (!m || !ui.canPlay) return;
    if (!m.sides[0].hand.some((c) => c.id === cardId)) return;
    ui.selected = ui.selected === cardId ? null : cardId;
    sfx.select();
    render();
  }

  function selectByIndex(i) {
    const card = m?.sides[0].hand[i];
    if (card) selectCard(card.id);
  }

  function chooseLane(lane) {
    if (ui.selected) playerPlace(ui.selected, lane);
  }

  function hover(cardId) { if (m && ui.hovered !== cardId) { ui.hovered = cardId; render(); } }
  function hoverLane(lane) { if (m && ui.hoverLane !== lane) { ui.hoverLane = lane; render(); } }

  function hint() {
    if (!m || !ui.canPlay) return;
    const move = chooseMove(m, 0, ADVISOR, createRng(m.round));
    if (!move) return;
    ui.selected = move.cardId;
    ui.hoverLane = move.lane;
    ui.hint = `HINT: ${move.card.value} ${SUITS[move.card.suit].name} → ${LANE_NAMES[move.lane]}`;
    render();
  }

  // ---- screenshot scenes load a finished state directly ----
  function loadScene(match, sceneUi, rivalId) {
    token++;
    m = match;
    rival = RIVALS[rivalId];
    ui = { ...freshUi(), ...sceneUi };
    render();
  }

  // Play one lane's fall with its real motion; the scene then pauses every animation on one frame.
  function sceneLand(i) {
    cards.setMotion(true);
    const r = landLane(i, { persist: true });
    cards.setMotion(false);
    return r;
  }

  // Light up every lane of the last round that `side` won.
  function sceneFlash(side) {
    m.results.forEach((r, i) => { if (r && r.winner === side) table.laneFlash(i, side); });
  }

  return {
    startMatch, selectCard, selectByIndex, chooseLane, hover, hoverLane, hint, quit, loadScene, sceneLand, sceneFlash,
    endInstant: () => endMatch(token, { instant: true }),
    get match() { return m; },
    get ui() { return ui; },
  };
}
