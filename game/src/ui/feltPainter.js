// The table itself, painted once: deep green baize with seeded fibre noise, a brass inlay border,
// a candle-warm vignette and the court's sigil under the lanes.

import { createRng } from '../core/rng.js';

export function paintFelt(canvas, seed = 7) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const rng = createRng(seed);
  const base = ctx.createRadialGradient(w * 0.38, h * 0.5, 40, w * 0.4, h * 0.5, w * 0.75);
  base.addColorStop(0, '#1a4a43');
  base.addColorStop(0.55, '#0f2f2c');
  base.addColorStop(1, '#061413');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // fibres
  for (let i = 0; i < 9000; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    const a = rng.next() * Math.PI;
    const len = 2 + rng.next() * 5;
    ctx.strokeStyle = rng.next() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // sigil: concentric rings and a turning arrow pair under the centre lane
  ctx.save();
  ctx.translate(445, 346);
  ctx.strokeStyle = 'rgba(210,171,98,0.10)';
  for (const r of [150, 168, 230]) {
    ctx.lineWidth = r === 168 ? 6 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    ctx.beginPath();
    ctx.moveTo(150, 0);
    ctx.lineTo(176, 0);
    ctx.stroke();
  }
  ctx.font = 'bold 120px Georgia, serif';
  ctx.fillStyle = 'rgba(210,171,98,0.06)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⇄', 0, 6);
  ctx.restore();

  // play-area inlay and the sidebar's dark wood
  ctx.strokeStyle = 'rgba(210,171,98,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 988, 788);
  ctx.strokeStyle = 'rgba(210,171,98,0.18)';
  ctx.strokeRect(12, 12, 976, 776);
  const wood = ctx.createLinearGradient(1000, 0, 1280, 0);
  wood.addColorStop(0, '#1a100a');
  wood.addColorStop(1, '#0e0805');
  ctx.fillStyle = wood;
  ctx.fillRect(1000, 0, 280, h);
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(120,80,40,${0.03 + rng.next() * 0.05})`;
    ctx.beginPath();
    const x = 1000 + rng.next() * 280;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(210,171,98,0.6)';
  ctx.fillRect(1000, 0, 2, h);

  // vignette
  const v = ctx.createRadialGradient(w * 0.4, h * 0.5, h * 0.35, w * 0.4, h * 0.5, w * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1000, h);
}
