# TURNCOAT — every card that wins a lane defects to the loser's deck

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/aditisstillalive/mkfn-card_game_1218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/aditisstillalive/mkfn-card_game_1218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original two-player lane duel for the desktop browser (keyboard and mouse), entered in make.fun's
"Make the best card game" bounty.

**The one rule:** three lanes, one card each side per lane. The higher card wins the lane and deals the
difference as damage — and then it *defects*: the winning card crosses the table into the loser's deck.
Win big and you arm your rival. Win by one and you keep your best cards close.

![TURNCOAT table](screenshots/1-table.jpg)

**Scope:** 40 cards in 4 suits (Ember ▲ red, Tide ● blue, Thorn ◆ green, Crown ★ gold), 12 lane terrains,
Triad and Run combos, a ladder of 12 rivals, each with a readable play style and a signature edict, and
18 boons to claim on the way up (the Court gains life for every boon you carry). Defectors keep their
origin crest, so your old cards show face-up in the rival's hand. Live forecasts on every lane, recent
plays at the table's side, and a ledger drawer with chronicle, stats and allegiance bars. Cards slide,
deal, flip and snap; a defector bursts out of its lane and arcs face-up into the loser's deck with a
ghost trail; a ribbon names each Triad or Run the moment the round resolves. A candlelit velvet court
table, a drawn scene in every card's medallion (brazier, sail, rose, crown), synthesised sound and an original
generated soundtrack. No libraries, no image or audio files, no network.

**Controls:** mouse, or `1`–`7` pick a card, `Q` `W` `E` place it, `H` hint, `L` ledger, `M` mute, `Enter` continue.

## Code map

| Folder | Job |
| --- | --- |
| `game/src/rules/` | the card game itself: suits, deck, terrains, lanes, combos, modifiers, match state machine |
| `game/src/ai/` | rival roster, move planner, the rival's voice |
| `game/src/ui/` | table, cards, motion, ledger drawer, screens, procedural portraits, court table and confetti |
| `game/src/audio/` | synthesised effects and music |
| `game/src/game/` | match flow, input, ladder progress |
| `game/src/shots/` | screenshot scenes replayed from fixed seeds, the game's own animations paused on one frame |
| `tests/` | headless balance simulation and a real-browser playthrough |

## Play

```
node serve.ts        # then open http://localhost:8080
```

No build step and no network: `game/` is plain static files.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
