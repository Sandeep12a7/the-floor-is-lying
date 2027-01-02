# AGENTS.md

The Floor Is Lying is a browser troll platformer. You walk to the exit while fake floors, runaway doors, flipped controls, saws, and other traps try to kill you. There are 25 campaign levels in 5 worlds (Dusk, Tide, Ember, Midnight, Eclipse), a 32x18 level maker, and a shareable result screen. Play the live build at https://the-floor-is-lying.vercel.app

## Stack and folder map

Plain HTML, CSS, and JavaScript on a canvas. No bundler, no `package.json`, no dependencies. Do not add a root `package.json` or a `public/` folder: either could change what Vercel deploys. Physics runs on a fixed 1/60 s step.

- `index.html` — the whole game, **built from `src/`**. Don't edit it by hand: change `src/`, then run `node tools/build.js` and commit both.
- `src/` — source pieces, joined in the order listed in `tools/build.js`. `engine/` and `levels/` must stay free of browser code. Campaign levels are `LEVEL_DEFS` in `src/levels/campaign.js`. `compile()` turns each def into a playable level. Tiles: `P` start, `D` exit, `K` checkpoint, `#` solid, `^` spikes. One screen is 32x18 tiles; levels can be wider or taller. All art is drawn in code (`src/art/`) and all sound is synthesised (`src/audio/`).
- `scripts/validate-levels.js` — parses `index.html`, compiles all 25 levels, and checks each has a start and an exit.
- `tools/` — build script and extra checks (see below).
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og.png` — install / share assets.
- `README.md` — player-facing docs. `docs/screenshots/` — README images.

Leave `index.html` `<head>` meta / Open Graph tags unchanged unless asked.

## Run, build, test

After changing `src/`, join it into `index.html` (Node only, nothing to install):

```bash
node tools/build.js
```

Vercel runs no build; it serves the committed `index.html`. To play locally, from the repo root:

```bash
python3 -m http.server 8000
```

Then open http://127.0.0.1:8000

Validate level data (must exit 0):

```bash
node scripts/validate-levels.js
```

Expected output starts with `OK: 25 levels parsed, each with a start and exit` and lists levels 1–25.

Extra checks:

```bash
node tools/build.js --check        # index.html matches src/
node tools/check-levels.js         # fairness and layout rules for levels marked rebuilt:true
node tools/replay.js               # all 25 levels can be beaten from every checkpoint, old shared links move the same
node --test tools/checks.test.js   # the checks above fail when they should
node --test tools/frames.test.js   # phones copy big pictures pixel for pixel, and nothing big is built mid-play (no browser)
node --test tools/game.test.js     # saves, menus, gamepad, ads, level links (no browser)
node --test tools/slow.test.js     # slow phones get fewer pixels only if that helps (no browser)
node tools/playtest.js             # clears levels 1-3 with real keys and touches
node tools/flows.js                # old saves, checkpoints, friend links, maker, with real keys
node tools/shots.js                # opens all 25 levels, takes screenshots to look at
node tools/perf.js --load          # load time and size; --fps for frame rate; --soak 10 for memory
```

The last four need Playwright installed somewhere outside this repo. After changing a level, record a new winning run with `node tools/record.js <level>`, and `<level>@<checkpoint>` for each checkpoint in it. Never regenerate `tools/fixtures/links.json`: it pins how already shared links play.

## Jump to any level

- `?level=N` opens campaign level N (`1`–`25`). Saved progress is not changed. Values outside that range clamp.
- `?edit` opens the level maker.
- `?result=N` opens the result screen with N deaths. Add `&giveup` for the give-up headline.

To playtest all 25 levels: run the validator, then open `?level=1` through `?level=25`. On each page the HUD must show that level number and name, the canvas must draw, and the console must stay clean.

## Verify before saying done

Run this checklist and paste the output. Do not claim done without it.

1. Local load: with the server running, open http://127.0.0.1:8000. The canvas game must appear (title / level 1 HUD), not a blank page.
2. Level 1 playable: move with arrows or A/D and jump with Space / Up / W. The player must move and the timer must start.
3. Console: no errors on load or while playing level 1.
4. Level count: `node scripts/validate-levels.js` still reports 25 levels.

If gameplay changed, also open `?level=N` for every level you touched.

## Deploy

Vercel is connected to this GitHub repo. A push to `main` deploys production at https://the-floor-is-lying.vercel.app. Never merge to `main` (the default branch) without the owner's OK. After a deploy, open the live site and confirm the game still loads.

## Rules

- Keep diffs small.
- Never edit checks, this file's checklist, or `scripts/validate-levels.js` just to make them pass.
- No secrets in the repo.
- Do not change level design unless asked.
