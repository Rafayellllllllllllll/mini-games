# Cinderwake Hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Rafayellllllllllllll/cinderwake-hollow/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Rafayellllllllllllll/cinderwake-hollow/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A lantern-tender's watch on a cooling lava shelf. Cinderwake Hollow is an original top-down survival game: gather emberkelp, drift-ash, driftwood and stone by day, craft a wick, raise a wick-hearth and a windbreak, then last the dusk-tide glass-crabs and the night ash-moths. Hunger, cold and a failing lantern all spend against each other. It runs offline in a desktop browser from static files, with keyboard and mouse.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Node.js 22.18 or later is enough; there is no build step and no network request once the page is loaded.

Deterministic screenshot scenes (used for the official stills):

- http://localhost:8080/?shot=cover&seed=1
- http://localhost:8080/?shot=day-gather&seed=1
- http://localhost:8080/?shot=build&seed=1
- http://localhost:8080/?shot=night-threat&seed=1

To pack the game and dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Play

- WASD or arrow keys move. Mouse aims. Click or E gathers a nearby stand.
- Space or right-click swings the lantern (glass-crabs flinch).
- C opens crafting. F uses the selected item (eat roasted kelp, feed a wick to the lantern or a hearth).
- L toggles the lantern. P or Escape pauses.
- Number keys 1–8 select an inventory pocket.

Roast emberkelp at a lit wick-hearth to eat. Wicks keep the lantern and the hearth burning. Ash-moths will not cross a lit hearth. A windbreak turns the night wind and breaks a crab's line.

Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
