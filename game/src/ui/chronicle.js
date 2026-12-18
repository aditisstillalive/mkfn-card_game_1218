// The chronicle: turns match events into short, readable log lines with suit marks.

import { SUITS } from '../rules/suits.js';
import { TERRAIN_BY_ID } from '../rules/terrains.js';
import { suitSvg } from './suitGlyphs.js';
import { LANE_NAMES } from '../ai/rivals.js';

const who = (side) => (side === 0 ? '<span class="c-you">You</span>' : '<span class="c-rival">Rival</span>');

function cardTag(id) {
  if (!id) return '—';
  const [suit, value] = id.split('-');
  return `<span class="c-card" style="color:${SUITS[suit].color}">${suitSvg(suit, 11, { emblem: false, stroke: false })}${value}</span>`;
}

export function chronicleLine(e) {
  switch (e.type) {
    case 'round':
      return { cls: 'c-round', html: `Round ${e.round} · ${e.terrains.map((t) => TERRAIN_BY_ID[t].name).join(' / ')}` };
    case 'place':
      return { cls: '', html: `${who(e.side)} → ${LANE_NAMES[e.lane]} ${e.hidden ? (e.side === 0 ? cardTag(e.cardId) + ' (fog)' : 'a fogged card') : cardTag(e.cardId)}` };
    case 'lane': {
      const r = e.result;
      if (r.exiled) return { cls: 'c-tie', html: `${LANE_NAMES[e.lane]}: tie, ${cardTag(e.cards[0])} ${cardTag(e.cards[1])} exiled` };
      if (r.winner < 0) return { cls: 'c-tie', html: `${LANE_NAMES[e.lane]}: no contest` };
      const hit = r.damage[1 - r.winner];
      return {
        cls: r.winner === 0 ? 'c-win' : 'c-lose',
        html: `${who(r.winner)} ${r.winner === 0 ? 'win' : 'wins'} ${LANE_NAMES[e.lane]} ${hit ? `−${hit}` : '(no damage)'}${r.defects ? ` · ${cardTag(e.cards[r.winner])} defects ⇄` : ''}`,
      };
    }
    case 'combo':
      return { cls: 'c-combo', html: `${who(e.side)} ${e.combo === 'triad' ? 'TRIAD +3' : 'RUN: +1 card'}` };
    case 'reshuffle':
      return { cls: 'c-dim', html: `${who(e.side)} ${e.side === 0 ? 'reshuffle' : 'reshuffles'} ${e.count} cards` };
    case 'fatigue':
      return { cls: 'c-lose', html: `${who(e.side)} hand empty: fatigue −${e.damage}` };
    case 'over':
      return { cls: 'c-round', html: `${e.winner === 0 ? 'You win the match' : 'The rival wins the match'}` };
    default:
      return null;
  }
}

export function chronicleLines(events, count) {
  const lines = [];
  for (let i = events.length - 1; i >= 0 && lines.length < count; i--) {
    const line = chronicleLine(events[i]);
    if (line) lines.push(line);
  }
  return lines.reverse();
}
