# Lullock — the bedtime puzzle that dims you to sleep

[![Competition](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/m1651/makefun-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/m1651/makefun-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** is an original bedtime puzzle that runs offline in a desktop browser from static files — no network requests, no libraries, everything drawn and sounded by its own code.

## Play

Open `game/index.html` (or serve `game/` with `node serve.ts` and open http://localhost:8080). One slow turning: drag the gold crescent moon around the ring — gently — or use the arrow keys, and gather the three dream motes into its hollow. As each mote settles, the night deepens and the low hum grows quieter. When all three are cradled, the moon eases home to the top of the ring and the session closes on a short breathing cue: three slow breaths, in and out, then good night.

No score. No timer. No fail state. Nothing to rush.

## How it works

- `game/src/config.js` — the calm numbers: speeds, dimming, gains, breath timing, palette
- `game/src/world.js` — the puzzle state: the turning piece, the three motes, the phases from title to good night
- `game/src/render.js` — canvas drawing: night sky, ring, crescent, motes, breathing circle
- `game/src/input.js` — pointer dragging and arrow keys, always at the piece's own gentle pace
- `game/src/audio.js` — every sound synthesized with WebAudio: a low hum that quiets, one soft chime per mote
- `game/src/shots.js` — deterministic scenes behind `?shot=start|mid|breathe`
- `game/src/random.js` — seeded random numbers, so the sky is the same every time
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
