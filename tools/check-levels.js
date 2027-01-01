#!/usr/bin/env node
// Extra level rules, on top of scripts/validate-levels.js. They apply to levels marked rebuilt:true.
'use strict';
const { load } = require('./lib/engine');
const MIN_WARN = 18; // steps, 0.30 s
const DEADLY = ['fall', 'vanish', 'spikes', 'slide'];
const PHONES = [[844, 390], [667, 375], [932, 430]];

// Same sums as tR() in src/ui/input.js and drawTouch() in src/ui/screens.js.
function buttons(W, H, offX) {
  const r = Math.max(34, Math.min(64, Math.min(W, H) * 0.11)), y = H - r * 1.25 - 6, lx = r * 1.15 + 6, jr = r * 1.15;
  return [[lx, y, r], [lx + r * 2.2, y, r], [W - Math.max(offX / 2, jr + 8), y, jr]];
}
function startHidden(E, L, W, H) {
  const k = Math.min(W / E.VW, H / E.VH), ox = (W - E.VW * k) / 2, oy = (H - E.VH * k) / 2;
  const x0 = ox + L.start.x * k, y0 = oy + L.start.y * k, x1 = x0 + E.PW * k, y1 = y0 + E.PHT * k;
  return buttons(W, H, ox).some(([cx, cy, r]) => Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(y0 - cy, 0, cy - y1)) < r);
}
function problems(E, L) {
  const d = L.def, w = d.w || 32, h = d.h || 18, out = [];
  d.fill.forEach((f) => { if (f[0] < 0 || f[0] >= h || f[1] < 0 || f[2] >= w || f[1] > f[2]) out.push('tile outside the level size ' + w + 'x' + h + ': ' + JSON.stringify(f)); });
  L.traps.forEach((t, i) => { if (t.trig && DEADLY.includes(t.type) && t.delay < MIN_WARN) out.push('trap ' + i + ' (' + t.type + ') warns for ' + (t.delay / 60).toFixed(2) + ' s, needs 0.30 s'); });
  PHONES.forEach(([W, H]) => { if (startHidden(E, L, W, H)) out.push('start is under a touch button on ' + W + 'x' + H); });
  return out;
}
module.exports = { problems, startHidden };

if (require.main === module) {
  const E = load(); let bad = 0, old = 0, oldWith = 0;
  E.LEVELS.forEach((L, i) => {
    const p = problems(E, L);
    if (!L.def.rebuilt) { old++; if (p.length) oldWith++; return; }
    p.forEach((m) => { bad++; console.error('FAIL: ' + (i + 1) + '. ' + L.def.name + ': ' + m); });
  });
  if (bad) process.exit(1);
  console.log('OK: ' + (E.LEVELS.length - old) + ' rebuilt levels follow the rules');
  if (old) console.log('Not enforced yet: ' + old + ' old levels, ' + oldWith + ' of them break at least one rule');
}
