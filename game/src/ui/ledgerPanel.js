// The ledger drawer (L): chronicle log, side-by-side ledger, allegiance bars (whose cards each deck
// holds, by suit), the life timeline and the suit powers. Live telemetry for every round.

import { SUIT_ORDER, SUITS } from '../rules/suits.js';
import { chronicleLines } from './chronicle.js';
import { suitSvg } from './suitGlyphs.js';

export function lifeTimelineSvg(history, w, h, maxLife) {
  const n = Math.max(2, history.length);
  const x = (i) => 6 + (i / (n - 1)) * (w - 12);
  const y = (v) => h - 6 - (Math.max(0, v) / maxLife) * (h - 12);
  const line = (side) => history.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.life[side]).toFixed(1)}`).join(' ');
  const dots = (side, color) => history.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.life[side]).toFixed(1)}" r="2.6" fill="${color}"/>`).join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + `<path d="M6 ${h - 6} H${w - 6}" stroke="#ffffff22"/>`
    + `<path d="${line(1)}" fill="none" stroke="#e0485e" stroke-width="2.5"/>${dots(1, '#e0485e')}`
    + `<path d="${line(0)}" fill="none" stroke="#39c2b0" stroke-width="2.5"/>${dots(0, '#39c2b0')}</svg>`;
}

function allegianceBar(m, side) {
  const s = m.sides[side];
  const all = [...s.deck, ...s.hand, ...s.discard];
  const total = Math.max(1, all.length);
  const segs = SUIT_ORDER.map((suit) => {
    const own = all.filter((c) => c.suit === suit && c.origin === side).length;
    const turned = all.filter((c) => c.suit === suit && c.origin !== side).length;
    return `<i style="flex:${own};background:${SUITS[suit].color}"></i><i class="turned" style="flex:${turned};background:${SUITS[suit].color}"></i>`;
  }).join('');
  const turned = all.filter((c) => c.origin !== side).length;
  return `<div class="alg"><span class="alg-who ${side === 0 ? 'c-you' : 'c-rival'}">${side === 0 ? 'YOU' : 'RIVAL'} ${all.length}</span><div class="alg-bar">${segs}</div><span class="alg-t">${turned}⇄</span></div>`;
}

export function createLedgerPanel(root) {
  const panel = document.createElement('div');
  panel.className = 'ledger';
  panel.innerHTML = `
    <div class="brand"><b>LEDGER</b><span>The whole match so far. <kbd>L</kbd> closes.</span></div>
    <h4>CHRONICLE</h4><div class="chron"></div>
    <h4>LEDGER</h4><table class="ledger-table"></table>
    <h4>ALLEGIANCE <small>hatched = turncoats</small></h4><div class="allegiance"></div>
    <h4>LIFE</h4><div class="timeline"></div>
    <h4>SUIT POWERS</h4>
    <div class="powers">${SUIT_ORDER.map((s) => `<div>${suitSvg(s, 16, { emblem: false })}<b style="color:${SUITS[s].color}">${SUITS[s].name}</b><span>${SUITS[s].power}</span></div>`).join('')}
      <div class="combo-ref"><b>TRIAD</b> one suit ×3: +3 · <b>RUN</b> 3 in a row: +1 card</div></div>
    <div class="keys"><kbd>1</kbd>–<kbd>5</kbd> card <kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> lane <kbd>H</kbd> hint <kbd>M</kbd> mute <kbd>L</kbd> ledger</div>`;
  root.appendChild(panel);

  // A drawer over the right of the table: closed by default so the lanes fill the frame.
  return {
    toggle(open = !panel.classList.contains('open')) { panel.classList.toggle('open', open); },
    close() { panel.classList.remove('open'); },
    update(m, rival) {
      panel.querySelector('.chron').innerHTML = chronicleLines(m.events, 8)
        .map((l) => `<div class="${l.cls}">${l.html}</div>`).join('');
      const [p, r] = m.sides;
      const row = (label, a, b) => `<tr><th>${label}</th><td class="c-you">${a}</td><td class="c-rival">${b}</td></tr>`;
      panel.querySelector('.ledger-table').innerHTML =
        `<tr><th></th><td class="c-you">YOU</td><td class="c-rival">RIVAL</td></tr>`
        + row('Life', Math.max(0, p.life), Math.max(0, r.life))
        + row('Lanes won', p.stats.lanesWon, r.stats.lanesWon)
        + row('Damage dealt', p.stats.dealt, r.stats.dealt)
        + row('Cards defected away', p.stats.gaveAway, r.stats.gaveAway)
        + row('Combos', p.stats.combos, r.stats.combos);
      panel.querySelector('.allegiance').innerHTML = allegianceBar(m, 0) + allegianceBar(m, 1);
      panel.querySelector('.timeline').innerHTML = lifeTimelineSvg(m.history, 252, 62, Math.max(...m.maxLife));
    },
  };
}
