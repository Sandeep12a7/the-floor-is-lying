// Load the level maker's link decoder out of index.html, to check that old shared links still play the same.
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./engine');
function loadMaker(E, file) {
  const html = fs.readFileSync(file || path.join(ROOT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  const a = html.indexOf('// ---------- level maker ----------'), b = html.indexOf('\nfunction edPreview', a);
  if (a < 0 || b < 0) throw new Error('level maker code not found');
  return new Function('GW', 'GH', html.slice(a, b) + '\n;return {edDecode,edEncode,edDef,edBlank};')(32, 18);
}
// Repeatable pretend player: mostly runs right, sometimes jumps, stops or turns back.
function fakePlayer(seed, steps) {
  let n = seed * 7919 + 17;
  const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, out = [];
  while (out.length < steps) {
    const q = rnd(), inp = { l: q > 0.88, r: q < 0.8, j: rnd() < 0.45 };
    for (let i = 4 + rnd() * 20 | 0; i > 0; i--) out.push(inp);
  }
  return out.slice(0, steps);
}
module.exports = { loadMaker, fakePlayer };
