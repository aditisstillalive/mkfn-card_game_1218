# TURNCOAT — every card that wins a lane defects to the loser's deck

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/aditisstillalive/mkfn-card_game_1218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/aditisstillalive/mkfn-card_game_1218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original two-player lane duel for the desktop browser (keyboard and mouse), entered in make.fun's
"Make the best card game" bounty.

**The one rule:** three lanes, one card each side per lane. The higher card wins the lane and deals the
difference as damage — and then it *defects*: the winning card crosses the table into the loser's deck.
Win big and you arm your rival. Win by one and you keep your best cards close.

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
