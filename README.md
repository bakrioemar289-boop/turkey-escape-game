# turkey-escape-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/bakrioemar289-boop/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/bakrioemar289-boop/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run: Thanksgiving Escape — a complete, original turkey escape game. You are the turkey, and Thanksgiving dinner is coming for you: dodge the falling carving knives, catch the corn, jump the farmer who chases you across the farmyard and the oven waiting in the kitchen, and run 600 metres to escape. Three stages (Farmyard, Barn, Kitchen) grow faster and harder; the HUD shows score, distance, lives and stage; the title screen, pause screen and the caught / escaped end screens all restart with Space or a click. Sound is synthesized live with WebAudio — no audio files, no network.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Move with ← → or A D, jump with Space, ↑ or W, pause with P, mute with M.

## Files

- `game/` — the playable game as static files (index.html + ES modules, no build step, no network requests)
- `game/src/` — the game's own source: config, world rules, renderer, input, sound, screenshot staging, boot
- `screenshots/` — 3 real renders of the game in a browser (title, play, end)
- `main.ts` — hands the game in: copies game/ and screenshots/ to the output and writes dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards
