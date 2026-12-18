// The four suits: each told apart by colour AND shape, each with one lane power.

export const SUITS = {
  ember: {
    id: 'ember', name: 'Ember', shape: 'triangle', color: '#e8553e', deep: '#7d1f12', glow: '#ffb199',
    power: 'Wins its lane: +2 damage',
  },
  tide: {
    id: 'tide', name: 'Tide', shape: 'circle', color: '#3d8fe6', deep: '#123a6b', glow: '#a9d2ff',
    power: 'Loses its lane: damage taken is halved',
  },
  thorn: {
    id: 'thorn', name: 'Thorn', shape: 'diamond', color: '#3fb062', deep: '#13502a', glow: '#a8f0bd',
    power: 'Loses its lane: still stings the winner for 2',
  },
  crown: {
    id: 'crown', name: 'Crown', shape: 'star', color: '#e7b43c', deep: '#6e4d0a', glow: '#ffe3a1',
    power: '+1 to your cards in the neighbouring lanes',
  },
};

export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'crown'];

export const EMBER_BONUS = 2;
export const THORN_STING = 2;
export const CROWN_AURA = 1;
