# The Floor Is Lying

A troll platformer for the browser. You just walk to the door, except the floor drops, the door runs away, the controls flip and saws show up where nothing was a second ago.

Play it: https://the-floor-is-lying.vercel.app

![Level 1, Warm Welcome](docs/screenshots/start.webp)

## What's in it

- 25 levels in 5 worlds: Dusk, Tide, Ember, Midnight and Eclipse. Each world adds more lies on top of the last.
- Traps include fake floors, floors and ceilings that fall, spikes that pop up, runaway doors, fake doors, saws, crushers and spots that flip your left and right.
- Up to 3 stars per level: one for clearing it, one for 3 deaths or fewer, one for finishing in under 20 seconds.
- Level maker. Build a trap level on a 32x18 grid, beat it yourself, then share it as a link. Whoever opens the link lands straight in your level.
- Result screen at the end of a run with your death count, a Post on X button and a Save image button.
- Works on phones with on-screen controls. Hold the phone sideways; upright it asks you to rotate.
- Keyboard, touch and gamepad.
- Sound effects and music are generated in the browser, no audio files.
- Progress is saved in the browser.

![The result screen after a run](docs/screenshots/result-screen.webp)

## Controls

| Action | Keys |
| --- | --- |
| Move | Left/Right arrows or A/D |
| Jump | Up arrow, W, Space or Z |
| Restart level | R |
| Pause | P or Esc |
| Mute sound effects | M |

On phones, use the buttons on screen.

![Playing on a phone](docs/screenshots/mobile.webp)

## Level maker

Open it from the pause menu or the result screen, or go straight to `?edit`. Click or drag to place tiles. With a keyboard, arrows move the cursor, Space places, Q/E or 1-0 switch tools, T tests and Esc leaves. Shared levels live in the link itself (`#L=...`), so there's no server or database behind them.

## Run it locally

The game ships as one `index.html` plus a few icons, with no dependencies. Its source is in `src/`; after changing it, run `node tools/build.js` to rebuild `index.html`. Serve the folder with anything:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. You can also open `index.html` directly.

## Tech

Plain HTML, CSS and JavaScript on a canvas. The physics runs on a fixed 1/60 s step. There's a small adapter for the Poki and CrazyGames SDKs that does nothing unless the game is running on one of those sites.

## Deploy

Hosted on Vercel. Pushing to `main` deploys it.
