// The rival's voice: turns each planned move into one readable line, so you can see why it played.

import { SUITS } from '../rules/suits.js';
import { LANE_NAMES } from './rivals.js';

export function intentLine(move) {
  const lane = LANE_NAMES[move.lane];
  const card = move.card;
  const named = `${card.value} ${SUITS[card.suit].name}`;
  const f = move.forecast;
  if (!move.visible) {
    if (card.value >= 8) return `Leads ${named} ${lane} — dares you to beat it.`;
    if (card.value <= 3) return `Slips a low ${named} ${lane}. Bait?`;
    return `Opens ${lane} with ${named}.`;
  }
  if (f.exiled) return `Matches you ${lane}: both cards burn.`;
  if (f.winner === 1) {
    if (f.margin <= 1) return `Edges your ${lane} card by ${f.margin} — keeps its big ones home.`;
    if (f.defects) return `Crushes ${lane} by ${f.margin}, gifting you its ${card.value}.`;
    return `Wins ${lane} by ${f.margin} in the Sanctuary — no gift for you.`;
  }
  if (card.suit === 'thorn') return `Lays a Thorn ${lane}: it loses, and it stings.`;
  if (card.suit === 'tide') return `Lets ${lane} go behind a Tide shield.`;
  if (f.defects) return `Throws ${named} ${lane} — wants your card to defect to it.`;
  return `Gives up ${lane} cheaply with ${named}.`;
}

export function rivalReaction(kind, rival) {
  const lines = {
    win: [`${rival.name}: "Every coat turns, in the end."`, `${rival.name}: "Your cards prefer me."`],
    lose: [`${rival.name}: "Keep them, then. They'll turn on you too."`, `${rival.name}: "Well played. Mind your deck."`],
  };
  return lines[kind][rival.mask % 2];
}
