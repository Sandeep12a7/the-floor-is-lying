#!/usr/bin/env node
// Find a winning run for campaign levels with an A* search over real inputs.
//   node tools/record.js 5 11 12     search those levels, save wins to tools/fixtures/runs.json
// Options: --hold N (steps per choice), --secs N (limit per level), --out file
'use strict';
const fs = require('fs');
const path = require('path');
const { load, encodeRun, decodeRun, play, ROOT } = require('./lib/engine');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const HOLD = +opt('hold', 6), SECS = +opt('secs', 20), W = +opt('w', 1.3), OUT = opt('out', path.join(ROOT, 'tools', 'fixtures', 'runs.json'));
const E = load(), T = E.T, KEYS = ['r', 'rj', '-', 'j', 'l', 'lj'];
const INP = KEYS.map((k) => ({ l: k.includes('l'), r: k.includes('r'), j: k.includes('j') }));

// Runaway doors: first reach each trigger zone, then the door.
function heuristic(L) {
  const doors = L.traps.map((t, i) => [t, i]).filter((q) => q[0].type === 'door');
  const gap = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx) / 260, Math.max(0, ay - by) / 600) * 60;
  return (s) => {
    let x = s.p.x, y = s.p.y, sum = 0, dx = s.door.x, dy = s.door.y;
    for (const [t, i] of doors) {
      if (!s.tr[i].on) {
        const z = t.trig, nx = Math.max(z.x - 10, Math.min(x, z.x + z.w)), ny = Math.min(y, z.y + z.h - 24);
        sum += gap(x, y, nx, ny) + 1; x = nx; y = ny;
      }
      dx = t.tx; dy = t.ty;
    }
    return (sum + gap(x, y, dx + 5, dy + 36)) * W;
  };
}
function key(s) {
  const p = s.p;
  let k = (p.x / 12 | 0) + ',' + (p.y / 10 | 0) + ',' + Math.round(p.vx / 130) + ',' + Math.round(p.vy / 170) + ',' + (p.g ? 1 : 0) + (p.pj ? 1 : 0) + (s.inv ? 1 : 0) + ',' + (s.door.x / 40 | 0);
  for (const t of s.tr) k += ',' + (t.on ? (t.done ? 2 : 1) : 0) + (t.ox / 30 | 0) + '.' + (t.oy / 30 | 0) + (t.dir > 0 ? '+' : '-');
  return k;
}
function search(L) {
  const t0 = Date.now(), seen = new Set(), B = [], h = heuristic(L);
  const put = (s, pa, a) => { const f = Math.round(s.f + h(s)); (B[f] || (B[f] = [])).push({ s, pa, a }); return f; };
  put(E.newState(L), null, -1);
  for (let f = 0, n = 0; f < 4000;) {
    const b = B[f];
    if (!b || !b.length) { f++; continue; }
    const q = b.pop();
    for (let a = 0; a < 6; a++) {
      const s = E.cloneState(q.s);
      for (let i = 0; i < HOLD && !s.dead && !s.won; i++) E.step(L, s, INP[a]);
      if (s.won) {
        const path = [a]; let x = q;
        while (x.pa) { path.push(x.a); x = x.pa; }
        const keys = []; path.reverse().forEach((c) => { for (let i = 0; i < HOLD; i++) keys.push(KEYS[c]); });
        return encodeRun(keys.slice(0, s.f));
      }
      if (s.dead) continue;
      const k = key(s);
      if (seen.has(k)) continue;
      seen.add(k); f = Math.min(f, put(s, q, a));
    }
    if (!(++n % 64) && Date.now() - t0 > SECS * 1000) return null;
  }
  return null;
}
const runs = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
args.map(Number).forEach((n) => {
  const L = E.LEVELS[n - 1], run = search(L);
  if (!run) { console.log(n + '. ' + L.def.name + ': no run found in ' + SECS + ' s'); return; }
  const r = play(E, L, decodeRun(run));
  runs[n] = { name: L.def.name, run: run, hash: r.hash };
  console.log(n + '. ' + L.def.name + ': ' + (r.state.won ? 'WON' : 'NOT WON') + ' in ' + (r.state.f / 60).toFixed(2) + ' s');
});
fs.writeFileSync(OUT, JSON.stringify(runs, null, 1) + '\n');
