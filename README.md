# Starlight Surveyor — Chart the Ember Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/awoii/makefun-roblox-radar/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/awoii/makefun-roblox-radar/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **Kestrel** across the Ember Reach — a seeded star system of ten
chartable worlds and wonders. Thrust with WASD or the arrow keys, click anywhere to set a
course, and press E near a world to scan it. Every burn spends fuel, and only Harborlight
Station gives it back, so every route is a decision. Scans write discoveries into the
ship's log; deep-scans of anomalies recover relics. Chart all ten sites within twelve
sols to complete the mission.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly from any static file server. No build step, no
network requests — the game is plain static files under `game/`, and its screenshots
live under `screenshots/`. The entry program is `main.ts` (Node 22): it copies `game/`
and `screenshots/` to `/output` and writes `/output/dossier.json`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
