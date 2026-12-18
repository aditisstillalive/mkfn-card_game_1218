// Card motion: keeps one element per card and moves it to its zone's placement.
// Slides ease with a slight overshoot so cards snap home; defectors fly an arc across the table;
// the inner face flips when a card turns up or down; dealt cards are staggered for weight.

import { cardZones } from '../rules/match.js';
import { createCardElement, updateCardMarks } from './cardFace.js';
import { cardPlacement, transformOf } from './layout.js';

const SLIDE_MS = 430;
const ARC_MS = 820;
const SNAP_EASE = 'cubic-bezier(.22,.9,.32,1.12)';

export function createCardMotion(root, handlers) {
  const els = new Map();
  const shown = new Map();
  let motionOn = true;

  function ensure(card) {
    let el = els.get(card.id);
    if (!el) {
      el = createCardElement(card);
      el.addEventListener('click', () => handlers.onCardClick?.(card.id));
      el.addEventListener('mouseenter', () => handlers.onCardHover?.(card.id));
      el.addEventListener('mouseleave', () => handlers.onCardHover?.(null));
      root.appendChild(el);
      els.set(card.id, el);
    }
    return el;
  }

  function fly(el, from, to, { delay = 0, arc = false, onLand } = {}) {
    const frames = [{ transform: from }];
    if (arc) {
      const a = parse(from);
      const b = parse(to);
      const mid = `translate(${(a.x + b.x) / 2 + 40}px, ${Math.min(a.y, b.y) - 150}px) rotate(18deg) scale(1.15)`;
      frames.push({ transform: mid, offset: 0.45 });
    }
    frames.push({ transform: to });
    const base = el.style.zIndex;
    el.style.zIndex = 900;
    el.classList.toggle('flying', arc);
    const anim = el.animate(frames, { duration: arc ? ARC_MS : SLIDE_MS, delay, easing: arc ? 'cubic-bezier(.45,0,.25,1)' : SNAP_EASE, fill: 'backwards' });
    anim.onfinish = () => {
      el.style.zIndex = base;
      el.classList.remove('flying');
      el.classList.remove('landed');
      void el.offsetWidth;
      el.classList.add('landed');
      onLand?.();
    };
  }

  function parse(t) {
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t);
    return { x: Number(m[1]), y: Number(m[2]) };
  }

  // m: the match. ui: view state. opts.deal: ids in deal order; opts.arcs: ids that defect.
  function sync(m, ui, opts = {}) {
    const zones = cardZones(m);
    const dealOrder = new Map((opts.deal ?? []).map((id, i) => [id, i]));
    for (const [id, el] of els) if (!zones.has(id)) { el.remove(); els.delete(id); shown.delete(id); }
    for (const z of zones.values()) {
      const el = ensure(z.card);
      const p = cardPlacement(z, ui);
      const t = transformOf(p);
      updateCardMarks(el, z.card, z.zone === 'exile' ? -1 : z.side);
      el.classList.toggle('down', !p.faceUp);
      el.classList.toggle('fogged', Boolean(p.fogged));
      el.classList.toggle('selected', ui.selected === z.card.id);
      const playable = Boolean(ui.canPlay) && z.zone === 'hand' && z.side === 0;
      el.classList.toggle('interactive', playable);
      el.classList.toggle('playable', playable);
      el.classList.toggle('winner', ui.winners?.has(z.card.id) ?? false);
      el.classList.toggle('loser', ui.losers?.has(z.card.id) ?? false);
      el.style.zIndex = p.z;
      const before = shown.get(z.card.id);
      shown.set(z.card.id, t);
      const inner = el.firstElementChild;
      if (!before || !motionOn) {
        el.style.transform = t;
        inner.style.transitionDelay = '0ms';
        continue;
      }
      if (before === t) continue;
      const order = dealOrder.get(z.card.id);
      const delay = order === undefined ? 0 : order * 110;
      inner.style.transitionDelay = `${delay + 120}ms`;
      el.style.transform = t;
      fly(el, before, t, { delay, arc: opts.arcs?.has(z.card.id), onLand: () => handlers.onLand?.(z) });
    }
  }

  return {
    sync,
    element: (id) => els.get(id),
    setMotion(on) { motionOn = on; },
  };
}
