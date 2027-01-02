// Runs the real index.html without a browser: a stand-in page whose canvas draws nothing but keeps track of
// where each picture lands. For checks that need to know what is drawn and where, or what the game does next.
// Options: saved (what is in the save), hash, sdk (a stand-in Poki), crazy (a stand-in CrazyGames), safe (notch width). G.pads holds gamepads.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT } = require('./engine');
const nothing = () => {};

function canvas(G, main) {
  let m = [1, 0, 0, 1, 0, 0]; const stack = [], props = { globalAlpha: 1 };
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const c = { width: 300, height: 150, style: {}, addEventListener: main ? G.listen : nothing, toBlob: nothing, toDataURL: () => '', getBoundingClientRect: () => ({ left: 0, top: 0, width: G.w, height: G.h }) };
  const own = {
    save() { stack.push([m, { ...props }]); }, restore() { const s = stack.pop(); if (!s) return; m = s[0]; for (const k in props) delete props[k]; Object.assign(props, s[1]); },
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
  const ctx = new Proxy(props, { get: (t, k) => (k in own ? own[k] : k in t ? t[k] : nothing), set: (t, k, v) => { t[k] = v; return true; } });
  c.getContext = () => ctx; return c;
}
// Sound that makes no noise but remembers what every volume was set to.
function audio(now) {
  const param = () => { const p = { value: 1, cancelScheduledValues: nothing }; for (const k of ['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) p[k] = (v) => { p.value = v; }; return p; };
  const node = () => { const n = {}; for (const k of ['gain', 'frequency', 'detune', 'Q', 'offset', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release', 'playbackRate']) n[k] = param(); n.connect = n.start = n.stop = n.disconnect = nothing; return n; };
  return function () {
    const A = { state: 'suspended', sampleRate: 100, destination: {}, get currentTime() { return now() / 1000; }, resume() { A.state = 'running'; return Promise.resolve(); }, suspend() { A.state = 'suspended'; return Promise.resolve(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
    for (const k of ['DynamicsCompressor', 'Gain', 'BiquadFilter', 'ConstantSource', 'Oscillator', 'BufferSource']) A['create' + k] = node;
    return A;
  };
}
function openGame({ w = 844, h = 390, dpr = 2, query = '', touch = true, saved, hash = '', sdk, crazy, safe = 0 }) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), on = {}, store = {}, timers = []; let next = null, time = 0, ids = 0;
  if (saved !== undefined) store['floor-is-lying-v2'] = typeof saved === 'string' ? saved : JSON.stringify(saved);
  const listen = (n, f) => { (on[n] = on[n] || []).push(f); }, el = () => ({ style: {}, appendChild: nothing, addEventListener: nothing });
  const G = { w, h, onImage: null, made: [], pads: [], focused: true, listen }; G.canvas = canvas(G, true);
  const win = { innerWidth: w, innerHeight: h, devicePixelRatio: dpr, console, addEventListener: listen, location: { search: query, hash, pathname: '/', origin: 'http://localhost', href: 'http://localhost/' + query }, history: { replaceState: nothing },
    navigator: { maxTouchPoints: touch ? 5 : 0, getGamepads: () => { if (G.pads === 'forbidden') throw new Error('SecurityError'); return G.pads; } }, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } }, performance: { now: () => time }, setTimeout: (f, ms) => { timers.push({ at: time + ms, f, id: ++ids }); return ids; }, clearTimeout: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); }, AudioContext: audio(() => time), setInterval: nothing,
    matchMedia: () => ({ matches: touch, addEventListener: nothing }), getComputedStyle: () => ({ getPropertyValue: () => safe + 'px' }), requestAnimationFrame: (f) => { next = f; },
    document: { hidden: false, hasFocus: () => G.focused, getElementById: () => G.canvas, createElement: (n) => { if (n !== 'canvas') return el(); const c = canvas(G); G.made.push(c); return c; }, documentElement: el(), head: el(), body: el(), addEventListener: listen } };
  if (sdk) win.PokiSDK = sdk; if (crazy) win.CrazyGames = { SDK: crazy };
  win.window = win; vm.createContext(win);
  // The game keeps everything to itself, so this copy gets one extra line at the end that lets a test look inside.
  for (const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(s[1].replace(/\}\)\(\);\s*$/, ';window.peek=function(code){ return eval(code); };})();'), win);
  G.peek = (code) => win.peek(code); G.saved = () => JSON.parse(store['floor-is-lying-v2']);
  G.frame = (ms = 1000 / 60) => { time += ms; timers.filter((t) => t.at <= time).forEach((t) => { if (timers.includes(t)) { timers.splice(timers.indexOf(t), 1); t.f(); } }); const f = next; next = null; f(time); };
  G.frames = (n, ms) => { while (n-- > 0) G.frame(ms); };
  G.fire = (name, e) => (on[name] || []).forEach((f) => f({ preventDefault: nothing, ...e }));
  G.hide = (yes) => { win.document.hidden = yes; G.fire('visibilitychange'); };
  G.resize = (nw, nh) => { G.w = win.innerWidth = nw; G.h = win.innerHeight = nh; G.fire('resize'); };
  G.press = (code) => { G.key(code, true); G.key(code, false); };
  G.key = (key, down) => (on[down ? 'keydown' : 'keyup'] || []).forEach((f) => f({ key, code: key, preventDefault: nothing }));
  return G;
}
module.exports = { openGame };
