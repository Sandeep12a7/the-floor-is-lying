#!/usr/bin/env node
// Player journeys that the level checks can't see: old saves, checkpoints, the 12-death way out, friend links, menus.
// Real keys only. The page is watched, never changed, except where a recorded run does the walking.
//   node tools/flows.js
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, serve, DESKTOP, openPage, readSave, SAVE } = require('./lib/browser');
const { ROOT, load, decodeRun } = require('./lib/engine');
const { loadMaker } = require('./lib/maker');
const runs = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fixtures', 'runs.json'), 'utf8'));
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'OK:   ' : 'FAIL: ') + text); };
const watch = () => { const real = window.step; window.step = (L, s, i) => { const k = window.__run && s.f < window.__run.length && LEVELS.indexOf(L) === window.__lv ? window.__run[s.f] : i; window.__s = s; window.__n = LEVELS.indexOf(L) + 1; return real(L, s, k); }; };
const state = (p) => p.evaluate(() => window.__s && { n: window.__n, cp: window.__s.cp, f: window.__s.f, dead: window.__s.dead, won: window.__s.won, x: window.__s.p.x / 30 });
const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000, polling: 16 }).then(() => true, () => false);

async function main() {
  const srv = await serve(), browser = await launch(), errors = [];
  const open = async (query, save) => { const p = await openPage(browser, DESKTOP, errors, query || 'home'); if (save) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [SAVE, JSON.stringify(save)]); await p.goto(srv.url + query); await p.evaluate(watch); return p; };
  const walk = (p, key, lv) => p.evaluate(([r, n]) => { window.__run = r; window.__lv = n; }, [decodeRun(runs[key].run), lv - 1]);

  // A save from before the overhaul, on level 8 with stars: keep everything except the stars.
  let p = await open('', { unlocked: 8, best: { 0: 0, 3: 7 }, stars: { 0: 3, 3: 1 }, sfx: false, music: true, totalDeaths: 41, draft: '1a576', editorSeen: true });
  await p.waitForTimeout(900); await p.keyboard.press('Enter');
  const on8 = await until(p, () => window.__n === 8);
  await p.waitForTimeout(800); // the curtain has to be open
  await walk(p, '8', 8); await p.keyboard.press('KeyR');
  const won8 = await until(p, () => window.__s.won && window.__n === 8); await p.waitForTimeout(150);
  let s = await readSave(p);
  say(on8 && won8, 'returning player: Continue opens level 8 and it can be won');
  say(s.unlocked === 9 && s.totalDeaths === 41 && s.sfx === false && s.draft === '1a576', 'old save keeps levels, deaths, settings and the maker draft');
  say(JSON.stringify(Object.keys(s.stars)) === '["7"]', 'old stars are cleared, new ones are saved: ' + JSON.stringify(s.stars));
  await p.context().close();

  // Checkpoint: die after it and come back to it. After 12 deaths there, pause offers a way past the level.
  p = await open('?level=2'); await walk(p, '2', 2); await p.keyboard.press('KeyR');
  const reached = await until(p, () => window.__s.cp === 1 && window.__s.p.g); await p.evaluate(() => { window.__run = null; });
  await p.keyboard.down('ArrowLeft'); let back = true;
  for (let i = 0; i < 12; i++) { await until(p, () => window.__s.dead); await until(p, () => !window.__s.dead); const st = await state(p); back = back && st.cp === 1 && st.x > 28; }
  await p.keyboard.up('ArrowLeft');
  say(reached && back, 'dying after a checkpoint brings you back to it, 12 times out of 12');
  await p.keyboard.press('KeyP'); await p.waitForTimeout(100); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(60); await p.keyboard.press('Enter');
  const skipped = await until(p, () => window.__n === 3); s = await readSave(p);
  say(skipped && !s.stars[1] && s.unlocked === 3, 'bribing the floor after 12 deaths opens level 3 and gives no stars');
  await p.context().close();

  // A friend's level: opens from the link, can be won, and leads back to the main game.
  const M = loadMaker(load()); p = await open('#L=' + M.edEncode(M.edBlank())); await p.keyboard.down('ArrowRight');
  const beat = await until(p, () => window.__s && window.__s.won && window.__n === 0); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1600);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(60); await p.keyboard.press('Enter');
  say(beat && await until(p, () => window.__n === 1), "a friend's link opens, can be won, and leads back to level 1");
  await p.context().close();

  // The maker: test your own level, beat it, and the draft is stored as beaten.
  p = await open('?edit'); await p.waitForTimeout(300); await p.keyboard.press('KeyT'); await p.waitForTimeout(500); await p.keyboard.down('ArrowRight');
  await until(p, () => window.__s && window.__s.won); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1900); s = await readSave(p);
  say(!!s.draft && s.draft === s.draftOk, 'maker: a level you beat can be shared');
  await p.context().close();

  say(!errors.length, 'console errors: ' + errors.length); errors.slice(0, 3).forEach((e) => console.error('  ' + e));
  await browser.close(); srv.close(); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error('FAIL: ' + e.message); process.exit(1); });
