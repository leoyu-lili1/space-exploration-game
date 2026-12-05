# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/leoyu-lili1/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/leoyu-lili1/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Salvage is a 2D space exploration game: pilot a salvage ship across the Halcyon system, scan six planets, recover their Star Charts, manage fuel and hull, and bring every chart home to Home Station.

## Run it

```sh
node serve.ts  # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts  # hand in the entry
```

---

Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards

## How to play

You are the captain of a salvage ship in the Halcyon system. Six Star Charts are scattered across six planets. Fly out, find them, and bring them home.

- **WASD / arrow keys**: thrust. The ship drifts, so every burn costs fuel and every route is a decision. Coasting is free.
- **E**: scan a nearby planet to learn what it holds.
- **Fly close to a planet**: dock with it to recover its Star Chart and load its cargo (metal, crystal or data).
- **F**: at a fuel depot, buy fuel; at Home Station, repair the hull.
- **Click a planet**: set it as your navigation target.
- **P**: pause. **M**: mute. **Space / click**: start, restart.

Fuel burns only while you thrust. Asteroid belts hurt, and flying too close to the star Halcyon scorches your hull. Sell cargo at Home Station for credits, spend credits on fuel and repairs.

**Win**: collect all six Star Charts and return to Home Station. **Lose**: your hull reaches zero, or you run out of fuel adrift with nowhere to dock.

The star system is seeded: `?seed=N` in the page URL always builds the same system. `?shot=start|play|end&seed=N` stages a scene for a screenshot.

## Files

| File | What it is |
|---|---|
| `main.ts` | The entrypoint the grader runs: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`. |
| `game/index.html` | The game page (canvas, no network requests). |
| `game/src/config.js` | Every tunable number and the six planets. |
| `game/src/random.js` | Seeded randomness, so one seed always builds one system. |
| `game/src/world.js` | The star system: planets, asteroids, depots, physics, scanning, docking, winning and losing. |
| `game/src/input.js` | Keyboard and mouse. |
| `game/src/render.js` | Everything on screen: starfield, planets, ship, HUD, minimap, log, screens. |
| `game/src/audio.js` | Sound made with WebAudio oscillators; no audio files. |
| `game/src/shots.js` | Screenshot staging (`?shot=start|play|end`). |
| `game/src/main.js` | Boot and the game loop. |
| `serve.ts` | A tiny static server for playing locally. |
| `screenshots/` | Three real renders of the game (cover first). |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged. |
| `verify.py` | Checks the hand-in: two runs of `main.ts` write identical bytes. |
| `test-playthrough.mjs` | Headless playthrough: an autopilot flies the real world logic to a win, then checks the fuel-out loss and determinism. |
| `LICENSE` | MIT. |
