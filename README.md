# mountain-calls-ascii-roguelike-v3

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mardanyxyz/mountain-calls-ascii-roguelike-v3/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mardanyxyz/mountain-calls-ascii-roguelike-v3/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls: The Ninth Cairn** — an original ASCII roguelike
for the desktop browser, built for the make.fun bounty
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

One `@` adventurer crosses a seeded mountain pass of nine connected regions,
one keyboard turn at a time. Each seed sets exactly one quest — recover a
relic, break a curse, or drive out a beast — with a true clue naming the
region and the sign beside the objective.

## The ordinary encounter is the game

Every foe cycles three stances — **braced, lunging, winded** — and every turn
beside one offers the same three answers at exact, shown prices:

- **1 PUSH** — spend 2 breath for damage and knockback. Over a drop (`v`) it
  kills outright; into rock it crushes for +1. Braced foes halve it and
  counter; a lunge is interrupted; a winded foe takes +2.
- **2 HOLD GROUND** — buy breath back (+3, +5 with the ashwood staff) under
  the foe's blow; a lunging foe hits for +2, a winded one cannot hit at all.
- **3 GIVE GROUND** — step back two tiles, breathe, take no blow — but the
  wind shoves you unless your iron-shod boots bite, and the foe follows into
  a lunge.

Breath is the shared purse: scree, thin cold air and PUSH all spend it, so
gear found in the pass — iron-shod boots, ashwood staff, salt-wool cloak,
ember tin — rewrites the numbers of every fight and gates the dangers
(scree fan, black ice, cold, the dark cleft). Finish the quest and the pass
changes for the way back: ashfall greys the trail, the wind turns, an
avalanche buries the old trail in region 4, and ash wolves hunt below.
Death ends the run and reports its outcome.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Arrows/WASD move one turn; `1/2/3` answer an encounter; `E` interacts
(curse-mark, cairn, rest); `R` starts a new run. Mouse clicks work too.
Pick a seed with `?seed=NINTH-1` (the default). No network, no dependencies:
`game/` is plain static files.

## Layout

- `game/src/rng.js` — seeded randomness; one seed, one mountain.
- `game/src/quest.js` — the one quest per seed and its true clue.
- `game/src/world.js` — nine connected regions and the changed return.
- `game/src/gear.js` — four pieces of gear and the dangers they gate.
- `game/src/combat.js` — stances and the three priced encounter answers.
- `game/src/engine.js` — the run: turns, gates, quest, death, homecoming.
- `game/src/render.js` — the 1280×480 ASCII map and quest/encounter panel.
- `game/src/input.js` — keyboard and mouse turns.
- `game/src/shots.js` — staged screenshot states.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `test/engine.test.mjs` — node tests, including a full winning route.

```sh
node test/engine.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Art: original ASCII glyphs drawn in code; no external assets. Code: original,
MIT licensed.
