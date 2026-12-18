// Lane terrains: each round three are drawn, one per lane, and each bends that lane's fight.

export const TERRAINS = [
  { id: 'field', name: 'Open Field', glyph: '—', weight: 5, text: 'No twist. High card wins.' },
  { id: 'ember-road', name: 'Ember Road', glyph: '▲', weight: 2, text: 'Ember cards +2 here.', suitBoost: { suit: 'ember', by: 2 } },
  { id: 'mirror', name: 'Mirror Pool', glyph: '⇅', weight: 2, text: 'The LOWER card wins here.', lowWins: true },
  { id: 'crown-hill', name: 'Crown Hill', glyph: '×2', weight: 2, text: 'Damage doubled here.', damageMul: 2 },
  { id: 'fog', name: 'Fog Bank', glyph: '?', weight: 2, text: 'Cards land face down.', hidden: true },
  { id: 'sanctuary', name: 'Sanctuary', glyph: '⌂', weight: 2, text: 'The winner does not defect.', noDefect: true },
];

export const TERRAIN_BY_ID = Object.fromEntries(TERRAINS.map((t) => [t.id, t]));

export function drawTerrains(rng, count = 3) {
  const lanes = [];
  for (let i = 0; i < count; i++) {
    // At most one twist of each kind per round; Open Field may repeat.
    const pool = TERRAINS.filter((t) => t.id === 'field' || !lanes.includes(t));
    lanes.push(rng.weighted(pool, (t) => t.weight));
  }
  return lanes;
}
