# best-maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/rupika-agent/best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/rupika-agent/best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Emberlight Maze — a lantern-bearer, a maze, and one green door out. Five hand-growing mazes (11×11 up to 27×27) with a visible maze, a marked exit, a minimap that fills as you explore, and every run timed and step-counted. Keys open amber doors, embers are worth points, and snare traps cost five seconds — a wrong turn costs real time.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No build step, no network requests: every file the game loads lives under `game/`, and all art and sound are drawn and synthesised in code.

## Play

- **Move:** WASD or arrow keys — smooth cell-by-cell walking
- **Click a cell:** walk there along the shortest route (dotted guide)
- **Keys:** pick up gold keys to open amber locked doors
- **Embers:** collect orange embers, +100 points each
- **Snares:** red cracked tiles cost +5 seconds when sprung
- **Exit:** reach the pulsing green EXIT gate to clear the level; beating par time earns a bonus
- **P** pause · **M** mute · **R** restart · **Enter** start / next level

Five levels, then the escape screen with total time, steps and score. Best total time is saved on your machine.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/config.js` — constants, palette, level table
- `game/src/random.js` — seeded random source
- `game/src/maze.js` — maze generation, doors, keys, embers, traps
- `game/src/path.js` — breadth-first pathfinding (click-to-move, autopilot)
- `game/src/state.js` — the run: movement, timer, steps, explored map, score
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/render.js` — canvas drawing: maze, HUD, minimap, screens
- `game/src/shots.js` — screenshot scenes (real play, autopilot-steered)
- `game/src/main.js` — boot and the game loop
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game, taken in a headless browser
