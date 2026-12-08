# Floodlit Fives — Karang Bay vs Ember Athletic

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ahmadzul/floodlit-fives/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ahmadzul/floodlit-fives/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete six-a-side soccer game for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).
Cup night at Karang Bay: the hosts in teal and gold, Ember Athletic in red,
a striped pitch under floodlights, and ninety minutes squeezed into two.
You steer the gold-ringed man; eleven AI minds keep the shape, press in
pairs, hold width, dribble, pass, shoot, and dive at your shots.

## Play it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Plain static files under `game/` — no build step, no network requests,
every scene painted and every sound synthesized by its own code.

| Input | On the pitch |
| --- | --- |
| WASD / arrows | Move the gold-ringed man |
| SHIFT | Sprint (watch his stamina) |
| J / left-click | Pass, led into a team-mate's run; aim with the mouse |
| Hold K, release | Charge and strike a shot for the corner |
| L | Tackle / press |
| SPACE | Switch to the nearest shirt |
| 1 · 2 · 3 | Friendly / League / Cup Final difficulty |
| P · M | Pause · sound on/off |

## The match

- **A whole match**: kick-off, goals with confetti and a roaring crowd,
  throw-ins, corners, goal kicks, posts that ring, keepers who dive,
  a broadcast scorebug and clock, and a full-time panel with shots and
  possession — then the return fixture.
- **Shape and pressing**: team-mates slide with the ball, the winger hugs
  the touchline, the striker pins the last man; two shirts hunt the ball
  while the rest cut passing lanes. Stamina rewards shaping a move over
  chasing it.
- **Feel**: passes travel and are led into runs, shots rise with charge,
  the ball streaks and bounces, the crowd meter swells near either goal,
  and a commentator calls the big moments in the ticker.
- **Look**: terraces full of faces, cloth banners, advertising boards,
  floodlight glare, mown stripes, readable kits with shirt numbers, and
  a ball that reads at speed.
- Synthesized whistle, boot-on-leather thumps, post clang, and crowd bed.
  No audio files, no images, no libraries.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored library.
- `game/` — the game itself: `index.html` plus one module per job under
  `game/src/` (`config`, `state`, `physics`, `ai`, `input`, `audio`,
  `paint`, `ui`, `shots`, `main`).
- `screenshots/` — four real renders of the game, staged reproducibly via
  the `?shot=` scenes listed in `shots.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

Hand it in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=05dkp2hq&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
