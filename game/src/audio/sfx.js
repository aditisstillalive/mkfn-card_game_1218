// Synthesised sound: every effect is built from WebAudio oscillators and noise, no audio files.
// The context starts on the first user gesture; until then (and when muted) calls are silent.

let ctx = null;
let master = null;
let muted = false;

export function unlockAudio() {
  if (ctx) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
}

export function toggleMute() { muted = !muted; return muted; }

function tone(freq, { at = 0, dur = 0.12, type = 'sine', gain = 0.4, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise({ at = 0, dur = 0.08, gain = 0.3, hp = 1800 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  f.type = 'highpass';
  f.frequency.value = hp;
  g.gain.value = gain;
  src.buffer = buf;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  deal: (i = 0) => noise({ at: i * 0.11, dur: 0.06, gain: 0.25, hp: 2500 }),
  snap: () => { noise({ dur: 0.03, gain: 0.35, hp: 900 }); tone(180, { dur: 0.06, type: 'triangle', gain: 0.2 }); },
  flip: () => noise({ dur: 0.12, gain: 0.18, hp: 3500 }),
  select: () => tone(660, { dur: 0.06, type: 'triangle', gain: 0.15 }),
  hit: (amount) => { tone(110, { dur: 0.25, type: 'sawtooth', gain: Math.min(0.5, 0.15 + amount * 0.03), slide: 0.5 }); noise({ dur: 0.1, gain: 0.3, hp: 400 }); },
  defect: () => { tone(320, { dur: 0.5, type: 'sine', gain: 0.18, slide: 2.4 }); noise({ dur: 0.35, gain: 0.08, hp: 5000 }); },
  combo: () => [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.2, type: 'triangle', gain: 0.2 })),
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.12, dur: 0.45, type: 'triangle', gain: 0.25 })),
  lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, { at: i * 0.22, dur: 0.6, type: 'sine', gain: 0.22 })),
};

export function audioContext() { return ctx; }
export function isMuted() { return muted; }
