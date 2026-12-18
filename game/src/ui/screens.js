// Full-stage screens: the title with the Court of Twelve ladder and the rules primer,
// and the result screens (victory and defeat) with match statistics.

import { RIVALS } from '../ai/rivals.js';
import { rivalReaction } from '../ai/voice.js';
import { SUITS, SUIT_ORDER } from '../rules/suits.js';
import { TERRAINS } from '../rules/terrains.js';
import { POOL_SIZE } from '../rules/deck.js';
import { createCardElement } from './cardFace.js';
import { suitSvg } from './suitGlyphs.js';
import { drawPortrait } from './portraits.js';
import { lifeTimelineSvg } from './ledgerPanel.js';
import { unlockedUpTo } from '../game/progress.js';

function staticCard(card, scale) {
  const el = createCardElement({ ...card, defections: 0 });
  el.style.transform = `scale(${scale})`;
  el.style.transformOrigin = '0 0';
  const holder = document.createElement('div');
  holder.className = 'static-card';
  holder.style.width = `${Math.round(120 * scale)}px`;
  holder.style.height = `${Math.round(168 * scale)}px`;
  holder.appendChild(el);
  return holder;
}

function portraitCanvas(rival, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  drawPortrait(c.getContext('2d'), rival, size);
  return c;
}

export function showTitle(root, { progress, onPick }) {
  root.innerHTML = '';
  const next = unlockedUpTo(progress);
  const screen = document.createElement('div');
  screen.className = 'screen title-screen';
  screen.innerHTML = `
    <div class="title-left">
      <div class="logo">TURNCOAT</div>
      <div class="rule">Every card that wins a lane <b>defects</b> to the loser's deck.</div>
      <div class="scope"><b>${POOL_SIZE}</b> cards · <b>4</b> suits · <b>3</b> lanes · <b>${TERRAINS.length}</b> terrains · <b>12</b> rivals</div>
      <div class="primer">
        <h3>HOW A LANE FALLS</h3>
        <div class="example"><div class="ex-cards"></div>
          <div class="ex-text">Your <b class="s-ember">7 Ember</b> beats their <b class="s-tide">4 Tide</b> by 3.<br>
          Ember adds 2 → 5. Tide halves it → <b>2 damage</b>.<br>
          Then your 7 <b>defects</b>: it joins <i>their</i> deck, crest and all.</div></div>
      </div>
      <div class="suit-legend">${SUIT_ORDER.map((s) => `<div class="sl">${suitSvg(s, 34)}<b style="color:${SUITS[s].color}">${SUITS[s].name}</b><span>${SUITS[s].power}</span></div>`).join('')}</div>
      <div class="terrain-chips">${TERRAINS.map((t) => `<span><b>${t.glyph}</b>${t.name}</span>`).join('')}</div>
      <div class="combo-line"><b>TRIAD</b> one suit in all 3 lanes: +3 · <b>RUN</b> three values in a row: draw +1</div>
      <div class="title-fan"></div>
    </div>
    <div class="title-right">
      <h2>THE COURT OF TWELVE <small>${progress.beaten.length}/12 beaten</small></h2>
      <div class="ladder"></div>
      <div class="start-row"><button class="go">Challenge ${RIVALS[next].name} <kbd>Enter</kbd></button></div>
    </div>`;
  const ex = screen.querySelector('.ex-cards');
  ex.append(staticCard({ id: 'ex-a', suit: 'ember', value: 7, origin: 0 }, 0.62), staticCard({ id: 'ex-b', suit: 'tide', value: 4, origin: 1 }, 0.62));
  const fan = screen.querySelector('.title-fan');
  [['crown', 9, 0], ['thorn', 3, 1], ['ember', 10, 0], ['tide', 6, 1], ['ember', 2, 1], ['crown', 5, 0]].forEach(([suit, value, origin], i) => {
    const holder = staticCard({ id: `fan-${i}`, suit, value, origin }, 0.7);
    if (i === 3) holder.firstElementChild.classList.add('defector', 'origin-rival');
    holder.style.transform = `rotate(${(i - 2.5) * 5}deg) translateY(${Math.abs(i - 2.5) * 6}px)`;
    fan.appendChild(holder);
  });
  const ladder = screen.querySelector('.ladder');
  RIVALS.forEach((rival, i) => {
    const beaten = progress.beaten.includes(i);
    const state = beaten ? 'beaten' : i <= next ? 'open' : 'locked';
    const tile = document.createElement('div');
    tile.className = `rung ${state}${i === next ? ' next' : ''}`;
    tile.innerHTML = `<div class="rn"><b>${i + 1}</b> ${rival.name}</div><div class="rt">${rival.title} · ${rival.life} life</div>`
      + `<div class="rtell">${rival.tell}</div>`
      + `<div class="state">${beaten ? '✓ BEATEN' : state === 'open' ? (i === next ? '▶ NEXT' : 'OPEN') : 'LOCKED'}</div>`;
    tile.prepend(portraitCanvas(rival, 72));
    if (state !== 'locked') tile.addEventListener('click', () => onPick(i));
    ladder.appendChild(tile);
  });
  screen.querySelector('.go').addEventListener('click', () => onPick(next));
  root.appendChild(screen);
  return { next };
}

