// Procedural rival portraits: a masked courtier per rival, drawn from its palette and mask number.
// Headgear (hood, spiked crown, tricorn, halo, twin faces, brimmed hat) and mouth vary by mask.

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function face(ctx, cx, cy, sc, rival, glow) {
  const [main, dark, light] = rival.palette;
  const g = ctx.createRadialGradient(cx - 10 * sc, cy - 14 * sc, 4, cx, cy, 44 * sc);
  g.addColorStop(0, light);
  g.addColorStop(1, main);
  ellipse(ctx, cx, cy, 34 * sc, 42 * sc, g);
  // eye mask band
  ctx.beginPath();
  ctx.moveTo(cx - 40 * sc, cy - 10 * sc);
  ctx.quadraticCurveTo(cx, cy - 26 * sc, cx + 40 * sc, cy - 10 * sc);
  ctx.quadraticCurveTo(cx + 30 * sc, cy + 12 * sc, cx, cy + 2 * sc);
  ctx.quadraticCurveTo(cx - 30 * sc, cy + 12 * sc, cx - 40 * sc, cy - 10 * sc);
  ctx.fillStyle = dark;
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 15 * sc, cy - 7 * sc, 9 * sc, 4.5 * sc, side * -0.25, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3 * sc;
  ctx.beginPath();
  if (rival.mask % 2 === 0) {
    ctx.moveTo(cx - 13 * sc, cy + 20 * sc);
    ctx.quadraticCurveTo(cx, cy + 29 * sc, cx + 13 * sc, cy + 20 * sc);
  } else {
    ctx.moveTo(cx - 12 * sc, cy + 23 * sc);
    ctx.lineTo(cx + 12 * sc, cy + 23 * sc);
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(cx + i * 5 * sc, cy + 19 * sc);
      ctx.lineTo(cx + i * 5 * sc, cy + 27 * sc);
    }
  }
  ctx.stroke();
}

function headgear(ctx, cx, cy, sc, rival) {
  const [main, dark, light] = rival.palette;
  const kind = rival.mask === 11 ? 'queen' : ['hood', 'spikes', 'tricorn', 'halo', 'twins', 'brim'][rival.mask % 6];
  ctx.fillStyle = dark;
  ctx.strokeStyle = light;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (kind === 'hood') {
    ctx.moveTo(cx - 52 * sc, cy + 40 * sc);
    ctx.quadraticCurveTo(cx - 50 * sc, cy - 60 * sc, cx, cy - 62 * sc);
    ctx.quadraticCurveTo(cx + 50 * sc, cy - 60 * sc, cx + 52 * sc, cy + 40 * sc);
    ctx.quadraticCurveTo(cx + 36 * sc, cy - 36 * sc, cx, cy - 44 * sc);
    ctx.quadraticCurveTo(cx - 36 * sc, cy - 36 * sc, cx - 52 * sc, cy + 40 * sc);
    ctx.fill();
  } else if (kind === 'spikes' || kind === 'queen') {
    const pts = kind === 'queen' ? 7 : 5;
    ctx.moveTo(cx - 36 * sc, cy - 30 * sc);
    for (let i = 0; i <= pts; i++) {
      const x = cx - 36 * sc + (72 * sc * i) / pts;
      ctx.lineTo(x - (36 * sc) / pts, cy - (i % 2 || kind === 'queen' ? 70 : 56) * sc);
      ctx.lineTo(x, cy - 34 * sc);
    }
    ctx.closePath();
    ctx.fillStyle = kind === 'queen' ? '#d9b24a' : main;
    ctx.fill();
    ctx.stroke();
    if (kind === 'queen') {
      for (let i = 0; i < 3; i++) ellipse(ctx, cx + (i - 1) * 20 * sc, cy - 42 * sc, 4.5 * sc, 4.5 * sc, '#c23b4e');
    }
  } else if (kind === 'tricorn') {
    ctx.moveTo(cx - 60 * sc, cy - 26 * sc);
    ctx.quadraticCurveTo(cx, cy - 90 * sc, cx + 60 * sc, cy - 26 * sc);
    ctx.quadraticCurveTo(cx, cy - 42 * sc, cx - 60 * sc, cy - 26 * sc);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'halo') {
    ctx.ellipse(cx, cy - 52 * sc, 42 * sc, 12 * sc, 0, 0, Math.PI * 2);
    ctx.strokeStyle = light;
    ctx.lineWidth = 5 * sc;
    ctx.shadowColor = light;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (kind === 'brim') {
    ctx.ellipse(cx, cy - 36 * sc, 62 * sc, 12 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 30 * sc, cy - 84 * sc, 60 * sc, 48 * sc);
    ctx.fillStyle = main;
    ctx.fillRect(cx - 30 * sc, cy - 50 * sc, 60 * sc, 8 * sc);
  }
}

export function drawPortrait(ctx, rival, size) {
  const [main, dark] = rival.palette;
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(size / 2, size * 0.4, 10, size / 2, size / 2, size * 0.75);
  bg.addColorStop(0, dark);
  bg.addColorStop(1, '#050304');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const sc = size / 168;
  // shoulders and collar
  ctx.beginPath();
  ctx.moveTo(10 * sc, size);
  ctx.quadraticCurveTo(size / 2, 100 * sc, size - 10 * sc, size);
  ctx.fillStyle = main;
  ctx.globalAlpha = 0.75;
  ctx.fill();
  ctx.globalAlpha = 1;
  const glow = rival.mask === 11 ? '#ff4060' : '#fff6c0';
  const cy = 92 * sc;
  if (rival.mask % 6 === 4) {
    face(ctx, 60 * sc, cy + 4 * sc, sc * 0.78, rival, glow);
    face(ctx, 108 * sc, cy - 4 * sc, sc * 0.78, rival, glow);
  } else {
    face(ctx, size / 2, cy, sc, rival, glow);
    headgear(ctx, size / 2, cy, sc, rival);
  }
  ctx.strokeStyle = '#d2ab62';
  ctx.lineWidth = 4 * sc;
  ctx.strokeRect(2 * sc, 2 * sc, size - 4 * sc, size - 4 * sc);
  ctx.restore();
}
