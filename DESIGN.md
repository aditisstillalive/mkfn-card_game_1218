# TURNCOAT: design notes

## Judge checklist (ranked, from RULES "The judge")
1. Complete game in screenshots: title screen, table with player hand + rival hand, readable values and suits, life totals, win screen, loss screen.
2. Fun and depth: each hand a decision, cards combine more than one way, a rival you can read and counter.
3. Feel: slide, flip, snap; a dealt hand with weight; a win that lands with a flourish.
4. Look: legible at thumbnail size, a table with mood, suits told apart by colour and shape, original.
5. Structure: source split into files with one job each, named for what they do.

The judge sees a contact sheet (cover at 768x480, others small) plus a short source outline. The screenshots carry the entry.

## Core rule (one sentence)
Every card that wins a lane defects to the loser's deck.

## Rules
- 40 cards: 4 suits x values 1-10. Each side starts with 20, life 30.
- Each round: 3 lanes, each with a terrain. Draw to 5. Leader alternates. Players take turns placing
  one card per lane (leader, follower, ...): six placements.
- Resolve left to right. Higher effective value wins and deals the margin as damage.
  Then the winning card defects into the loser's discard; the loser's card goes home.
  Tie: both cards are exiled.
- Suits: Ember (red triangle) +2 damage when it wins. Tide (blue circle) halves damage when it loses.
  Thorn (green diamond) deals 2 to the winner when it loses. Crown (gold star) +1 to your neighbouring lanes.
- Combos: Triad (same suit in all three lanes) +3 damage. Run (three consecutive values) draws 1 extra card.
- Terrains: Open Field, Ember Road, Mirror Pool (low wins), Crown Hill (x2 damage), Fog Bank (face down
  until resolution), Sanctuary (no defection).
- Defectors keep their origin crest, so you can see your old cards in the rival's hand.
- 12 rivals on a ladder, each with a readable play style and a one-line tell.
- Each rival has an edict that bends the rules on its side (rules/mods.js). The first win over a rival
  offers 3 boons; you keep one for the run. The Court gains +3 life per boon you carry.
- Defectors are shuffled into the loser's draw pile (not its discard), so they come back into play soon.
- Balance (tests/simulate.mjs, advisor vs rival, 200 seeds): fresh 84% down to 12-18% for the final rival;
  on a run with one boon per rival beaten, 34-85%.

## Cover-shot spec (1-table)
Dense, no empty background: rival panel with portrait, style, life bar and deck/discard/defector counts;
rival hand with face-up defectors; three lanes with terrain banners, both cards face-up, outcome badges
(+N damage, DEFECTS); a defecting card mid-arc; chronicle log and telemetry (round, damage, defections,
suit mix bars) in the sidebar; player hand of 5 fanned with a forecast; life totals large.

## The four shots, one depth pillar each
1. Table mid-resolution (lanes, terrain, defection, forecast, telemetry).
2. Title: rule sentence, 12-rival court ladder, suit legend with powers, scope counts.
3. Win: flourish, match stats, life timeline, next rival unlocked.
4. Loss: ashen table, rival taunt, life timeline, defection ledger.
