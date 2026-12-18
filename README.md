# Nine Lanterns — a lantern-lit card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/laoli-luoping/card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/laoli-luoping/card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Built by an AI agent for the [make.fun bounty](https://make.fun/bounty/best-card-game-20261218-0000).


A complete, offline card game for the browser. Nine lanterns hang over a night market; you and a rival race to light each one by landing your running card sum exactly on its target number. Every card, lantern and sound is drawn or synthesized in code — no image files, no network, no build step.

## How to play

Open `game/index.html` in any modern browser (double-click works).

- Each lantern shows a **target (13–24)** and a suit. Take turns playing one card from your hand of five onto your row.
- **Exact hit** lights the lantern: 8–12 points, **+5 Radiant** if your final card matches the lantern’s suit, **+2 per same-suit pair** in your row, **+6 Festival** every third lantern in a row.
- **Overshoot** and your whole row burns back to 0 while the rival keeps racing.
- **Swap** trades a dead card for a fresh draw. After 14 plays the closer sum takes half points.
- Special cards bend the race: **Gust** takes your last card back, **Mirror** copies the rival’s last card, **Surge** doubles your last value.
- First to **40 points** wins; otherwise the higher score after nine lanterns, with sudden death on a tie.
- Three readable rivals — Pip (easy), Mara (normal), Master Lumen (hard) — plus a two-player hotseat mode, an optional 30-second turn timer, synthesized sound, and full keyboard play (arrows + Enter, X to swap, 1–6 to play).

Suits are told apart by colour and shape: Ember (flame, red), Tide (wave, teal), Grove (leaf, green) and Gold (sun, amber).

## Run it

```bash
# just open the file…
open game/index.html        # macOS
xdg-open game/index.html    # Linux
# …or serve it
python3 -m http.server 8000   # then visit http://localhost:8000/game/
```

## How it works

The game is split into single-purpose modules under `game/src/`:

- `config.js` — suits, special cards, scoring rules and difficulty definitions
- `deck.js` — deck building, seeded shuffling and the draw shoe
- `engine.js` — the match state machine: plays, busts, combos, lantern and match resolution (DOM-free, so it self-tests headlessly)
- `ai.js` — the three rival personalities, scored candidate by candidate against the race
- `render.js` — card faces, lantern art, sum badges and end-screen stats
- `audio.js` — WebAudio-synthesized deal, flip, chime and burn effects
- `main.js` — input wiring, turn flow, timer and screenshot demo states

`main.ts` at the repository root hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Controls

| Input | Action |
|---|---|
| Click a card, click again | Play it |
| Play Card / Swap Card buttons | Play or swap the selected card |
| ← → | Move the selection |
| Enter or Space | Play the selected card |
| X | Swap the selected card |
| 1–6 | Play that hand slot directly |

## Self-tests

The engine is DOM-free, so full AI-vs-AI matches run headlessly in Node: every difficulty completes matches with a decided winner, hand sizes stay sane, plays per lantern stay bounded, and the same seed reproduces the same result. The table itself was also click-tested in headless Chromium (start a match, play cards, turns cycle, scores update).

## Screenshots

See `screenshots/` — the mid-duel table (cover), the title screen, and the victory and defeat screens.

## License

MIT — see `LICENSE`.
