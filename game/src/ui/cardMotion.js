// Card motion: keeps one element per card and moves it to its zone's placement.
// Slides ease with a slight overshoot so cards snap home; defectors fly a face-up arc across the
// table trailed by ghost echoes; the inner face flips when a card turns up or down; dealt cards are
// staggered for weight. sync() returns its flights so a screenshot scene can hold one frame.

import { cardZones } from '../rules/match.js';
import { createCardElement, updateCardMarks } from './cardFace.js';
import { cardPlacement, transformOf } from './layout.js';

const SLIDE_MS = 430;
const ARC_MS = 900;
const ARC_STEPS = 16;
const GHOSTS = 3;
const GHOST_LAG = 45;
const SNAP_EASE = 'cubic-bezier(.22,.9,.32,1.12)';

export function createCardMotion(root, handlers) {
  const els = new Map();
  const shown = new Map();
  const airborne = new Set();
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

  // A defector's flight: a quadratic arc lifted above both ends, sampled into keyframes, with the card
  // swelling and tilting at the top. Ghost copies follow the same path a beat behind, fading out.
  function arcFrames(from, to) {
    const a = parse(from);
    const b = parse(to);
    // The lift is capped so a flight toward the rival's deck stays on the table instead of leaving the top edge.
    const c = { x: (a.x + b.x) / 2 + 60, y: Math.max(-40, Math.min(a.y, b.y) - 170) };
    const frames = [];
    for (let i = 0; i <= ARC_STEPS; i++) {
      const t = i / ARC_STEPS;
      const u = 1 - t;
      const x = u * u * a.x + 2 * u * t * c.x + t * t * b.x;
      const y = u * u * a.y + 2 * u * t * c.y + t * t * b.y;
      const lift = Math.sin(Math.PI * t);
      const rot = a.rot + (b.rot - a.rot) * t + 22 * lift;
      const scale = a.scale + (b.scale - a.scale) * t + 0.34 * lift;
      frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`, offset: t });
    }
    return frames;
  }

  function fly(el, from, to, { delay = 0, arc = false, onLand } = {}) {
    const frames = arc ? arcFrames(from, to) : [{ transform: from }, { transform: to }];
    const base = el.style.zIndex;
    el.style.zIndex = 900;
    el.classList.toggle('flying', arc);
    const timing = { duration: arc ? ARC_MS : SLIDE_MS, delay, easing: arc ? 'cubic-bezier(.4,0,.3,1)' : SNAP_EASE, fill: 'backwards' };
    const anim = el.animate(frames, timing);
    if (arc) {
      for (let k = 1; k <= GHOSTS; k++) {
        const ghost = el.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.classList.remove('landed', 'interactive', 'playable');
        ghost.style.zIndex = 899 - k;
        ghost.style.opacity = 0;
        root.appendChild(ghost);
        const fade = 0.34 - k * 0.09;
        const echo = ghost.animate(frames.map((f) => ({ ...f, opacity: f.offset < 0.05 || f.offset > 0.95 ? 0 : fade })),
          { ...timing, delay: delay + k * GHOST_LAG, fill: 'both' });
        echo.onfinish = () => ghost.remove();
      }
    }
    anim.onfinish = () => {
      el.style.zIndex = base;
      el.classList.remove('flying');
      el.classList.remove('landed');
      void el.offsetWidth;
      el.classList.add('landed');
      onLand?.();
    };
    return anim;
  }

  function parse(t) {
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) rotate\(([-\d.]+)deg\) scale\(([-\d.]+)\)/.exec(t);
    return { x: Number(m[1]), y: Number(m[2]), rot: Number(m[3]), scale: Number(m[4]) };
  }

  // m: the match. ui: view state. opts.deal: ids in deal order; opts.arcs: ids that defect.
  function sync(m, ui, opts = {}) {
    const zones = cardZones(m);
    const dealOrder = new Map((opts.deal ?? []).map((id, i) => [id, i]));
    const flights = [];
    for (const [id, el] of els) if (!zones.has(id)) { el.remove(); els.delete(id); shown.delete(id); airborne.delete(id); }
    for (const z of zones.values()) {
      const el = ensure(z.card);
      const p = cardPlacement(z, ui);
      const t = transformOf(p);
      const before = shown.get(z.card.id);
      // A defector keeps its face up for the whole flight, so everyone sees which card changed sides,
      // and keeps its old allegiance marks until it lands in its new deck.
      const arcing = Boolean(opts.arcs?.has(z.card.id)) && motionOn && Boolean(before) && before !== t;
      if (arcing) airborne.add(z.card.id);
      if (!airborne.has(z.card.id)) {
        updateCardMarks(el, z.card, z.zone === 'exile' ? -1 : z.side);
        el.classList.toggle('down', !p.faceUp);
      }
      el.classList.toggle('fogged', Boolean(p.fogged));
      el.classList.toggle('spent', Boolean(p.spent));
      el.classList.toggle('selected', ui.selected === z.card.id);
      const playable = Boolean(ui.canPlay) && z.zone === 'hand' && z.side === 0;
      el.classList.toggle('interactive', playable);
      el.classList.toggle('playable', playable);
      el.classList.toggle('winner', ui.winners?.has(z.card.id) ?? false);
      el.classList.toggle('loser', ui.losers?.has(z.card.id) ?? false);
      el.classList.toggle('combo', z.zone === 'lane' && !z.resolved && m.combos[z.side].length > 0);
      el.style.zIndex = p.z;
      shown.set(z.card.id, t);
      const inner = el.firstElementChild;
      if (!before || !motionOn) {
        el.style.transform = t;
        inner.style.transitionDelay = '0ms';
        continue;
      }
      if (before === t) continue;
      // Still in the air when its pile shifts: let the arc finish, then rest on the new spot.
      if (airborne.has(z.card.id) && !arcing) { el.style.transform = t; continue; }
      const order = dealOrder.get(z.card.id);
      const delay = order === undefined ? 0 : order * 110;
      inner.style.transitionDelay = `${delay + 120}ms`;
      el.style.transform = t;
      const land = () => {
        if (arcing) {
          airborne.delete(z.card.id);
          updateCardMarks(el, z.card, z.side);
          el.classList.toggle('down', !p.faceUp);
        }
        handlers.onLand?.(z);
      };
      flights.push(fly(el, before, t, { delay, arc: arcing, onLand: land }));
    }
    return flights;
  }

  return {
    sync,
    element: (id) => els.get(id),
    setMotion(on) { motionOn = on; },
  };
}
