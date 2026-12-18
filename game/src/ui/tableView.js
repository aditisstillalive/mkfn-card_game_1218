// The table's fixed furniture: rival and player panels, the three lanes with their terrain banners,
// slot targets, lane verdicts and forecasts, pile counts and the round marker. Cards live in cardMotion.

import { effectiveValue, forecastLane, resolveLane } from '../rules/lanes.js';
import { LANE_X, PILE_X, HAND_Y, EXILE } from './layout.js';
import { drawPortrait } from './portraits.js';
import { EDICTS, BOON_BY_ID } from '../rules/mods.js';

const el = (tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  return e;
};

export function createTableView(root, handlers) {
  root.innerHTML = '';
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
  const exileLabel = el('div', 'pile-label exile-label', 'EXILE');
  exileLabel.style.left = `${EXILE.x - 50}px`;
  exileLabel.style.top = `${EXILE.y + 52}px`;
  const pileLabels = [0, 1].flatMap((side) => ['deck', 'discard'].map((kind) => {
    const label = el('div', `pile-label ${kind}`, '');
    label.style.left = `${PILE_X[kind] - 50}px`;
    label.style.top = `${HAND_Y[side] + (side === 0 ? 56 : 52)}px`;
    label.dataset.side = side;
    label.dataset.kind = kind;
    return label;
  }));
  const lanes = LANE_X.map((x, i) => {
    const lane = el('div', 'lane', `
      <div class="terrain"><span class="t-glyph"></span><span class="t-name"></span><span class="t-text"></span></div>
      <div class="slot slot-rival"></div>
      <div class="verdict"></div>
      <div class="slot slot-you"><span class="key">${'QWE'[i]}</span></div>`);
    lane.style.left = `${x - 105}px`;
    lane.querySelector('.slot-you').addEventListener('click', () => handlers.onLaneClick?.(i));
    lane.querySelector('.slot-you').addEventListener('mouseenter', () => handlers.onLaneHover?.(i));
    lane.querySelector('.slot-you').addEventListener('mouseleave', () => handlers.onLaneHover?.(-1));
    return lane;
  });
  const handLabel = el('div', 'hand-label', '');
  const boonRow = el('div', 'boon-row', '');
  const popLayer = el('div', 'pop-layer', '');
  root.append(rivalPanel, intent, playerPanel, roundBox, exileLabel, handLabel, boonRow, ...pileLabels, ...lanes, popLayer);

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
    boonRow.innerHTML = `<h6>BOONS ${boons.length}/12</h6>`
      + (boons.length ? boons.map((b) => `<span title="${b.name}: ${b.text}"><i>${b.glyph}</i>${boons.length > 4 ? "" : b.name}</span>`).join("") : "<em>Win a match to claim one</em>");
    const held = (side) => [...m.sides[side].deck, ...m.sides[side].hand, ...m.sides[side].discard].filter((c) => c.origin !== side).length;
    playerPanel.querySelector('.counts').innerHTML =
      `<span><b>${held(0)}</b> turncoats in your deck</span><span><b>${held(1)}</b> of yours serve the rival</span>`;
    intent.innerHTML = `<h5>RIVAL'S READ</h5><p>${ui.intent || `"${rival.tell}"`}</p>`;
    intent.classList.toggle('show', Boolean(ui.intent));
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
      if (r.exiled) return `<div class="v tie">TIE · BOTH EXILED</div>`;
      const you = r.winner === 0;
      const hit = r.damage[1 - r.winner];
      const sting = r.damage[r.winner] ? ` <i>· stung ${r.damage[r.winner]}</i>` : '';
      return `<div class="v ${you ? 'win' : 'lose'}">${you ? 'YOU WIN' : 'RIVAL WINS'} <b>${hit ? `−${hit}` : '· no damage'}</b>${sting}</div>`
        + `<div class="vals"><span>${r.values[1]}</span> vs <span>${r.values[0]}</span>${r.defects ? '<em>⇄ DEFECTS</em>' : ''}</div>`
        + (r.notes.length ? `<div class="notes">${r.notes.join(' · ')}</div>` : '');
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
        if (f.exiled) return `<div class="v tie">FORECAST: TIE</div>`;
        const win = f.winner === 0;
        const fHit = f.damage[1 - f.winner];
        return `<div class="v fc ${win ? 'win' : 'lose'}">${win ? 'WIN' : 'LOSE'} by ${f.margin} · <b>${fHit ? `−${fHit}` : 'no damage'}</b></div>`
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

  function popDamage(side, amount, label = '') {
    if (!amount) return;
    const pop = el('div', `pop pop-${side === 0 ? 'you' : 'rival'}`, `−${amount}${label ? `<small>${label}</small>` : ''}`);
    popLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 1400);
  }

  function banner(text, kind = '') {
    const b = el('div', `banner ${kind}`, text);
    popLayer.appendChild(b);
    setTimeout(() => b.remove(), 1600);
  }

  return {
    update(m, rival, ui) { updatePanels(m, rival, ui); updateLanes(m, ui); },
    popDamage, banner,
  };
}
