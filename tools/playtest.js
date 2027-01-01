#!/usr/bin/env node
// Clear levels 1 to 3 from a fresh save, with real key presses or finger touches only.
// The bot may look at the game state, but it never changes it. Proof is the game's own save file.
//   node tools/playtest.js [desktop|phone]
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, serve, DESKTOP, phone, openPage, readSave, OUT } = require('./lib/browser');
const JUMP_AT = { 1: [[10.6, 11.4]], 2: [[7.9, 8.7], [15.6, 16.5], [22.4, 23.3]], 3: [[11.2, 12.2], [22.3, 23.2]] };
const KEY = { l: 'ArrowLeft', r: 'ArrowRight', j: 'Space' };
const FINGER = { l: { x: 45, y: 330, id: 3 }, r: { x: 150, y: 330, id: 1 }, j: { x: 790, y: 330, id: 2 } };

function decide(o, held) {
  if (o.n === 3) { // step under each block, back off, then hop over it
    const k = o.x < 17 ? 0 : 1;
    if (o.tr[k] === 1) return 'l';
    if (o.tr[k] === 0) return 'r';
  }
  if (!o.g) return held.includes('j') ? 'rj' : 'r';
  return JUMP_AT[o.n].some(([a, b]) => o.x >= a && o.x <= b) ? 'rj' : 'r';
}
async function run(browser, url, mode) {
  const errors = [], touch = mode === 'phone', page = await openPage(browser, touch ? phone(844, 390) : DESKTOP, errors, mode);
  await page.goto(url);
  await page.evaluate(() => { const real = window.step; window.step = function (L, s, i) { window.__seen = { n: LEVELS.indexOf(L) + 1, s: s }; return real(L, s, i); }; });
  const cdp = await page.context().newCDPSession(page);
  let held = '';
  const hold = async (want) => {
    for (const k of held) if (!want.includes(k)) await (touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [FINGER[k]] }) : page.keyboard.up(KEY[k]));
    for (const k of want) if (!held.includes(k)) await (touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [FINGER[k]] }) : page.keyboard.down(KEY[k]));
    held = want;
  };
  const look = () => page.evaluate(() => { const o = window.__seen; return o && { n: o.n, x: o.s.p.x / 30, g: o.s.p.g, dead: o.s.dead, won: o.s.won, tr: o.s.tr.map((t) => (t.on ? (t.done ? 2 : 1) : 0)) }; });
  const t0 = Date.now(), won = {};
  while (Date.now() - t0 < 45000 && !won[3]) {
    const o = await look();
    if (o && o.won && !won[o.n]) { won[o.n] = ((Date.now() - t0) / 1000).toFixed(1) + ' s'; await page.screenshot({ path: path.join(OUT, 'playtest-' + mode + '-' + o.n + '.png') }); }
    if (o && (o.dead || o.won)) { await hold(''); await page.waitForTimeout(20); continue; }
    if (o && o.n > 3) break;
    await hold(o ? decide(o, held) : 'r');
    await page.waitForTimeout(6);
  }
  await hold('');
  const save = await readSave(page), ok = [0, 1, 2].every((i) => save.stars && save.stars[i] > 0) && !errors.length;
  console.log((ok ? 'OK: ' : 'FAIL: ') + mode + ' cleared ' + JSON.stringify(won) + ', saved stars ' + JSON.stringify(save.stars || {}) + ', deaths ' + (save.totalDeaths || 0) + ', console errors ' + errors.length);
  errors.slice(0, 3).forEach((e) => console.error('  ' + e));
  await page.context().close();
  return ok;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), browser = await launch(), modes = process.argv[2] ? [process.argv[2]] : ['desktop', 'phone'];
  let ok = true;
  for (const m of modes) ok = (await run(browser, srv.url, m)) && ok;
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FAIL: ' + e.message); process.exit(1); });
