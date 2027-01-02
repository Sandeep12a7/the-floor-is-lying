#!/usr/bin/env node
// Open all 25 levels (must draw, no console errors), then photograph each world and the special screens.
// Images go to a temp folder, printed at the end. Look at them: this script can't judge how they look.
'use strict';
const fs = require('fs');
const path = require('path');
const { launch, serve, DESKTOP, phone, openPage, SAVE, OUT } = require('./lib/browser');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), browser = await launch(), errors = []; let count = 0;
  const photo = async (name, opts, query, save, wait) => {
    const page = await openPage(browser, opts, errors, name);
    if (save) await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [SAVE, JSON.stringify(save)]);
    await page.goto(srv.url + query); await page.waitForTimeout(wait || 700);
    await page.screenshot({ path: path.join(OUT, name + '.png') }); count++;
    await page.context().close();
  };
  const all = await openPage(browser, DESKTOP, errors, 'all levels');
  for (let n = 1; n <= 25; n++) {
    await all.goto(srv.url + '?level=' + n); await all.waitForTimeout(150);
    const colours = await all.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4004) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size; });
    if (colours < 10) errors.push('level ' + n + ': the canvas looks blank');
  }
  await all.context().close();
  const busy = [4, 9, 13, 17, 23];
  for (let w = 0; w < 5; w++) { await photo('world' + (w + 1) + '-desktop', DESKTOP, '?level=' + busy[w], null, 2700); await photo('world' + (w + 1) + '-phone', phone(844, 390), '?level=' + busy[w], null, 2700); }
  await photo('start-desktop', DESKTOP, ''); await photo('start-phone', phone(844, 390), '');
  await photo('portrait', phone(390, 844), ''); await photo('short-phone', phone(844, 330), ''); await photo('small-phone', phone(667, 375), '');
  await photo('returning-player', DESKTOP, '', { v: 3, unlocked: 8, stars: { 0: 3 }, best: { 0: 0 }, totalDeaths: 12 });
  await photo('with-portal-sdk', DESKTOP, '?mocksdk'); await photo('result', DESKTOP, '?result=12'); await photo('maker', DESKTOP, '?edit');
  await browser.close(); srv.close();
  errors.forEach((e) => console.error('FAIL: ' + e));
  if (errors.length) process.exit(1);
  console.log('OK: 25 levels draw, ' + count + ' images taken, 0 console errors. Look at them in ' + OUT);
})().catch((e) => { console.error('FAIL: ' + e.message); process.exit(1); });
