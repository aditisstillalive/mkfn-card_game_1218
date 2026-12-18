// Keyboard controls: 1-5 pick a card, Q/W/E (or A/S/D) place it, H hints, L opens the ledger,
// M mutes, Enter starts or continues, R retries, Escape returns to the Court.

import { unlockAudio, toggleMute } from '../audio/sfx.js';
import { startMusic } from '../audio/music.js';

function wakeAudio() {
  unlockAudio();
  startMusic();
}

const LANE_KEYS = { q: 0, w: 1, e: 2, a: 0, s: 1, d: 2 };

export function bindKeyboard(actions) {
  addEventListener('pointerdown', wakeAudio);
  addEventListener('keydown', (ev) => {
    wakeAudio();
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '6') { actions.pickCard(Number(k) - 1); return; }
    if (k in LANE_KEYS) { actions.pickLane(LANE_KEYS[k]); return; }
    if (k === 'h') actions.hint();
    else if (k === 'm') toggleMute();
    else if (k === 'l') actions.ledger();
    else if (k === 'enter' || k === ' ') actions.confirm();
    else if (k === 'r') actions.retry();
    else if (k === 'escape') actions.back();
    else return;
    ev.preventDefault();
  });
}
