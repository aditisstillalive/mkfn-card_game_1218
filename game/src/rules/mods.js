// Rule modifiers: each rival's edict bends the rules on its side; each boon you win bends them on yours.
// A side's modifiers are one flat object combined from its edict or boons; the lane rules read it.
//
//   crownAura       extra Crown aura             laneBonus:[l,m,r]  value bonus by lane
//   fogBonus        value bonus in Fog lanes     turncoatBonus      value bonus for cards that defected to you
//   emberPlus       extra Ember win damage       stingPlus          extra Thorn sting
//   tideDiv         Tide loss divisor (2 base)   keepHigh           your winners above this never defect
//   lossHeal        heal when you lose a lane    winsTies           you win ties instead of both burning
//   seeFog          you see the rival's fogged cards   handPlus     hand size bonus   lifeBonus  starting life bonus
//   winPlus         extra damage on every lane you win   suitPlus:{suit:n}  value bonus for one suit
//   tieHeal         heal when a lane ties and both cards burn

export const EDICTS = [
  { name: 'Short Oar', text: 'Holds one card fewer each round.', mods: { handPlus: -1 } },
  { name: 'Hoard Seal', text: 'Her cards above 7 never defect.', mods: { keepHigh: 7 } },
  { name: 'Powder Keg', text: 'His Ember wins deal +2 more.', mods: { emberPlus: 2 } },
  { name: 'Still Water', text: 'Her Tide losses take only a third.', mods: { tideDiv: 3 } },
  { name: 'Gilded Halls', text: 'Their Crown auras give +2.', mods: { crownAura: 1 } },
  { name: 'Pickpocket', text: 'Heals 1 for every lane he loses.', mods: { lossHeal: 1 } },
  { name: 'Briar Patch', text: 'Her Thorns sting for 4.', mods: { stingPlus: 2 } },
  { name: 'Grave Sight', text: 'Sees your fogged cards.', mods: { seeFog: true } },
  { name: 'Patrician Seat', text: 'His centre-lane card is +2.', mods: { laneBonus: [0, 2, 0] } },
  { name: 'Masquerade', text: 'Their cards in Fog lanes are +3.', mods: { fogBonus: 3 } },
  { name: 'Exact Change', text: 'Wins every tie instead of burning.', mods: { winsTies: true } },
  { name: 'Turncoat Crown', text: 'Your old cards are +2 in her hand.', mods: { turncoatBonus: 2 } },
];

export const BOONS = [
  { id: 'ember-oath', name: 'Ember Oath', glyph: '▲', text: 'Your Ember wins deal +1 more.', mods: { emberPlus: 1 } },
  { id: 'deep-tide', name: 'Deep Tide', glyph: '●', text: 'Your Tide losses take only a third.', mods: { tideDiv: 3 } },
  { id: 'bramble', name: 'Bramble', glyph: '◆', text: 'Your Thorns sting for 3.', mods: { stingPlus: 1 } },
  { id: 'royal-patron', name: 'Royal Patron', glyph: '★', text: 'Your Crown auras give +2.', mods: { crownAura: 1 } },
  { id: 'thick-skin', name: 'Thick Skin', glyph: '♥', text: 'Start each match with +4 life.', mods: { lifeBonus: 4 } },
  { id: 'long-reach', name: 'Long Reach', glyph: '✋', text: 'Hold one more card each round.', mods: { handPlus: 1 } },
  { id: 'iron-seal', name: 'Iron Seal', glyph: '⚿', text: 'Your 9s and 10s never defect.', mods: { keepHigh: 8 } },
  { id: 'second-sight', name: 'Second Sight', glyph: '◉', text: "See the rival's fogged cards.", mods: { seeFog: true } },
  { id: 'scavenger', name: 'Scavenger', glyph: '+', text: 'Heal 1 for every lane you lose.', mods: { lossHeal: 1 } },
  { id: 'vanguard', name: 'Vanguard', glyph: '⇤', text: 'Your left-lane card is +1.', mods: { laneBonus: [1, 0, 0] } },
  { id: 'masked', name: 'Masked', glyph: '?', text: 'Your cards in Fog lanes are +2.', mods: { fogBonus: 2 } },
  { id: 'loyalist', name: 'Loyalist', glyph: '⇄', text: 'Turncoats in your hand are +1.', mods: { turncoatBonus: 1 } },
  { id: 'coin-weigher', name: 'Coin Weigher', glyph: '=', text: 'You win ties instead of both burning.', mods: { winsTies: true } },
  { id: 'centre-seat', name: 'Centre Seat', glyph: '⊙', text: 'Your centre-lane card is +1.', mods: { laneBonus: [0, 1, 0] } },
  { id: 'rearguard', name: 'Rearguard', glyph: '⇥', text: 'Your right-lane card is +1.', mods: { laneBonus: [0, 0, 1] } },
  { id: 'hard-edge', name: 'Hard Edge', glyph: '!', text: 'Every lane you win deals +1.', mods: { winPlus: 1 } },
  { id: 'kingsguard', name: 'Kingsguard', glyph: '♛', text: 'Your Crown cards are +1.', mods: { suitPlus: { crown: 1 } } },
  { id: 'gravedigger', name: 'Gravedigger', glyph: '†', text: 'Heal 2 whenever a lane ties.', mods: { tieHeal: 2 } },
];

export const BOON_BY_ID = Object.fromEntries(BOONS.map((b) => [b.id, b]));

// Sum numbers, OR flags, keep the strictest keepHigh, add lane bonuses lane by lane.
export function combineMods(list) {
  const out = {};
  for (const mods of list) {
    for (const [key, value] of Object.entries(mods)) {
      if (key === 'keepHigh') out.keepHigh = Math.min(out.keepHigh ?? 99, value);
      else if (key === 'laneBonus') out.laneBonus = (out.laneBonus ?? [0, 0, 0]).map((v, i) => v + value[i]);
      else if (key === 'suitPlus') {
        out.suitPlus = { ...(out.suitPlus ?? {}) };
        for (const [suit, by] of Object.entries(value)) out.suitPlus[suit] = (out.suitPlus[suit] ?? 0) + by;
      }
      else if (typeof value === 'boolean') out[key] = out[key] || value;
      else out[key] = (out[key] ?? 0) + value;
    }
  }
  return out;
}

export function boonMods(boonIds) {
  return combineMods(boonIds.map((id) => BOON_BY_ID[id]?.mods ?? {}));
}

// Three boons you do not hold yet, picked by the seed.
export function offerBoons(owned, rng, count = 3) {
  const pool = BOONS.filter((b) => !owned.includes(b.id));
  const offer = [];
  while (offer.length < count && pool.length) offer.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return offer;
}

// The two sides' modifiers for a match: your boons against this rival's edict.
export function matchMods(rivalId, boonIds = []) {
  return [boonMods(boonIds), combineMods([EDICTS[rivalId]?.mods ?? {}])];
}

// The Court remembers: every boon you carry gives the rival this much more life.
export const COURT_LIFE_PER_BOON = 3;

export function rivalLifeFor(baseLife, boonIds = []) {
  return baseLife + COURT_LIFE_PER_BOON * boonIds.length;
}
