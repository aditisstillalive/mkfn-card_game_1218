// Ladder progress: which of the twelve rivals are beaten, kept in localStorage when it is available.

const KEY = 'turncoat.progress.v1';

export function loadProgress() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && Array.isArray(data.beaten)) return { beaten: data.beaten, matches: data.matches ?? 0, boons: data.boons ?? [] };
  } catch { /* storage blocked: play without saving */ }
  return { beaten: [], matches: 0, boons: [] };
}

export function saveProgress(progress) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(progress)); } catch { /* ignore */ }
}

export function recordResult(progress, rivalId, won) {
  progress.matches += 1;
  if (won && !progress.beaten.includes(rivalId)) progress.beaten.push(rivalId);
  saveProgress(progress);
  return progress;
}

// The next rival you may challenge: one past the highest beaten.
export function unlockedUpTo(progress) {
  return Math.min(11, progress.beaten.length ? Math.max(...progress.beaten) + 1 : 0);
}

export function addBoon(progress, boonId) {
  if (!progress.boons.includes(boonId)) progress.boons.push(boonId);
  saveProgress(progress);
  return progress;
}
