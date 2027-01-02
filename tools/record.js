#!/usr/bin/env node
// Find a winning run for campaign levels with an A* search over real inputs.
//   node tools/record.js 5 11 12     search those levels, save wins to tools/fixtures/runs.json
//   node tools/record.js 11@1        only from its first checkpoint
// Options: --secs N (limit per start point), --out file
'use strict';
const fs = require('fs');
const path = require('path');
const { load, encodeRun, decodeRun, play, ROOT } = require('./lib/engine');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const SECS = +opt('secs', 12), OUT = opt('out', path.join(ROOT, 'tools', 'fixtures', 'runs.json'));
const E = load(), T = E.T, KEYS = ['r', 'rj', '-', 'j', 'l', 'lj'];
const INP = KEYS.map((k) => ({ l: k.includes('l'), r: k.includes('r'), j: k.includes('j') }));

// Places to pass through, in order, for levels where "go to the door" is not enough: {"15":[[col,row],...]}
const wayFile = path.join(ROOT, 'tools', 'fixtures', 'ways.json');
const WAYS = fs.existsSync(wayFile) ? JSON.parse(fs.readFileSync(wayFile, 'utf8')) : {};
const gap = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx) / 260, Math.max(0, ay - by) / 420, (by - ay) / 800) * 60;

