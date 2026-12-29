# Granite & Grit

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/hyugapf01-hash/granite-and-grit-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/hyugapf01-hash/granite-and-grit-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling duel on one sheet of ice, in the browser, offline. You skip the
**Ember** rink against the house AI's **Glacier** rink over four ends — six stones each
per end, hammer throws last, closest stone to the button scores.

![Granite & Grit](screenshots/1-start.jpg)

## How to play

- **Aim** with the mouse (or ←/→). The dotted ghost line shows the curl.
- **Q / E** choose the turn (out-turn / in-turn) — the stone curls as it slows.
- **Hold and release** mouse or Space to set the weight and throw: guard, draw,
  hack, takeout or peel weight, called out as you charge.
- **Sweep!** Hold Space or the mouse while your stone slides — the brush melts the
  pebble, the stone runs farther and holds a straighter line.
- Stones collide for real: takeouts, hit-and-rolls and freezes all work. Mind the
  hog line — a stone that stops short of it is pulled. Blank ends keep the hammer;
  a tied match goes to an extra end.

## Run it

Static files, no build step, no network: serve `game/` with any static server
(`node serve.ts` in this repo, then open http://localhost:8080) or open
`game/index.html` in desktop Chrome.

Sound is synthesised with WebAudio — granite rumble, brush hiss, stone clacks —
no audio files. Screenshot scenes: `?shot=start|play|end&seed=1`.

## Layout

- `game/index.html` + `game/src/` — the game (`config`, `state`, `physics`, `ai`,
  `audio`, `render`, `shots`, `main`), plain ES modules, no dependencies.
- `main.ts` — Node 22 hand-in program; copies `game/` + `screenshots/` out and
  writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game.

MIT licensed. Built for the make.fun "best curling game" bounty.
