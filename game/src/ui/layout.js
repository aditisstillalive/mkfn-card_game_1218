// Table geometry: where every zone sits on the 1280x800 stage, and the transform of each card in it.

export const STAGE = { w: 1280, h: 800 };
export const CARD = { w: 120, h: 168 };
export const LANE_X = [400, 652, 904];
export const LANE_TOP = 182;
export const LANE_Y = [302, 532]; // rival slot row, player slot row
export const HAND_Y = [706, 104];
export const HAND_X = [652, 574]; // the rival's fan sits left, leaving the felt toward their deck clear for defectors
export const PILE_X = { deck: 1100, discard: 1195 };
export const EXILE = { x: 1156, y: 516 };
export const SCALE = { hand: [0.88, 0.66], lane: 0.92, pile: 0.6, exile: 0.5 };

export function laneSlotCenter(lane, side) {
  return { x: LANE_X[lane], y: side === 0 ? LANE_Y[1] : LANE_Y[0] };
}

function hash(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h;
}

// z: a card's zone from match.cardZones. ui: { selected, hovered, revealed[] , fogLanes[] }
export function cardPlacement(z, ui) {
  const { card } = z;
  if (z.zone === 'hand') {
    const n = z.count;
    const off = z.index - (n - 1) / 2;
    if (z.side === 0) {
      const spacing = Math.min(108, 540 / Math.max(1, n - 1));
      const lifted = ui.selected === card.id ? -34 : ui.hovered === card.id ? -16 : 0;
      return {
        x: HAND_X[0] + off * spacing, y: HAND_Y[0] + off * off * 3 + lifted,
        rot: ui.selected === card.id ? 0 : off * 3.5, scale: SCALE.hand[0], faceUp: true, z: 300 + z.index,
      };
    }
    return {
      x: HAND_X[1] + off * Math.min(78, 220 / Math.max(1, n - 1)), y: HAND_Y[1] + off * off * 3, rot: off * 9, scale: SCALE.hand[1],
      faceUp: card.origin === 0, z: 200 + z.index,
    };
  }
  if (z.zone === 'lane') {
    const at = laneSlotCenter(z.lane, z.side);
    // A lane that has resolved keeps its loser (and a winner that stayed) in place until the next deal.
    if (z.resolved) return { x: at.x, y: at.y, rot: 0, scale: SCALE.lane, faceUp: true, spent: true, z: 240 };
    const hidden = ui.fogLanes?.[z.lane] && !ui.revealed?.[z.lane];
    return {
      x: at.x, y: at.y, rot: 0, scale: SCALE.lane,
      faceUp: !hidden || z.side === 0 || Boolean(ui.seeFog), fogged: hidden, z: 250,
    };
  }
  if (z.zone === 'deck' || z.zone === 'discard') {
    const y = HAND_Y[z.side];
    const jitter = z.zone === 'discard' ? ((hash(card.id) % 9) - 4) : 0;
    return {
      x: PILE_X[z.zone] - z.index * 0.35, y: y - z.index * 0.45, rot: jitter, scale: SCALE.pile,
      faceUp: z.zone === 'discard', z: 50 + z.index,
    };
  }
  // exile
  return { x: EXILE.x + (z.index % 4) * 6, y: EXILE.y + z.index * 2, rot: (hash(card.id) % 13) - 6, scale: SCALE.exile, faceUp: true, z: 40 + z.index };
}

export function transformOf(p) {
  return `translate(${(p.x - CARD.w / 2).toFixed(1)}px, ${(p.y - CARD.h / 2).toFixed(1)}px) rotate(${p.rot.toFixed(2)}deg) scale(${p.scale})`;
}
