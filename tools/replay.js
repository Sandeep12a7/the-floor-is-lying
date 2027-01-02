#!/usr/bin/env node
// 1. Every campaign level can be beaten: play one recorded run per level through the real rules.
// 2. Old shared links (#L=...) still move exactly as they did before the overhaul.
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, load, decodeRun, play } = require('./lib/engine');
const { loadMaker, fakePlayer } = require('./lib/maker');
const fx = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fixtures', n), 'utf8'));

function checkRuns(E, runs) {
  return E.LEVELS.map((L, i) => {
    const r = runs[i + 1], name = (i + 1) + '. ' + L.def.name;
    if (!r) return { name, error: 'no recorded run' };
    const out = play(E, L, decodeRun(r.run));
    if (!out.state.won) return { name, error: 'run does not win (' + (out.state.cause || 'ran out of input') + ')' };
    if (out.hash !== r.hash) return { name, error: 'movement changed since this run was recorded' };
    return { name, secs: out.state.f / 60 };
  });
}
function checkLinks(E, M, links) {
  return links.map((l) => {
    const g = M.edDecode(l.code);
    if (!g) return { name: l.name, error: 'link no longer opens' };
    if (M.edEncode(g) !== l.code) return { name: l.name, error: 'link code changed' };
    const L = E.compile(M.edDef(g, 'x', ''));
    const bad = l.hashes.filter((h, seed) => play(E, L, fakePlayer(seed, l.steps)).hash !== h).length;
    return bad ? { name: l.name, error: bad + ' of ' + l.hashes.length + ' runs moved differently' } : { name: l.name, runs: l.hashes.length };
  });
}
module.exports = { checkRuns, checkLinks };

if (require.main === module) {
  const E = load(), a = checkRuns(E, fx('runs.json')), b = checkLinks(E, loadMaker(E), fx('links.json'));
  const bad = a.concat(b).filter((r) => r.error);
  bad.forEach((r) => console.error('FAIL: ' + r.name + ': ' + r.error));
  if (bad.length) process.exit(1);
  console.log('OK: ' + a.length + ' of ' + E.LEVELS.length + ' levels beaten by recorded runs (' + a.reduce((t, r) => t + r.secs, 0).toFixed(1) + ' s of play)');
  console.log('OK: ' + b.length + ' shared links, ' + b.reduce((t, r) => t + r.runs, 0) + ' runs, movement identical to before the overhaul');
}