// Runaway doors: first reach each trigger zone, then the door.
function heuristic(L, ways) {
  const doors = L.traps.map((t, i) => [t, i]).filter((q) => q[0].type === 'door'), cum = [0];
  for (let i = ways.length - 1; i > 0; i--) cum.unshift(cum[0] + gap(ways[i - 1][0] * T, ways[i - 1][1] * T, ways[i][0] * T, ways[i][1] * T));
  return (s, w) => {
    let x = s.p.x, y = s.p.y, sum = 0, dx = s.door.x, dy = s.door.y;
    if (w < ways.length) { sum = gap(x, y, ways[w][0] * T + 5, ways[w][1] * T + 6) + cum[w] + 60; x = ways[ways.length - 1][0] * T; y = ways[ways.length - 1][1] * T; }
    for (const [t, i] of doors) {
      if (!s.tr[i].on) {
        const z = t.trig, nx = Math.max(z.x - 10, Math.min(x, z.x + z.w)), ny = Math.min(y, z.y + z.h - 24);
        sum += gap(x, y, nx, ny) + 1; x = nx; y = ny;
      }
      dx = t.tx; dy = t.ty;
    }
    return sum + gap(x, y, dx + 5, dy + 36);
  };
}
function clockOf(L) { // levels with a rhythm: the moment matters as well as the place
  const c = L.traps.map((t) => (t.type === 'piston' ? t.beats.length * 30 : t.type === 'sway' && (t.ax || t.ay) ? t.period : t.type === 'hop' ? t.period : t.type === 'phase' ? t.n * t.len : 0));
  return Math.max(0, ...c);
}
function keyer(L) {
  const clock = clockOf(L), echo = L.traps.some((t) => t.type === 'echo');
  return (s, w) => {
    const p = s.p;
    let k = (p.x / 12 | 0) + ',' + (p.y / 10 | 0) + ',' + Math.round(p.vx / 130) + ',' + Math.round(p.vy / 170) + ',' + (p.g ? 1 : 0) + (p.pj ? 1 : 0) + (s.inv ? 1 : 0) + s.gs + ',' + w + ',' + (s.door.x / 40 | 0);
    if (clock) k += ',' + ((s.f % clock) / 20 | 0);
    if (echo) k += ',' + (s.f / 20 | 0);
    L.traps.forEach((t, i) => { const q = s.tr[i]; if (t.type === 'sway' || t.type === 'piston' || t.type === 'phase' || t.type === 'hop' || t.type === 'echo') return; k += ',' + (q.on ? (q.done ? 2 : 1) : 0) + (q.ox / 30 | 0) + '.' + (q.oy / 30 | 0) + (q.dir > 0 ? '+' : '-') + (q.lit ? 'L' : '') + (q.open ? 'O' : '') + (q.k || '') + (t.type === 'lift' ? 'w' + ((q.w || 0) / 7 | 0) : ''); });
    return k;
  };
}
function search(L, n, cp, HOLD, W, secs) {
  let ways = WAYS[n + '@' + cp] || (cp ? [] : WAYS[n] || []);
  const t0 = Date.now(), seen = new Set(), B = [], h = heuristic(L, ways), key = keyer(L);
  const put = (s, w, pa, a) => { const f = Math.round(s.f + W * h(s, w)); (B[f] || (B[f] = [])).push({ s, w, pa, a }); return f; };
  put(E.newState(L, cp), 0, null, -1);
  let top = 0, got = 0; // once enough attempts reach a waypoint, forget the ones still behind it
  for (let f = 0, c = 0; f < 30000;) {
    const b = B[f];
    if (!b || !b.length) { f++; continue; }
    const q = b.pop();
    for (let a = 0; a < 6; a++) {
      const s = E.cloneState(q.s); let w = q.w;
      for (let i = 0; i < HOLD && !s.dead && !s.won; i++) {
        E.step(L, s, INP[a]);
        if (w < ways.length && Math.abs(s.p.x + 10 - ways[w][0] * T - 15) < 30 && Math.abs(s.p.y + 12 - ways[w][1] * T - 15) < 30 && (s.p.g || s.inv)) w++;
      }
      if (s.won) {
        const path = [a]; let x = q;
        while (x.pa) { path.push(x.a); x = x.pa; }
        const keys = []; path.reverse().forEach((c) => { for (let i = 0; i < HOLD; i++) keys.push(KEYS[c]); });
        return encodeRun(keys.slice(0, s.f));
      }
      if (s.dead) { const e = search.dead; e[s.cause] = (e[s.cause] || 0) + 1; continue; }
      if (s.p.x > search.far[0]) search.far = [s.p.x, s.p.y, w]; if (w > search.best[0]) search.best = [w, s.p.x / T | 0, s.p.y / T | 0];
      const k = key(s, w);
      if (seen.has(k)) continue;
      if (w > top) { top = w; got = 0; }
      if (w === top && top && s.p.g && ++got === 60) for (const g in B) B[g] = B[g].filter((e) => e.w === top);
      seen.add(k); f = Math.min(f, put(s, w, q, a));
    }
    if (!(++c % 64) && Date.now() - t0 > secs * 1000) return null;
  }
  return null;
}
const runs = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
args.forEach((arg) => {
  const [n, only] = arg.split('@').map(Number), L = E.LEVELS[n - 1];
  for (let cp = only || 0; cp <= (only === undefined ? L.cps.length : only); cp++) {
    const id = cp ? n + '@' + cp : '' + n; let run = null;
    search.dead = {}; search.far = [0, 0, 0]; search.best = [0];
    for (const [hold, w] of [[6, 2], [10, 6], [6, 6], [4, 2.5]]) { run = search(L, n, cp, hold, w, SECS / 4); if (run) break; }
    if (!run) { console.log(id + '. ' + L.def.name + ': no run found in ' + SECS + ' s. Farthest col ' + (search.far[0] / T).toFixed(1) + ' row ' + (search.far[1] / T).toFixed(1) + ', waypoint ' + JSON.stringify(search.best) + ', deaths ' + JSON.stringify(search.dead) + (runs[id] ? '. Kept the old run.' : '')); continue; }
    const r = play(E, L, decodeRun(run), cp);
    runs[id] = { name: L.def.name, run: run, hash: r.hash };
    console.log(id + '. ' + L.def.name + ': ' + (r.state.won ? 'WON' : 'NOT WON') + ' in ' + (r.state.f / 60).toFixed(2) + ' s');
  }
});
fs.writeFileSync(OUT, JSON.stringify(runs, null, 1) + '\n');
