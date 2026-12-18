// Table music: an original, quiet minor-key court dance, generated live with WebAudio.
// A plucked arpeggio over a drone, four bars of i–VI–III–VII in D minor, with seeded ornaments.
// It shares the sfx context and mute switch; it starts after the first user gesture.

import { audioContext, isMuted } from './sfx.js';
import { createRng } from '../core/rng.js';

const BPM = 84;
const STEP = 60 / BPM / 2; // eighth notes
const ROOT = 146.83; // D3
// Chords as semitone offsets from D: Dm, Bb, F, C
const BARS = [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]];
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

const hz = (semi) => ROOT * 2 ** (semi / 12);

let timer = 0;
let step = 0;
let nextTime = 0;
let bus = null;
const rng = createRng(1218);

function pluck(ctx, freq, at, gain, dur = 0.5) {
  const o = ctx.createOscillator();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(2400, at);
  f.frequency.exponentialRampToValueAtTime(500, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(f).connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function drone(ctx, freq, at, dur) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(0.05, at + 0.6);
  g.gain.linearRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.1);
}

function schedule() {
  const ctx = audioContext();
  if (!ctx) return;
  while (nextTime < ctx.currentTime + 0.4) {
    if (!isMuted()) {
      const bar = BARS[Math.floor(step / 8) % BARS.length];
      const i = step % 8;
      if (i === 0) drone(ctx, hz(bar[0] - 12), nextTime, STEP * 8);
      const note = bar[PATTERN[i]] + (rng.next() < 0.12 ? 12 : 0);
      pluck(ctx, hz(note), nextTime, i === 0 ? 0.09 : 0.055);
      if (i === 6 && rng.next() < 0.35) pluck(ctx, hz(bar[3] + 2), nextTime + STEP / 2, 0.04, 0.3);
    }
    nextTime += STEP;
    step += 1;
  }
}

export function startMusic() {
  const ctx = audioContext();
  if (!ctx || timer) return;
  bus = ctx.createGain();
  bus.gain.value = 0.6;
  bus.connect(ctx.destination);
  nextTime = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 120);
}

export function stopMusic() {
  clearInterval(timer);
  timer = 0;
}
