// Victory flourish: a burst of suit-shaped confetti and brass sparks on the overlay canvas.
// stepTo(frames) advances a burst deterministically, so a screenshot can freeze a frame of it.

import { createRng } from '../core/rng.js';
import { SUITS, SUIT_ORDER } from '../rules/suits.js';

function shapePath(ctx, shape, r) {
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(0, 0, r, 0, Math.PI * 2);
  else if (shape === 'triangle') { ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); }
  else if (shape === 'diamond') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.8, 0); ctx.closePath(); }
  else {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }
}

export function createFlourish(canvas) {
  const ctx = canvas.getContext('2d');
  let parts = [];
  let raf = 0;

  function burst({ x = 640, y = 360, count = 160, seed = 3, mono = false } = {}) {
    const rng = createRng(seed);
    for (let i = 0; i < count; i++) {
      const suit = SUITS[SUIT_ORDER[i % 4]];
      const a = rng.next() * Math.PI * 2;
      const sp = 4 + rng.next() * 11;
      parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, rot: rng.next() * 6, vr: (rng.next() - 0.5) * 0.4,
        r: 5 + rng.next() * 8, shape: suit.shape, color: mono ? '#8a8f96' : suit.color, life: 160 + rng.next() * 80,
      });
    }
  }

  function step() {
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.985; p.rot += p.vr; p.life -= 1;
    }
    parts = parts.filter((p) => p.life > 0 && p.y < 900);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 40);
      shapePath(ctx, p.shape, p.r);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.stroke();
      ctx.restore();
    }
  }

  function loop() {
    step();
    draw();
    raf = parts.length ? requestAnimationFrame(loop) : 0;
  }

  return {
    play(opts) { burst(opts); if (!raf) raf = requestAnimationFrame(loop); },
    stepTo(opts, frames) { burst(opts); for (let i = 0; i < frames; i++) step(); draw(); },
    clear() { parts = []; cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); },
  };
}