export function showResult(root, { m, rival, won, onNext, onRetry, onMenu }) {
  root.innerHTML = '';
  const [p, r] = m.sides;
  const lost = (side) => [...m.sides[1 - side].deck, ...m.sides[1 - side].hand, ...m.sides[1 - side].discard]
    .filter((c) => c.origin === side);
  const tag = (c) => `<span class="mini" style="--suit:${SUITS[c.suit].color}">${suitSvg(c.suit, 13, { emblem: false, stroke: false })}${c.value}</span>`;
  const screen = document.createElement('div');
  screen.className = `screen result-screen ${won ? 'victory' : 'defeat'}`;
  screen.innerHTML = `
    <div class="result-card">
      <div class="r-head">${won ? 'VICTORY' : 'DEFEATED'}</div>
      <div class="r-sub">${won ? `${rival.name} falls in ${m.round} rounds` : `${rival.name} takes the table in ${m.round} rounds`}</div>
      <div class="r-body">
        <div class="r-portrait">${won ? '<div class="r-mark">✕</div>' : '<div class="r-victor">VICTOR</div>'}</div>
        <div class="r-quote">${rivalReaction(won ? 'lose' : 'win', rival)}</div>
        <table class="r-stats">
          <tr><th></th><td class="c-you">YOU</td><td class="c-rival">RIVAL</td></tr>
          <tr><th>Final life</th><td>${Math.max(0, p.life)}</td><td>${Math.max(0, r.life)}</td></tr>
          <tr><th>Lanes won</th><td>${p.stats.lanesWon}</td><td>${r.stats.lanesWon}</td></tr>
          <tr><th>Damage dealt</th><td>${p.stats.dealt}</td><td>${r.stats.dealt}</td></tr>
          <tr><th>Biggest hit</th><td>${p.stats.biggestHit}</td><td>${r.stats.biggestHit}</td></tr>
          <tr><th>Defected away</th><td>${p.stats.gaveAway}</td><td>${r.stats.gaveAway}</td></tr>
          <tr><th>Combos</th><td>${p.stats.combos}</td><td>${r.stats.combos}</td></tr>
        </table>
        <div class="r-chart"><h4>LIFE BY ROUND</h4>${lifeTimelineSvg(m.history, 300, 92, Math.max(30, rival.life))}</div>
        <div class="r-ledger">
          <h4>YOUR CARDS NOW SERVING THE RIVAL <b>${lost(0).length}</b></h4><div>${lost(0).map(tag).join('') || '—'}</div>
          <h4>RIVAL CARDS NOW YOURS <b>${lost(1).length}</b></h4><div>${lost(1).map(tag).join('') || '—'}</div>
        </div>
      </div>
      <div class="r-buttons">
        ${won && m.rivalId < 11 ? `<button class="next">Next: ${RIVALS[m.rivalId + 1].name} <kbd>Enter</kbd></button>` : ''}
        <button class="retry">${won ? 'Rematch' : 'Try again'} <kbd>R</kbd></button>
        <button class="menu">The Court <kbd>Esc</kbd></button>
      </div>
    </div>`;
  screen.querySelector('.r-portrait').prepend(portraitCanvas(rival, 120));
  screen.querySelector('.next')?.addEventListener('click', onNext);
  screen.querySelector('.retry').addEventListener('click', onRetry);
  screen.querySelector('.menu').addEventListener('click', onMenu);
  root.appendChild(screen);
}

export function hideScreens(root) { root.innerHTML = ''; }
