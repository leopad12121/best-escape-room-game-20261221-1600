# The Ninth Bell

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/leopad12121/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/leopad12121/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A one-room point-and-click escape game. You are locked in a lighthouse
keeper's room as the tide climbs: one riveted door, a storm shutter, and
three locks — a three-wheel dial on the desk drawer, a keypad safe, and a
padlock the size of a fist.

Every lock answers to something already in the room:

- a clue hidden in plain sight in the painting "Low Water" (count what
  the painter counted),
- a tool hidden where feet forget, and a vent that wants it,
- a fuse that wakes the safe's keypad,
- the keeper's tide log, which remembers the hour the sea lets go,
- and a warning in the safe: raise the shutter before the iron key
  ever turns, or the teeth snap.

## Play

Static files, no build step, no network. Serve `game/` with any static
server and open `game/index.html` in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Click to inspect; select an inventory item, then click where it belongs.
Tab moves between objects, Enter inspects, H asks for a hint — but a
hint only exists after the room has stalled for 40 seconds. Sounds are
WebAudio oscillators; all art is hand-drawn inline SVG.

## Layout

- `game/index.html` — page shell: HUD, room frame, inventory bar
- `game/src/room.js` — the one room as a single SVG frame, all hotspots
- `game/src/puzzles.js` — the lock chain, objectives, stall-only hints
- `game/src/inventory.js` — found items, icons, selection
- `game/src/audio.js` — oscillator sound effects, no audio files
- `game/src/main.js` — wiring, timer, modals, screenshot staging
- `game/src/style.css` — the salt-and-cinder palette
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in (dossier)
- `screenshots/` — real browser renders (`?shot=cover|keypad|inspect|win`)

MIT licensed; see `LICENSE`.
