// Load the real game rules out of index.html (the same script block the validator reads).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');

function load(file) {
  const html = fs.readFileSync(file || path.join(ROOT, 'index.html'), 'utf8');
  const m = html.match(/<script>\s*(\/\/ ===== The Floor Is Lying — deterministic engine[\s\S]*?)<\/script>/);
  if (!m) throw new Error('engine script not found');
  return new Function(m[1] + '\n;return {LEVEL_DEFS,LEVELS,compile,newState,cloneState,step,T,GW,GH,VW,VH,DT,PH,PW,PHT,WORLDS};')();
}
// A run is text like "r12 rj30 -6": held keys (l, r, j, or - for none) and how many steps.
function decodeRun(run) {
  const out = [];
  run.split(' ').forEach((part) => {
    const m = /^(-|[lrj]+)(\d+)$/.exec(part);
    if (!m) throw new Error('bad run part: ' + part);
    const inp = { l: m[1].includes('l'), r: m[1].includes('r'), j: m[1].includes('j') };
    for (let i = 0; i < +m[2]; i++) out.push(inp);
  });
  return out;
}
function encodeRun(keys) {
  const out = [];
  keys.forEach((k) => { const last = out[out.length - 1]; if (last && last[0] === k) last[1]++; else out.push([k, 1]); });
  return out.map((x) => x[0] + x[1]).join(' ');
}
// Play inputs and fingerprint every step, so any change in movement is noticed.
function play(E, L, inputs, cp) {
  const s = E.newState(L, cp), h = crypto.createHash('sha256');
  for (const inp of inputs) {
    if (s.dead || s.won) break;
    E.step(L, s, inp);
    h.update([s.f, s.p.x.toFixed(6), s.p.y.toFixed(6), s.p.vx.toFixed(6), s.p.vy.toFixed(6), s.door.x.toFixed(4), s.door.y.toFixed(4), +s.inv, s.cause, +s.won].join());
  }
  return { state: s, hash: h.digest('hex').slice(0, 16) };
}
module.exports = { ROOT, load, decodeRun, encodeRun, play };
