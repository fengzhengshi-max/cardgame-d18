[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fengzhengshi-max/cardgame-d18/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fengzhengshi-max/cardgame-d18/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Emberfall Duels

A complete, original card duel in the browser: you against the Ash Warden,
four suits, three lanes, thirty life each.

- **◆ Ember** burns — rush creatures and direct damage.
- **● Tide** flows — card draw, healing, and Guards that intercept strikes.
- **■ Stone** holds — huge wardens, ward, and board-clearing quakes.
- **▲ Gale** dances — free draw, chain bonuses, and rallying tailwinds.

Each turn your energy grows (to 6). Play creatures into lanes and cast
spells from hand; end your turn and every ready creature strikes — an enemy
Guard intercepts first, then the creature in the same lane trades blows,
otherwise the duelist takes it. The Ash Warden telegraphs its intent every
turn, holds its burn for lethal, and clears your board when you overcommit,
so every hand is a decision: race, trade, or hold the answer.

## How to run

The game is static files with no build step and no network requests:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Play with mouse (click a glowing card, click End Turn) or keyboard
(1–8 play a card, Enter ends the turn, R restarts, H shows help).
Sound is synthesized with WebAudio; there are no asset files.

Seeded demo scenes used for the entry screenshots:
`?scene=title`, `?scene=battle`, `?scene=win`, `?scene=loss`.

## Layout

- `game/index.html`, `game/styles.css` — page shell and table styling
- `game/src/cards.js` — the four suits, card catalogue and both decks
- `game/src/engine.js` — duel state and rules (pure, no DOM)
- `game/src/ai.js` — the Ash Warden's telegraphed, counterable brain
- `game/src/render.js` — title screen, table, win/loss screens
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/main.js` — input wiring and turn pacing
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`
  via `vendor/makefun-game.ts` (`MAKEFUN_OUTPUT_DIR=out node main.ts`)
