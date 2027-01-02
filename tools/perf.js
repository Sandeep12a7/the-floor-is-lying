#!/usr/bin/env node
// Load time, size and frame rate. --load or --fps runs just that half. --report prints without failing.
// --soak N plays N minutes and watches memory.
// Close other heavy programs first: frame rates depend on what else the computer is doing.
'use strict';
const { launch, serve, DESKTOP, phone, openPage } = require('./lib/browser');
const report = process.argv.includes('--report'), si = process.argv.indexOf('--soak'), soak = si < 0 ? 0 : +process.argv[si + 1];
let failed = false;
const say = (ok, text) => { if (!ok) failed = true; console.log((ok ? 'OK:   ' : 'MISS: ') + text); };

async function load(browser, url) {
  const ms = []; let req = 0, bytes = 0;
  for (let i = 0; i < 3; i++) {
    const page = await openPage(browser, phone(844, 390, 3), [], 'load'), cdp = await page.context().newCDPSession(page);
    req = 0; bytes = 0; await cdp.send('Network.enable');
    cdp.on('Network.loadingFinished', (e) => { req++; bytes += e.encodedDataLength; });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 94000 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(url, { waitUntil: 'load' });
    ms.push(Math.round(await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now())))))));
    await page.waitForTimeout(300); await page.context().close();
  }
  say(Math.max(...ms) < 2000, 'load on Slow 4G, 4x slower CPU: ' + ms.join(' / ') + ' ms (limit 2000)');
  say(bytes <= 120 * 1024 && req <= 2, 'download: ' + (bytes / 1024).toFixed(1) + ' KB in ' + req + ' requests (limits 120 KB, 2)');
}
async function fps(browser, url, name, opts, slow, min, p95max) {
  const page = await openPage(browser, opts, [], name), cdp = await page.context().newCDPSession(page), rows = [];
  for (const level of [3, 10, 14, 20, 25]) {
    await page.goto(url + '?level=' + level); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); await page.waitForTimeout(600);
    const d = await page.evaluate(() => new Promise((done) => { const out = []; let last = performance.now(); const t0 = last; requestAnimationFrame(function f(n) { out.push(n - last); last = n; n - t0 < 3000 ? requestAnimationFrame(f) : done(out.slice(2)); }); }));
    d.sort((a, b) => a - b); rows.push({ level, avg: 1000 / (d.reduce((a, b) => a + b, 0) / d.length), p95: d[d.length * 0.95 | 0] });
  }
  const worst = rows.reduce((a, b) => (b.avg < a.avg ? b : a)), p95 = Math.max(...rows.map((r) => r.p95));
  say(worst.avg >= min && (!p95max || p95 < p95max), name + ' FPS per world: ' + rows.map((r) => r.avg.toFixed(1)).join(' / ') + ', slowest 5% of frames ' + p95.toFixed(1) + ' ms (needs ' + min + '+' + (p95max ? ', under ' + p95max + ' ms' : '') + ')');
  await page.context().close();
}
async function longRun(browser, url, minutes) {
  const errors = [], page = await openPage(browser, DESKTOP, errors, 'soak'), cdp = await page.context().newCDPSession(page), mb = [];
  await page.goto(url);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
  const until = Date.now() + minutes * 60000; let mark = Date.now() + 30000, i = 0;
  while (Date.now() < until) {
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('Space'); await page.waitForTimeout(120 + (i % 5) * 60); await page.keyboard.up('Space'); await page.waitForTimeout(150 + (i % 7) * 50);
    if (++i % 9 === 0) { await page.keyboard.up('ArrowRight'); await page.waitForTimeout(200); }
    if (Date.now() > mark) { mb.push(await heap()); mark = Date.now() + 30000; }
  }
  mb.push(await heap());
  const half = mb.length >> 1, avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, grow = avg(mb.slice(half)) - avg(mb.slice(0, half) || mb);
  say(grow < 1 && !errors.length, minutes + ' min of play: memory ' + mb[0].toFixed(2) + ' -> ' + mb[mb.length - 1].toFixed(2) + ' MB, second half vs first ' + grow.toFixed(2) + ' MB (limit 1), console errors ' + errors.length);
  await page.context().close();
}
(async () => {
  const srv = await serve(), browser = await launch();
  if (soak) await longRun(browser, srv.url, soak);
  else {
    if (!process.argv.includes('--fps')) await load(browser, srv.url);
    if (!process.argv.includes('--load')) { await fps(browser, srv.url, 'desktop', DESKTOP, 1, 59, 18); await fps(browser, srv.url, 'phone profile (4x slower CPU)', phone(844, 390, 3), 4, 55); }
  }
  await browser.close(); srv.close();
  process.exit(failed && !report ? 1 : 0);
})().catch((e) => { console.error('FAIL: ' + e.message); process.exit(1); });
