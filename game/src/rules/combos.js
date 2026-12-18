// Round combos: a side's three lane cards read together.

export const TRIAD_BONUS = 3;

export const COMBOS = {
  triad: { id: 'triad', name: 'Triad', text: `All three lanes one suit: +${TRIAD_BONUS} damage` },
  run: { id: 'run', name: 'Run', text: 'Three values in a row: draw 1 extra next round' },
};

export function detectCombos(cards) {
  const placed = cards.filter(Boolean);
  if (placed.length < 3) return [];
  const found = [];
  if (placed.every((c) => c.suit === placed[0].suit)) found.push(COMBOS.triad);
  const values = placed.map((c) => c.value).sort((a, b) => a - b);
  if (values[1] === values[0] + 1 && values[2] === values[1] + 1) found.push(COMBOS.run);
  return found;
}
