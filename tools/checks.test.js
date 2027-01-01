// Proves each check fails when it should. Run: node --test tools/checks.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ROOT, load, encodeRun, decodeRun } = require('./lib/engine');
const { loadMaker } = require('./lib/maker');
const { build, isFresh } = require('./build');
const { problems } = require('./check-levels');
const { checkRuns, checkLinks } = require('./replay');
const fx = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fixtures', n), 'utf8'));
const FLOOR = [[15, 0, 31, '#']], lvl = (E, o) => E.compile(Object.assign({ name: 'T', fill: FLOOR.concat([[14, 10, 10, 'P'], [14, 29, 29, 'D']]), traps: [] }, o));

function tempCopy(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'floor-'));
  try { fs.cpSync(path.join(ROOT, 'src'), path.join(dir, 'src'), { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), build()); fn(dir); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
test('build: fresh file passes, hand-edited file fails', () => tempCopy((dir) => {
  assert.equal(isFresh(dir), true);
  fs.appendFileSync(path.join(dir, 'index.html'), '<!-- edit -->');
  assert.equal(isFresh(dir), false);
}));
test('build: Windows line endings do not matter', () => tempCopy((dir) => {
  const f = path.join(dir, 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n/g, '\r\n'));
  assert.equal(isFresh(dir), true);
}));
test('build: a source file nobody listed is an error', () => tempCopy((dir) => {
  fs.writeFileSync(path.join(dir, 'src', 'forgotten.js'), '');
  assert.throws(() => build(dir), /forgotten\.js/);
}));
test('runs: text form survives a round trip, bad text is rejected', () => {
  const keys = ['r', 'r', 'rj', '-', 'l'];
  assert.equal(encodeRun(keys), 'r2 rj1 -1 l1');
  assert.deepEqual(decodeRun('r2 rj1 -1 l1').map((i) => (i.l ? 'l' : '') + (i.r ? 'r' : '') + (i.j ? 'j' : '') || '-'), keys);
  assert.throws(() => decodeRun('x3'));
});
test('levels: 0.30 s of warning passes, one step less fails', () => {
  const E = load(), trap = (delay) => lvl(E, { fill: FLOOR.concat([[14, 10, 10, 'P'], [14, 29, 29, 'D'], [14, 20, 20, '1']]), traps: [{ g: '1', type: 'spikes', delay, trig: [18, 0, 18, 14] }] });
  assert.deepEqual(problems(E, trap(18)), []);
  assert.match(problems(E, trap(17))[0], /warns for/);
});
test('levels: tile past the edge fails', () => {
  const E = load();
  assert.match(problems(E, lvl(E, { w: 30 }))[0], /outside the level size/);
});
test('levels: start under a touch button fails (today\'s level 1)', () => {
  const E = load();
  assert.match(problems(E, E.LEVELS[0]).join(), /under a touch button on 844x390/);
});
test('replay: changed physics is caught in campaign runs and shared links', () => {
  const E = load();
  assert.equal(checkRuns(E, fx('runs.json')).some((r) => r.error), false);
  E.PH.jump += 1;
  assert.equal(checkRuns(E, fx('runs.json')).some((r) => r.error), true);
  assert.equal(checkLinks(E, loadMaker(E), fx('links.json')).some((r) => r.error), true);
});
test('replay: a level without a recorded run fails', () => {
  const E = load(), runs = fx('runs.json'); delete runs[7];
  assert.match(checkRuns(E, runs)[6].error, /no recorded run/);
});
