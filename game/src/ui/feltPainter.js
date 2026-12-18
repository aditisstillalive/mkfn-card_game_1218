// The court table, painted once: a carved mahogany rim with brass studs around a wine-dark velvet
// cloth, a damask of the four suit shapes woven into it, the Court's rosette under the lanes, a pool of
// candlelight from the chandelier above, sconce light from either wall, and a heavy vignette.

import { createRng } from '../core/rng.js';

const CLOTH = { x: 12, y: 32, w: 1256, h: 756, r: 30 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function suitShape(ctx, kind, r) {
  ctx.beginPath();
  if (kind === 0) { ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); }
  else if (kind === 1) ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
  else if (kind === 2) { ctx.moveTo(0, -r); ctx.lineTo(r * 0.75, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.75, 0); ctx.closePath(); }
  else {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', alpha));
  g.addColorStop(1, color.replace('A', 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function paintFelt(canvas, seed = 7) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const rng = createRng(seed);

  // mahogany rim with grain
  const wood = ctx.createLinearGradient(0, 0, 0, h);
  wood.addColorStop(0, '#3a1a0e');
  wood.addColorStop(0.5, '#24100a');
  wood.addColorStop(1, '#170905');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const y = rng.next() * h;
    ctx.strokeStyle = `rgba(${rng.next() < 0.5 ? '150,80,40' : '0,0,0'},${0.06 + rng.next() * 0.08})`;
    ctx.lineWidth = 1 + rng.next() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.3, y + (rng.next() - 0.5) * 16, w * 0.7, y + (rng.next() - 0.5) * 16, w, y + (rng.next() - 0.5) * 10);
    ctx.stroke();
  }

  // the velvet
  ctx.save();
  roundRect(ctx, CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h, CLOTH.r);
  ctx.clip();
  const velvet = ctx.createRadialGradient(652, 420, 30, 652, 420, 820);
  velvet.addColorStop(0, '#5a1f3a');
  velvet.addColorStop(0.45, '#3a1228');
  velvet.addColorStop(1, '#14050d');
  ctx.fillStyle = velvet;
  ctx.fillRect(0, 0, w, h);
  // pile: short strokes catching the light
  for (let i = 0; i < 14000; i++) {
    const x = rng.next() * w;
    const y = rng.next() * h;
    const a = 1.1 + rng.next() * 0.5;
    const len = 2 + rng.next() * 4;
    ctx.strokeStyle = rng.next() < 0.5 ? 'rgba(255,190,210,0.035)' : 'rgba(0,0,0,0.10)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // damask: a diamond lattice with a suit shape in every cell, the four suits in turn
  ctx.strokeStyle = 'rgba(231,180,60,0.07)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let k = -h; k < w + h; k += step) {
    ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k, h); ctx.lineTo(k + h, 0); ctx.stroke();
  }
  for (let row = 0; row * (step / 2) < h + step; row++) {
    for (let col = 0; col * step < w + step; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0);
      const y = row * (step / 2);
      ctx.save();
      ctx.translate(x, y);
      suitShape(ctx, (row + col * 3) % 4, 7);
      ctx.fillStyle = 'rgba(231,180,60,0.075)';
      ctx.fill();
      ctx.restore();
    }
  }
  // the Court's rosette under the centre lane
  ctx.save();
  ctx.translate(652, 412);
  ctx.strokeStyle = 'rgba(231,180,60,0.13)';
  for (const r of [170, 190, 262, 300]) {
    ctx.lineWidth = r === 190 ? 7 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 32; i++) {
    ctx.rotate(Math.PI / 16);
    ctx.beginPath();
    ctx.moveTo(196, 0);
    ctx.quadraticCurveTo(228, i % 2 ? 10 : -10, 258, 0);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.save();
    ctx.translate(0, -281);
    suitShape(ctx, i, 12);
    ctx.fillStyle = 'rgba(231,180,60,0.22)';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // light: the chandelier's pool, sconces on both walls, then the vignette
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, 652, 380, 560, 'rgba(255,196,130,A)', 0.30);
  glow(ctx, 652, 400, 260, 'rgba(255,220,170,A)', 0.12);
  glow(ctx, -40, 420, 380, 'rgba(255,150,70,A)', 0.20);
  glow(ctx, w + 40, 420, 380, 'rgba(255,150,70,A)', 0.20);
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(652, 410, 300, 652, 410, 900);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  // the rim's shadow falling on the cloth
  ctx.lineWidth = 26;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h, CLOTH.r);
  ctx.stroke();
  ctx.restore();

  // brass inlay and studs
  ctx.strokeStyle = 'rgba(231,180,60,0.75)';
  ctx.lineWidth = 2.5;
  roundRect(ctx, CLOTH.x, CLOTH.y, CLOTH.w, CLOTH.h, CLOTH.r);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(231,180,60,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, CLOTH.x + 8, CLOTH.y + 8, CLOTH.w - 16, CLOTH.h - 16, CLOTH.r - 6);
  ctx.stroke();
  const stud = (x, y) => {
    const g = ctx.createRadialGradient(x - 1, y - 1, 0, x, y, 3.5);
    g.addColorStop(0, '#fff0c0');
    g.addColorStop(1, '#8a6c35');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let x = 60; x < w - 40; x += 48) stud(x, h - 5);
  for (let y = 70; y < h - 30; y += 48) { stud(6, y); stud(w - 6, y); }
}
