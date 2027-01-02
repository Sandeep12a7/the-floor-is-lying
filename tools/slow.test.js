// When the game is slow it may draw fewer pixels, but only if that helps, and never while you are steering.
// Runs the real index.html without a browser, with made-up frame times. Run: node --test tools/slow.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { openGame } = require('./lib/fakepage');

// A pretend phone: how long a frame takes, given how many pixels the canvas has now.
// The hero dies now and then, as they do in this game. Nothing is drawn: only the timing matters here.
function runScreen(G, seconds, cost) { G.peek('render=function(){}'); for (let t = 0; t < seconds;) { const i = G.shown = (G.shown || 0) + 1; const ms = cost(G.canvas.width * G.canvas.height / (G.w * G.h)); G.frame(ms); t += ms / 1000; if (i % 100 === 0 && G.peek('mode') === 'play') G.peek("kill(S,'fall')"); } }
const at = (G) => G.canvas.width / G.w;
test('a screen held at 30 frames a second ends up sharp', () => {
  const G = openGame({ query: '?level=2' }); runScreen(G, 60, () => 1000 / 30); assert.equal(at(G), 2);
});
test('a phone that is slow because of the pixels gets fewer pixels, and keeps it that way', () => {
  const G = openGame({ query: '?level=2' }); runScreen(G, 150, (px) => 6 + px * 11); // 50 ms at 2, 31 at 1.5, 17 at 1
  assert.equal(at(G), 1);
});
test('a phone that is only slow at full sharpness stops at the middle step', () => {
  const G = openGame({ query: '?level=2' }); runScreen(G, 150, (px) => Math.max(16.7, px * 9)); assert.equal(at(G), 1.5);
});
test('if 1.5 is not enough to show on a 60 Hz screen but 1 is, it goes to 1', () => {
  const G = openGame({ query: '?level=2' }); runScreen(G, 150, (px) => Math.ceil(px * 8 / 16.7) * 16.7); assert.equal(at(G), 1);
});
for (const patch of [3, 8]) test('one slow patch of ' + patch + ' seconds does not leave a good phone blurred', () => {
  const G = openGame({ query: '?level=2' });
  for (let round = 0; round < 3; round++) { runScreen(G, 6, () => 16.7); runScreen(G, patch, () => 40); runScreen(G, 90, () => 16.7); assert.equal(at(G), 2, 'round ' + round); }
});
test('a slow patch that is over before you die changes nothing', () => {
  const G = openGame({ query: '?level=2' }), play = (s, ms) => { for (let t = 0; t < s; t += ms / 1000) G.frame(ms); };
  play(6, 16.7); play(5, 40); play(10, 16.7); G.peek("kill(S,'fall')"); play(1, 16.7); assert.equal(at(G), 2);
});
test('a phone that slows down in the middle of a game keeps a real gain', () => {
  const G = openGame({ query: '?level=2' }); runScreen(G, 6, () => 16.7); runScreen(G, 150, (px) => (px > 3 ? 25 : 19)); assert.equal(at(G), 1.5);
});
test('a slow phone tries full sharpness again only once', () => {
  const G = openGame({ query: '?level=2' }); let ups = 0, was = 2;
  for (let i = 0; i < 100; i++) { runScreen(G, 3, (px) => 6 + px * 11); if (at(G) === 2 && was < 2) ups++; was = at(G); }
  assert.deepEqual([ups, at(G)], [1, 1]);
});
test('menus, which are quicker to draw, do not count as a gain', () => {
  const G = openGame({ query: '?level=2' }); let t = 0;
  for (let i = 1; t < 90; i++) { const menu = i % 300 > 200; if (i % 300 === 201) G.peek('openPause()'); if (i % 300 === 0) G.peek('resume()'); const ms = menu ? 16.7 : 1000 / 30; G.frame(ms); t += ms / 1000; }
  assert.equal(at(G), 2);
});
test('turning the phone in the middle of a try goes back to full sharpness', () => {
  const G = openGame({ query: '?level=2' }); for (let i = 0; i < 90 && at(G) === 2; i++) runScreen(G, 0.3, () => 50);
  assert.equal(at(G), 1.5); G.resize(740, 360); assert.equal(at(G), 2);
});
// Plays on a phone that had one slow patch, and turns it once at the moment `when` picks.
function turnDuringRetry(when, later) {
  const G = openGame({ query: '?level=2' }); let turned = false;
  runScreen(G, 6, () => 16.7); runScreen(G, 5, () => 40); runScreen(G, 3, () => 16.7); assert.equal(at(G), 1.5, 'this test needs a blurred phone');
  for (let i = 0; i < 1500 && !turned; i++) { runScreen(G, 0.1, later); if (G.peek(when)) { G.resize(740, 360); turned = true; } }
  assert.ok(turned, 'the moment never came'); return G;
}
for (const [name, when] of [['waiting to start', 'trial&&trial.up&&trial.next'], ['being measured', 'trial&&trial.up&&!trial.next']]) test('turning the phone while the second chance is ' + name + ' does not use it up', () => {
  const G = turnDuringRetry(when, () => 16.7); runScreen(G, 60, () => 16.7); assert.equal(at(G), 2);
});
test('turning the phone after the second chance failed does not give a third', () => {
  const slow = (px) => 6 + px * 11, G = turnDuringRetry('trial&&trial.up&&trial.last', slow); let ups = 0;
  for (let i = 0; i < 400; i++) { const was = at(G); runScreen(G, 0.3, slow); if (at(G) > was) ups++; }
  assert.deepEqual([ups, at(G) < 2], [0, true]);
});
test('a slow computer with a plain screen is not repainted for nothing', () => {
  const G = openGame({ query: '?level=2', dpr: 1, touch: false }); G.frames(5); G.peek('art.sets.mark=1');
  runScreen(G, 30, () => 50); assert.equal(G.peek('art.sets.mark'), 1);
});
test('sharpness never changes while you are steering', () => {
  const G = openGame({ query: '?level=2' });
  for (let i = 0; i < 900; i++) { const w = G.canvas.width, live = G.peek("mode==='play'&&!S.dead&&!trans"); G.frame(50); if (live && G.peek("!S.dead")) assert.equal(G.canvas.width, w, 'changed in frame ' + i); }
});
