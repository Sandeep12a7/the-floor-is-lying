// Runs the real index.html without a browser: a stand-in page whose canvas draws nothing but keeps track of
// where each picture lands. For checks that only need to know what is drawn and where.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT } = require('./engine');
const nothing = () => {};

function canvas(G, main) {
  let m = [1, 0, 0, 1, 0, 0], stack = [];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const c = { width: 300, height: 150, style: {}, addEventListener: nothing, toBlob: nothing, toDataURL: () => '', getBoundingClientRect: () => ({ left: 0, top: 0, width: G.w, height: G.h }) };
  const own = {
    save() { stack.push(m); }, restore() { m = stack.pop() || m; },
    setTransform(...a) { m = a; }, translate(x, y) { m = mul(m, [1, 0, 0, 1, x, y]); }, scale(x, y) { m = mul(m, [x, 0, 0, y, 0, 0]); },
    rotate(r) { m = mul(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]); },
    measureText: (s) => ({ width: String(s).length * 9 }), createLinearGradient: () => ({ addColorStop: nothing }), createRadialGradient: () => ({ addColorStop: nothing }),
    drawImage(im, ...a) {
      if (!main || !G.onImage) return;
      const [, , sw, sh, dx, dy, dw, dh] = a.length === 8 ? a : [0, 0, im.width, im.height, a[0], a[1], a[2] === undefined ? im.width : a[2], a[3] === undefined ? im.height : a[3]];
      const x = m[0] * dx + m[4], y = m[3] * dy + m[5], w = m[0] * dw, h = m[3] * dh, whole = (v) => Math.abs(v - Math.round(v)) < 0.01;
      const seen = (p, s, max) => Math.max(0, Math.min(max, Math.max(p, p + s)) - Math.max(0, Math.min(p, p + s)));
      G.onImage({ w: im.width, h: im.height, x, y, area: seen(x, w, c.width) * seen(y, h, c.height), copy: !m[1] && !m[2] && Math.abs(w / sw - 1) < 1e-6 && Math.abs(h / sh - 1) < 1e-6 && whole(x) && whole(y) });
    }
  };
  const ctx = new Proxy({}, { get: (t, k) => (k in own ? own[k] : k in t ? t[k] : nothing), set: (t, k, v) => { t[k] = v; return true; } });
  c.getContext = () => ctx; return c;
}
function openGame({ w, h, dpr, query, touch = true }) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), on = {}, store = {}; let next = null, time = 0;
  const listen = (n, f) => { (on[n] = on[n] || []).push(f); }, el = () => ({ style: {}, appendChild: nothing, addEventListener: nothing });
  const G = { w, h, onImage: null, made: [] }; G.canvas = canvas(G, true);
  const win = { innerWidth: w, innerHeight: h, devicePixelRatio: dpr, console, addEventListener: listen, location: { search: query, hash: '', href: 'http://localhost/' + query }, history: { replaceState: nothing },
    navigator: { maxTouchPoints: touch ? 5 : 0 }, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } }, performance: { now: () => time }, setTimeout: nothing, clearTimeout: nothing, setInterval: nothing,
    matchMedia: () => ({ matches: touch, addEventListener: nothing }), getComputedStyle: () => ({ getPropertyValue: () => '0px' }), requestAnimationFrame: (f) => { next = f; },
    document: { hidden: false, getElementById: () => G.canvas, createElement: (n) => { if (n !== 'canvas') return el(); const c = canvas(G); G.made.push(c); return c; }, documentElement: el(), head: el(), body: el(), addEventListener: listen } };
  win.window = win; vm.createContext(win);
  for (const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(s[1], win);
  G.frame = () => { time += 1000 / 60; const f = next; next = null; f(time); };
  G.key = (key, down) => (on[down ? 'keydown' : 'keyup'] || []).forEach((f) => f({ key, code: key, preventDefault: nothing }));
  return G;
}
module.exports = { openGame };
