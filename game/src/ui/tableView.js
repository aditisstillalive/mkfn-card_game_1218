// The table's fixed furniture: the rule banner, rival and player panels, the three lanes with their
// terrain banners, slot targets, verdicts and forecasts, the side columns (suit key, recent plays,
// boons, round, the rival's read), pile counts, and the lane effects: win flash, damage pop and the
// DEFECTS burst. Cards live in cardMotion; the full ledger lives in ledgerPanel's drawer.

import { effectiveValue, forecastLane, resolveLane } from '../rules/lanes.js';
import { LANE_X, LANE_TOP, PILE_X, HAND_Y, EXILE, laneSlotCenter } from './layout.js';
import { drawPortrait } from './portraits.js';
import { EDICTS, BOONS, BOON_BY_ID } from '../rules/mods.js';
import { SUITS, SUIT_ORDER } from '../rules/suits.js';
import { suitSvg } from './suitGlyphs.js';
import { chronicleLines } from './chronicle.js';

const el = (tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  return e;
};

const SHORT_POWER = { ember: 'wins: +2 damage', tide: 'loses: half damage', thorn: 'loses: stings 2', crown: '+1 to neighbours' };

export function createTableView(root, handlers) {
  root.innerHTML = '';
  const ruleBanner = el('div', 'rule-banner',
    '<b>TURNCOAT</b><span>Win a lane and your winning card <em>defects</em>: it joins the loser\'s deck.</span><i>Win by a little. Keep your best.</i>');
  const rivalPanel = el('div', 'panel rival-panel', `
    <canvas class="portrait" width="168" height="168"></canvas>
    <div class="who"><div class="name"></div><div class="title"></div></div>
    <div class="lifebar"><i></i><b></b></div>
    <div class="tell"></div>`);
  const intent = el('div', 'intent', '');
  const playerPanel = el('div', 'panel player-panel', `
    <div class="crest-big">YOU</div>
    <div class="life-big"><b></b><small>LIFE</small></div>
    <div class="lifebar"><i></i></div>
    <div class="counts"></div>`);
  const roundBox = el('div', 'round-box', '');
  const suitKey = el('div', 'suit-key', `<h6>SUITS</h6>${SUIT_ORDER.map((s) =>
    `<div>${suitSvg(s, 24, { emblem: false })}<b style="color:${SUITS[s].color}">${SUITS[s].name}</b><span>${SHORT_POWER[s]}</span></div>`).join('')}`);
  const miniChron = el('div', 'mini-chron', '');
  const exileLabel = el('div', 'pile-label exile-label', 'EXILE');
  exileLabel.style.left = `${EXILE.x - 50}px`;
  exileLabel.style.top = `${EXILE.y + 52}px`;
  const pileLabels = [0, 1].flatMap((side) => ['deck', 'discard'].map((kind) => {
    const label = el('div', `pile-label ${kind}`, '');
    label.style.left = `${PILE_X[kind] - 50}px`;
    label.style.top = `${HAND_Y[side] + (side === 0 ? -76 : 54)}px`;
    label.dataset.side = side;
    label.dataset.kind = kind;
    return label;
  }));
  const lanes = LANE_X.map((x, i) => {
    const lane = el('div', 'lane', `
      <div class="flash"></div>
      <div class="terrain"><span class="t-glyph"></span><span class="t-name"></span><span class="t-text"></span></div>
      <div class="slot slot-rival"></div>
      <div class="verdict"></div>
      <div class="slot slot-you"><span class="key">${'QWE'[i]}</span></div>`);
    lane.style.left = `${x - 120}px`;
    lane.style.top = `${LANE_TOP}px`;
    lane.querySelector('.slot-you').addEventListener('click', () => handlers.onLaneClick?.(i));
    lane.querySelector('.slot-you').addEventListener('mouseenter', () => handlers.onLaneHover?.(i));
    lane.querySelector('.slot-you').addEventListener('mouseleave', () => handlers.onLaneHover?.(-1));
    return lane;
  });
  const handLabel = el('div', 'hand-label', '');
  const boonRow = el('div', 'boon-row', '');
  const ledgerTab = el('button', 'ledger-tab', 'LEDGER <kbd>L</kbd>');
  ledgerTab.addEventListener('click', () => handlers.onLedger?.());
  const popLayer = el('div', 'pop-layer', '');
  const comboRibbon = el('div', 'combo-ribbon', '');
  root.append(ruleBanner, rivalPanel, intent, playerPanel, roundBox, suitKey, miniChron, exileLabel, handLabel,
    boonRow, ledgerTab, ...pileLabels, ...lanes, comboRibbon, popLayer);

  let portraitFor = -1;

  function updatePanels(m, rival, ui) {
    if (portraitFor !== m.rivalId) {
      drawPortrait(rivalPanel.querySelector('.portrait').getContext('2d'), rival, 168);
      portraitFor = m.rivalId;
    }
    rivalPanel.querySelector('.name').textContent = rival.name;
    rivalPanel.querySelector('.title').textContent = `${rival.title} · rival ${m.rivalId + 1}/12`;
    const edict = EDICTS[m.rivalId];
    rivalPanel.querySelector('.tell').innerHTML = `<b>EDICT · ${edict.name}</b> ${edict.text}`;
    const r = m.sides[1];
    const p = m.sides[0];
    const rLife = Math.max(0, r.life);
    rivalPanel.querySelector('.lifebar i').style.width = `${Math.min(100, (rLife / m.maxLife[1]) * 100)}%`;
    rivalPanel.querySelector('.lifebar b').textContent = `${rLife} / ${m.maxLife[1]} LIFE`;
    rivalPanel.classList.toggle('active', m.phase === 'place' && m.turn === 1);
    playerPanel.classList.toggle('active', m.phase === 'place' && m.turn === 0);
    const pLife = Math.max(0, p.life);
    playerPanel.querySelector('.life-big b').textContent = pLife;
    playerPanel.querySelector('.lifebar i').style.width = `${Math.min(100, (pLife / m.maxLife[0]) * 100)}%`;
    const known = r.hand.filter((c) => c.origin === 0).length;
    handLabel.innerHTML = `RIVAL HAND ${r.hand.length}${known ? ` · <b>${known} KNOWN TURNCOAT${known > 1 ? 'S' : ''}</b>` : ''}`;
    const boons = (m.boons ?? []).map((id) => BOON_BY_ID[id]).filter(Boolean);
    boonRow.innerHTML = `<h6>BOONS ${boons.length}/${BOONS.length}</h6>`
      + (boons.length ? boons.map((b) => `<span title="${b.name}: ${b.text}"><i>${b.glyph}</i>${boons.length > 4 ? '' : b.name}</span>`).join('') : '<em>Win a match to claim one</em>');
    const held = (side) => [...m.sides[side].deck, ...m.sides[side].hand, ...m.sides[side].discard].filter((c) => c.origin !== side).length;
    playerPanel.querySelector('.counts').innerHTML =
      `<span><b>${held(0)}</b> turncoat${held(0) === 1 ? '' : 's'} in your deck</span><span><b>${held(1)}</b> of yours serve${held(1) === 1 ? 's' : ''} the rival</span>`;
    intent.innerHTML = `<h5>RIVAL'S READ</h5><p>${ui.intent || `"${rival.tell}"`}</p>`;
    intent.classList.toggle('show', Boolean(ui.intent));
    miniChron.innerHTML = `<h6>LAST PLAYS</h6>${chronicleLines(m.events, 6).map((l) => `<div class="${l.cls}">${l.html}</div>`).join('')}`;
    for (const label of pileLabels) {
      const s = m.sides[label.dataset.side];
      const count = label.dataset.kind === 'deck' ? s.deck.length : s.discard.length;
      label.textContent = `${label.dataset.kind.toUpperCase()} ${count}`;
    }
    exileLabel.textContent = `EXILE ${m.exiled.length}`;
    const leader = m.leader === 0 ? 'You lead' : 'Rival leads';
    const turn = m.phase === 'place' ? (m.turn === 0 ? 'YOUR PLAY' : 'RIVAL THINKS') : m.phase === 'resolve' ? 'RESOLVING' : '';
    roundBox.innerHTML = `<small>ROUND</small><b>${m.round}</b><span>${leader}</span><em class="${ui.hint ? 'hint' : ''}">${ui.hint || turn}</em>`;
  }

  function verdictHtml(m, ui, i) {
    const r = m.results[i] ?? ui.previews?.[i];
    if (r) {
      if (r.exiled) return `<div class="v tie">TIE</div><div class="dmg">both exiled</div>`;
      if (r.winner < 0) return `<div class="v tie">NO CONTEST</div><div class="dmg">no cards played</div>`;
      const you = r.winner === 0;
      const hit = r.damage[1 - r.winner];
      const sting = r.damage[r.winner] ? ` <i>stung ${r.damage[r.winner]}</i>` : '';
      return `<div class="v ${you ? 'win' : 'lose'}">${you ? 'YOU WIN' : 'RIVAL WINS'}</div>`
        + `<div class="dmg">${hit ? `−${hit}` : 'no damage'}${r.defects ? '<em>⇄ DEFECTS</em>' : r.banished ? '<em>✕ EXILED</em>' : ''}${sting}</div>`
        + `<div class="vals"><span>${r.values[1]}</span> vs <span>${r.values[0]}</span>${r.notes.length ? ` · ${r.notes.join(' · ')}` : ''}</div>`;
    }
    const lane = m.lanes[i];
    if (!lane) return '';
    const mine = lane.cards[0];
    const theirs = lane.cards[1];
    const fog = lane.terrain.hidden;
    const sel = ui.selectedCard;
    if (!mine && sel && m.phase === 'place' && m.turn === 0) {
      const visible = theirs && !fog;
      if (visible) {
        const f = forecastLane(m.lanes, i, 0, sel, m.mods);
        if (f.exiled) return `<div class="v fc tie">TIE</div><div class="notes">both would be exiled</div>`;
        const win = f.winner === 0;
        const fHit = f.damage[1 - f.winner];
        return `<div class="v fc ${win ? 'win' : 'lose'}">${win ? 'WINS' : 'FALLS'} by ${f.margin}</div>`
          + `<div class="dmg">${fHit ? `−${fHit}` : 'no damage'}</div>`
          + `<div class="notes">${win ? (f.defects ? `your ${sel.value} defects` : 'no defection') : (f.defects ? `you take their ${theirs.value}` : 'no defection')}</div>`;
      }
      const trial = m.lanes.map((l) => ({ terrain: l.terrain, cards: [...l.cards] }));
      trial[i].cards[0] = sel;
      return `<div class="v fc">YOUR ${effectiveValue(trial, i, 0, m.mods)} vs ?</div><div class="notes">${theirs ? 'their card is fogged' : 'they answer after you'}</div>`;
    }
    if (mine && theirs && !fog) {
      const ahead = resolveLane(m.lanes, i, m.mods);
      const lead = ahead.exiled ? 'level: both would burn' : `${ahead.winner === 0 ? 'you lead' : 'rival leads'}${lane.terrain.lowWins ? ' · low wins' : ''}`;
      return `<div class="vals big"><span>${effectiveValue(m.lanes, i, 1, m.mods)}</span> vs <span>${effectiveValue(m.lanes, i, 0, m.mods)}</span></div>`
        + `<div class="notes ${ahead.winner === 0 ? 'ahead-you' : 'ahead-rival'}">${lead}</div>`;
    }
    return '';
  }

  function updateLanes(m, ui) {
    lanes.forEach((lane, i) => {
      const data = m.lanes[i];
      lane.classList.toggle('empty', !data);
      if (!data) return;
      const t = data.terrain;
      lane.dataset.terrain = t.id;
      lane.querySelector('.t-glyph').textContent = t.glyph;
      lane.querySelector('.t-name').textContent = t.name;
      lane.querySelector('.t-text').textContent = t.text;
      const open = m.phase === 'place' && m.turn === 0 && !data.cards[0];
      lane.classList.toggle('open', open && Boolean(ui.selected));
      lane.classList.toggle('hover', open && ui.hoverLane === i);
      lane.querySelector('.verdict').innerHTML = verdictHtml(m, ui, i);
      const r = m.results[i] ?? ui.previews?.[i];
      lane.classList.toggle('won', Boolean(r) && r.winner === 0);
      lane.classList.toggle('lost', Boolean(r) && r.winner === 1);
    });
  }

  // Combos are read the moment a round turns to resolve and land after its last lane; until the next
  // deal a ribbon under the lanes names each one, with the three cards that made it.
  function updateCombos(m) {
    const parts = m.phase === 'over' ? [] : [0, 1].flatMap((side) => m.combos[side].map((c) => {
      const cards = m.lanes.map((l) => l.cards[side]).filter(Boolean)
        .map((card) => `${suitSvg(card.suit, 15, { emblem: false })}${card.value}`).join(' ');
      const gain = c.id === 'triad' ? '+3 damage' : '+1 card next round';
      return `<span class="${side === 0 ? 'you' : 'rival'}"><b>${side === 0 ? 'YOUR' : 'RIVAL'} ${c.name.toUpperCase()}</b>${cards}<em>${gain}</em></span>`;
    }));
    comboRibbon.innerHTML = parts.join('');
    comboRibbon.classList.toggle('show', parts.length > 0);
  }

  // Effects are Web Animations, so a screenshot scene can pause them on a chosen frame.
  function effect(node, frames, ms, persist) {
    popLayer.appendChild(node);
    const anim = node.animate(frames, { duration: ms, easing: 'ease-out', fill: 'both' });
    if (!persist) anim.onfinish = () => node.remove();
    return anim;
  }

  // A hit number over the card that took it (or the side's panel when no lane is given).
  function popDamage(side, amount, label = '', lane = -1, { persist = false } = {}) {
    if (!amount) return null;
    const pop = el('div', `pop pop-${side === 0 ? 'you' : 'rival'}`, `−${amount}${label ? `<small>${label}</small>` : ''}`);
    if (lane >= 0) {
      const at = laneSlotCenter(lane, side);
      pop.style.left = `${at.x - 80}px`;
      pop.style.top = `${at.y - 70}px`;
    }
    return effect(pop, [
      { transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.14 },
      { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.75 },
      { transform: 'translateY(-46px)', opacity: 0 },
    ], 1500, persist);
  }

  // The starburst left where a winning card leaves its lane to change sides.
  function defectBurst(lane, side, { persist = false } = {}) {
    const at = laneSlotCenter(lane, side);
    const burst = el('div', `burst burst-${side === 0 ? 'you' : 'rival'}`, '<i></i><b>⇄ DEFECTS!</b>');
    burst.style.left = `${at.x - 90}px`;
    burst.style.top = `${at.y - 60}px`;
    return effect(burst, [
      { transform: 'scale(.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.18) rotate(4deg)', opacity: 1, offset: 0.16 },
      { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.32 }, { transform: 'scale(1)', opacity: 1, offset: 0.8 },
      { transform: 'scale(1.3)', opacity: 0 },
    ], 1400, persist);
  }

  // The winner's half of a lane lights up when the lane falls.
  function laneFlash(lane, side) {
    const flash = lanes[lane].querySelector('.flash');
    flash.className = `flash flash-${side === 0 ? 'you' : 'rival'}`;
    return flash.animate([
      { opacity: 0, transform: 'scaleY(.4)' }, { opacity: 1, transform: 'scaleY(1.04)', offset: 0.18 },
      { opacity: 0.55, transform: 'scaleY(1)', offset: 0.6 }, { opacity: 0, transform: 'scaleY(1)' },
    ], { duration: 1100, easing: 'ease-out', fill: 'both' });
  }

  function banner(text, kind = '') {
    const b = el('div', `banner ${kind}`, text);
    popLayer.appendChild(b);
    setTimeout(() => b.remove(), 1600);
  }

  return {
    update(m, rival, ui) { updatePanels(m, rival, ui); updateLanes(m, ui); updateCombos(m); },
    popDamage, defectBurst, laneFlash, banner,
  };
}
