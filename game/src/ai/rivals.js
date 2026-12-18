// The Court of Twelve: each rival is a set of planner weights plus a one-line tell you can play against.
// greed: values damage dealt · guard: fears damage taken · gift: hates letting its cards defect
// steal: loses on purpose to take your big cards · hoard: saves high cards · suit: favoured suit
// temper: randomness · life: starting life.

export const RIVALS = [
  { name: 'Pell the Ferryman', title: 'The Novice', tell: 'Throws its biggest card at every lane.',
    greed: 1.0, guard: 0.2, gift: 0.0, steal: 0.0, hoard: -0.4, suit: null, temper: 2.0, life: 24,
    palette: ['#8aa0a8', '#2c3c44', '#e8d9b0'], mask: 0 },
  { name: 'Mother Quill', title: 'The Hoarder', tell: 'Never lets a card above 6 defect if it can help it.',
    greed: 0.8, guard: 0.6, gift: 1.4, steal: 0.0, hoard: 0.6, suit: null, temper: 0.8, life: 26,
    palette: ['#b48ad0', '#3b2350', '#f0e0ff'], mask: 1 },
  { name: 'Captain Brasswick', title: 'The Bruiser', tell: 'Chases damage; leans on Ember.',
    greed: 1.6, guard: 0.3, gift: 0.3, steal: 0.0, hoard: 0.0, suit: 'ember', temper: 0.8, life: 28,
    palette: ['#d0763a', '#4a210c', '#ffd9b0'], mask: 2 },
  { name: 'Sister Lumen', title: 'The Warden', tell: 'Guards its life; hides behind Tide.',
    greed: 0.7, guard: 1.6, gift: 0.6, steal: 0.0, hoard: 0.2, suit: 'tide', temper: 0.6, life: 30,
    palette: ['#6fb7d8', '#123448', '#e0f6ff'], mask: 3 },
  { name: 'The Gilt Twins', title: 'The Courtiers', tell: 'Builds Crown auras around its middle lane.',
    greed: 1.0, guard: 0.8, gift: 0.6, steal: 0.0, hoard: 0.3, suit: 'crown', temper: 0.6, life: 30,
    palette: ['#e3c25a', '#4d3a06', '#fff4c4'], mask: 4 },
  { name: 'Orrin Vex', title: 'The Thief', tell: 'Feeds you low cards to steal your high ones.',
    greed: 0.8, guard: 0.6, gift: 0.8, steal: 1.4, hoard: 0.2, suit: null, temper: 0.5, life: 30,
    palette: ['#7f8a5a', '#23280f', '#e6eccb'], mask: 5 },
  { name: 'Madame Briar', title: 'The Thornwife', tell: 'Loses with Thorn on purpose — it stings anyway.',
    greed: 1.0, guard: 0.7, gift: 0.7, steal: 0.4, hoard: 0.2, suit: 'thorn', temper: 0.5, life: 34,
    palette: ['#5fae6a', '#14361a', '#d6f5d0'], mask: 6 },
  { name: 'Hollow Sexton', title: 'The Gravekeeper', tell: 'Reads terrain first: loves Mirror Pool and Fog.',
    greed: 1.1, guard: 1.0, gift: 0.8, steal: 0.3, hoard: 0.3, suit: null, temper: 0.3, life: 34,
    palette: ['#9a9ab0', '#1c1c2a', '#eeeef8'], mask: 7 },
  { name: 'Duke Saltmarrow', title: 'The Patrician', tell: 'Balanced; punishes any lane you leave weak.',
    greed: 1.2, guard: 1.0, gift: 0.9, steal: 0.4, hoard: 0.3, suit: null, temper: 0.3, life: 36,
    palette: ['#4f7fd0', '#0e1f44', '#d8e4ff'], mask: 8 },
  { name: 'Wren of Nine Masks', title: 'The Wildcard', tell: 'Unpredictable: watch its first card, not its last.',
    greed: 1.3, guard: 0.6, gift: 0.5, steal: 0.6, hoard: 0.0, suit: null, temper: 2.4, life: 38,
    palette: ['#d05a9a', '#40102a', '#ffd6ec'], mask: 9 },
  { name: 'The Tally-Clerk', title: 'The Calculator', tell: 'Never wastes a point: wins every lane by one.',
    greed: 1.1, guard: 1.1, gift: 1.3, steal: 0.5, hoard: 0.5, suit: null, temper: 0.0, life: 40,
    palette: ['#bfa27a', '#33240f', '#fbf0dc'], mask: 10 },
  { name: 'The Turncoat Queen', title: 'Final Rival', tell: 'Plays your old cards against you. Every one.',
    greed: 1.3, guard: 1.1, gift: 1.1, steal: 0.9, hoard: 0.4, suit: null, temper: 0.2, life: 44,
    palette: ['#c23b4e', '#2a0710', '#ffd0d8'], mask: 11 },
];

export const LANE_NAMES = ['left', 'centre', 'right'];
