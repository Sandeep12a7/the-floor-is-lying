// Phones must copy big pictures pixel for pixel. A picture that starts between two pixels, or is stretched,
// has to be smoothed on every frame, which costs about 6 times more. Run: node --test tools/frames.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, decodeRun } = require('./lib/engine');
const { openGame } = require('./lib/fakepage');
const PHONES = [[844, 390, 2], [667, 375, 2], [932, 430, 3], [915, 412, 2.625], [740, 360, 1.5]];

// Every picture drawn on screen in one frame, and whether it was a plain copy.
function pictures(G) {
  const list = []; G.onImage = (p) => list.push(p); G.frame(); G.onImage = null; return list;
}
for (const [w, h, dpr] of PHONES) test('whole-pixel copies on ' + w + 'x' + h + ' at ' + dpr, () => {
  for (const level of [1, 2, 9, 14, 19, 24]) {
    const G = openGame({ w, h, dpr, query: '?level=' + level }), size = G.canvas.width * G.canvas.height;
    for (let i = 0; i < 100; i++) G.frame();
    G.key('ArrowRight', true);
    for (let i = 0; i < 40; i++) {
      let soft = 0;
      for (const p of pictures(G)) { if (p.copy) continue; soft += p.area; assert.ok(p.area < size * 0.2, 'level ' + level + ': a ' + p.w + 'x' + p.h + ' picture is smoothed over ' + (p.area / size * 100).toFixed(0) + '% of the screen, at ' + p.x.toFixed(3) + ', ' + p.y.toFixed(3)); }
      assert.ok(soft < size * 0.5, 'level ' + level + ': ' + (soft / size).toFixed(2) + ' screens of smoothed pictures in one frame');
    }
  }
});
test('no ground or scenery is built while you are playing', () => {
  const runs = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fixtures', 'runs.json'), 'utf8'));
  for (const level of [2, 5, 15, 23, 25]) {
    const G = openGame({ w: 844, h: 390, dpr: 2, query: '?level=' + level }), held = {}, keys = { l: 'ArrowLeft', r: 'ArrowRight', j: ' ' };
    G.frame(); G.frame();
    decodeRun(runs[level].run).slice(0, -3).forEach((input, i) => {
      for (const k in keys) if (input[k] !== !!held[k]) { held[k] = input[k]; G.key(keys[k], input[k]); }
      G.made = []; G.frame();
      const big = G.made.filter((c) => c.width * c.height >= G.canvas.width * G.canvas.height * 0.1); // a word or a prop is fine
      assert.equal(big.length, 0, 'level ' + level + ' builds ' + big.length + ' big pictures in frame ' + i + ': ' + big.map((c) => c.width + 'x' + c.height));
    });
  }
});
