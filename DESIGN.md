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
  Then the winning card defects into the loser's draw pile; the loser's card goes to its own discard
  (it stays shown in its lane until the next deal). Tie: both cards are exiled.
- Suits: Ember (red triangle) +2 damage when it wins. Tide (blue circle) halves damage when it loses.
  Thorn (green diamond) deals 2 to the winner when it loses. Crown (gold star) +1 to your neighbouring lanes.
- Combos: Triad (same suit in all three lanes) +3 damage. Run (three consecutive values) draws 1 extra card.
- Terrains (12): Open Field, Ember Road (Ember +2), Mirror Pool (low wins), Crown Hill (x2 damage),
  Fog Bank (face down until resolution), Sanctuary (no defection), Tidal Flats (Tide +2), Briar Gate
  (Thorn sting doubled), Gallows Square (+3 damage), Truce Stone (no damage, still defects), Exile Pass
  (the winner is exiled instead of defecting), Low Bridge (values above 7 count as 7).
- Boons (18): the first 12 plus Coin Weigher (win ties), Centre Seat and Rearguard (+1 in a lane),
  Hard Edge (+1 damage per lane won), Kingsguard (Crown cards +1), Gravedigger (heal 2 on a tie).
- Defectors keep their origin crest, so you can see your old cards in the rival's hand.
- 12 rivals on a ladder, each with a readable play style and a one-line tell.
- Each rival has an edict that bends the rules on its side (rules/mods.js). The first win over a rival
  offers 3 boons; you keep one for the run. The Court gains +3 life per boon you carry.
- Defectors are shuffled into the loser's draw pile (not its discard), so they come back into play soon.
- Balance (tests/simulate.mjs, advisor vs rival, 200 seeds, 12 terrains): fresh 84% down to 14% for the
  final rival; on a run with one boon per rival beaten, 32-84%.

## Cover-shot spec (1-table)
The table fills the frame (the ledger is a drawer, closed). A one-line rule banner across the top. All
three lanes full; the left lane falling: a big damage number over the beaten card, a DEFECTS starburst
where the winner left, and the winner caught face-up late in its arc, over the open felt between the
rival's hand and deck, with a faint short ghost trail (nothing covers a label or a terrain name).
Your three lane cards form a combo, glowing, with the YOUR TRIAD/RUN ribbon under the lanes; you hold
a full fan of four (Long Reach plus last round's Run card), not clipped. Lane verdicts in large type.
Rival panel with a large portrait and the edict; the rival's hand a fan of backs set left; suit key
and recent plays down the left; round and the rival's read down the right.
Every effect is the game's own Web Animation, paused on one frame by the scene (src/shots/scenes.js).

## The four shots, one depth pillar each
1. Table mid-defection (the rule in action, terrains, forecasts, the rival's read).
2. Title: rule sentence, true scope counts, 12-rival court ladder, suit legend, 12 terrains, a hand
   being dealt (one card in the air, one mid-flip).
3. Win: the winning lane's flash beside the result card, confetti, stats, life timeline, a boon pick.
4. Loss: ashen table, your cards draining up into the rival's portrait, taunt, defection ledger.
