# Terbang Nusantara

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![make.fun · best-flight-game-20261126-0057 rank](https://make.fun/badge/best-flight-game-20261126-0057/naikkarier/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![make.fun · best-flight-game-20261126-0057 reward](https://make.fun/badge/best-flight-game-20261126-0057/naikkarier/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A complete, original flight game for the [make.fun](https://make.fun) best flight game bounty. Fly a small propeller plane across Indonesian islands: climb and dive with Up/Down, work the throttle with Left/Right, fly through golden rings for points and fuel, and land on runways to refuel and finish each island leg. Three landings complete the mission.

## How it plays

- **Fly:** Up/Down steers altitude, Left/Right works the throttle. Low speed makes the plane sink, so keep the throttle up.
- **Rings:** fly through golden rings for 100 points and 12 fuel.
- **Land:** slow below 140 km/h and descend onto a runway to refuel and score 250 points.
- **Fuel:** the tank drains with the throttle. Rings top it up, landings refill it.
- **Lives:** three planes. Hitting terrain costs one.

The HUD shows altitude, speed and heading on lit gauges, plus fuel, score, rings and landings.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network request, no build step, all art drawn with canvas shapes.

## Layout

- `game/index.html` and `game/src/*.js`: the game (config, random, audio, input, world, render, shots, main).
- `screenshots/`: four real renders of the game.
- `main.ts`: the hand-in program (Node 22), copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts`: the kit's library, unchanged.
