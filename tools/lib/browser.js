// Shared set-up for browser checks. Playwright is used from wherever it is already installed, never added to this repo.
// Set PLAYWRIGHT (library folder) or CHROMIUM (browser program) to override what is found.
'use strict';
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { ROOT } = require('./engine');
const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const ls = (d) => { try { return fs.readdirSync(d).map((n) => path.join(d, n)); } catch (e) { return []; } };

function playwright() {
  const places = [process.env.PLAYWRIGHT, 'playwright', 'playwright-core'];
  [path.join(LOCAL, 'npm-cache', '_npx'), path.join(os.homedir(), '.npm', '_npx')].forEach((d) => ls(d).forEach((p) => places.push(path.join(p, 'node_modules', 'playwright'), path.join(p, 'node_modules', 'playwright-core'))));
  for (const p of places) { if (!p) continue; try { return require(p); } catch (e) { /* try the next place */ } }
  throw new Error('Playwright not found. Install it outside this repo, or set PLAYWRIGHT to its folder.');
}
function chromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const num = (p) => +(/-(\d+)$/.exec(p) || [])[1] || 0;
  const dirs = ls(path.join(LOCAL, 'ms-playwright')).filter((p) => /chromium-\d+$/.test(p)).sort((a, b) => num(b) - num(a));
  for (const d of dirs) for (const s of ls(d)) { const exe = path.join(s, 'chrome.exe'); if (fs.existsSync(exe)) return exe; }
  return undefined; // let Playwright use its own
}
// The full browser in headless mode, so the graphics card is used when there is one.
function launch() {
  return playwright().chromium.launch({ executablePath: chromium(), args: ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist'].concat(process.platform === 'win32' ? ['--use-angle=d3d11'] : []) });
}
// Serves the repo like the live site does: compressed.
function serve() {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    let b = fs.readFileSync(f); const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' };
    if (/html|js|json/.test(h['Content-Type'])) { b = zlib.brotliCompressSync(b); h['Content-Encoding'] = 'br'; }
    r.writeHead(200, h); r.end(b);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: 'http://127.0.0.1:' + srv.address().port + '/', close: () => srv.close() })));
}
const DESKTOP = { viewport: { width: 1280, height: 720 } };
const phone = (w, h, d) => ({ viewport: { width: w, height: h }, deviceScaleFactor: d || 2, isMobile: true, hasTouch: true });
async function openPage(browser, opts, errors, tag) {
  const page = await (await browser.newContext(opts)).newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push(tag + ': ' + e.message));
  return page;
}
const SAVE = 'floor-is-lying-v2';
const readSave = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), SAVE);
module.exports = { launch, serve, DESKTOP, phone, openPage, readSave, SAVE, OUT: path.join(os.tmpdir(), 'floor-is-lying-checks') };
