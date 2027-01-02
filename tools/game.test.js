// What the game does around the levels: saves, menus, gamepad, ads, level links.
// Runs the real index.html without a browser. Run: node --test tools/game.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('node:child_process');
const { load } = require('./lib/engine');
const { openGame } = require('./lib/fakepage');
const E = load();
const RETURNING = { v: 3, unlocked: 6, at: 3, stars: { 0: 3 }, best: { 0: 1 } };
const IDLE = { l: false, r: false, j: false };

// ---------- springs ----------
function springRun(row, traps = []) {
  const L = E.compile({ name: 't', fill: [[15, 0, 31, '#'], [row + 1, 8, 12, '#'], [row, 10, 10, '*'], [row - 1, 10, 10, 'P'], [14, 29, 29, 'D']], traps });
  const s = E.newState(L); let top = 0;
  for (let i = 0; i < 240 && !s.dead; i++) { E.step(L, s, IDLE); top = Math.min(top, s.p.y); }
  return { s, top };
}
for (const row of [3, 4, 5, 6]) test('a spring in row ' + row + ' can throw you above the screen and you live', () => {
  const { s, top } = springRun(row);
  assert.ok(top < -80, 'this test needs a throw above -80, got ' + top);
  assert.ok(!s.dead, 'died of ' + s.cause);
});
test('with gravity flipped, falling up out of the level still kills', () => {
  const L = E.compile({ name: 't', fill: [[15, 0, 31, '#'], [14, 2, 2, 'P'], [14, 29, 29, 'D']], traps: [] }), s = E.newState(L);
  s.gs = -1; for (let i = 0; i < 240 && !s.dead; i++) E.step(L, s, IDLE);
  assert.ok(s.dead);
});

// ---------- saves ----------
test('a save from the old game keeps progress, deaths, settings and drafts, and resets stars', () => {
  const G = openGame({ saved: { v: 2, unlocked: 9, at: 2, stars: { 0: 3, 11: 2 }, best: { 0: 0 }, sfx: false, music: false, calm: true, totalDeaths: 321, draft: 'x1', draftOk: 'x2', editorSeen: true } });
  const s = G.peek('save');
  assert.equal(s.unlocked, 13); // stars on level 12 mean level 13 was open
  assert.equal(s.at, 12);
  assert.deepEqual([Object.keys(s.stars).length, Object.keys(s.best).length], [0, 0]);
  assert.deepEqual([s.sfx, s.music, s.calm, s.totalDeaths, s.draft, s.draftOk, s.v], [false, false, true, 321, 'x1', 'x2', 3]);
});
test('a save from this version keeps its stars, records and place', () => {
  const s = openGame({ saved: RETURNING }).peek('save');
  assert.deepEqual([s.unlocked, s.at, s.stars[0], s.best[0]], [6, 3, 3, 1]);
});
for (const bad of ['{broken', 'null', '[]', '{"unlocked":999,"at":-4}']) test('a damaged save still starts the game: ' + bad, () => {
  const G = openGame({ saved: bad }); G.frames(5);
  assert.deepEqual([G.peek('save.unlocked'), G.peek('save.at'), G.peek('lvIdx')], [1, 0, 0]);
});

// ---------- title menu ----------
test('a new player starts in level 1, a returning player gets the menu', () => {
  assert.equal(openGame({}).peek('mode'), 'play');
  assert.equal(openGame({ saved: RETURNING }).peek('mode'), 'title');
});
test('Enter on the menu continues at the saved level', () => {
  const G = openGame({ saved: RETURNING }); G.frames(2); G.press('Enter'); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['play', 3]);
});

// ---------- gamepad ----------
const A = 0, B = 1, START = 9, DOWN = 13, RIGHT = 15;
function pad(G, held, ax = 0, ay = 0) { G.pads = [null, { axes: [ax, ay], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i) })) }]; }
function tapPad(G, b) { pad(G, [b]); G.frames(3); pad(G, []); G.frames(1); }
test('gamepad: A on the menu continues the game', () => {
  const G = openGame({ saved: RETURNING }); G.frames(2); tapPad(G, A); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['play', 3]);
});
test('gamepad: one press of the d-pad moves one button, however long it is held', () => {
  const G = openGame({ saved: RETURNING }); G.frames(2); pad(G, [RIGHT]); G.frames(30);
  assert.equal(G.peek('focusIdx'), 1);
  pad(G, []); G.frames(1); pad(G, [DOWN]); G.frames(1); assert.equal(G.peek('focusIdx'), 2);
});
test('gamepad: a stick that trembles near the edge moves one button', () => {
  const G = openGame({ saved: RETURNING }); G.frames(2);
  for (let i = 0; i < 20; i++) { pad(G, [], i % 2 ? 0.52 : 0.46); G.frames(1); }
  assert.equal(G.peek('focusIdx'), 1);
});
test('gamepad: Start pauses once and Start again goes on', () => {
  const G = openGame({ query: '?level=2' }); G.frames(5); pad(G, [START]); G.frames(20);
  assert.equal(G.peek('mode'), 'pause');
  pad(G, []); G.frames(1); tapPad(G, START); assert.equal(G.peek('mode'), 'play');
});
test('gamepad: B leaves the level list and then the pause card', () => {
  const G = openGame({ query: '?level=2' }); G.frames(2); tapPad(G, START); G.peek("openLevels('pause')");
  tapPad(G, B); assert.equal(G.peek('mode'), 'pause');
  tapPad(G, B); assert.equal(G.peek('mode'), 'play');
});
test('gamepad: choosing Resume with A does not also jump', () => {
  const G = openGame({ query: '?level=2' }); G.frames(60); tapPad(G, START); pad(G, [A]); G.frames(10);
  assert.deepEqual([G.peek('mode'), G.peek('jumped')], ['play', false]);
  pad(G, []); G.frames(2); pad(G, [A]); G.frames(3); assert.equal(G.peek('jumped'), true);
});
test('gamepad: works on the result screen and on a friend\'s level', () => {
  const G = openGame({ query: '?result=3' }); G.frames(2); tapPad(G, RIGHT); assert.equal(G.peek('focusIdx'), 1);
  G.peek("mode='friendEnd',custom={kind:'friend',code:''},focusIdx=0"); tapPad(G, DOWN); assert.equal(G.peek('focusIdx'), 1);
});
test('gamepad: B gets you out of the level maker', () => {
  const G = openGame({ query: '?edit' }); G.frames(2); tapPad(G, B); G.frames(60); assert.equal(G.peek('mode'), 'play');
});
test('gamepad: a portal that forbids gamepads does not stop the game', () => {
  const G = openGame({}); G.pads = 'forbidden'; G.frames(20); assert.ok(G.peek('now') > 0.2);
});

// ---------- ads ----------
function portal() {
  const P = { ads: 0, end: null, init: () => Promise.resolve(), gameLoadingFinished() {}, gameplayStart() {}, gameplayStop() {}, commercialBreak(begin) { P.ads++; P.begin = begin; return new Promise((r) => { P.end = r; }); } };
  return P;
}
const settle = () => new Promise((r) => setImmediate(r));
async function stuckGame() { const P = portal(), G = openGame({ query: '?level=2', sdk: P }); await settle(); G.frames(60); G.peek('stuck=12,started=true'); return { G, P }; }
test('bribe: skips the level without stars and opens the next one', () => {
  const G = openGame({ query: '?level=2' }); G.frames(60); G.peek('stuck=12'); assert.equal(G.peek('canBribe()'), true);
  G.peek('openPause(),bribe()'); G.frames(60);
  assert.deepEqual([G.peek('lvIdx'), G.peek('mode'), G.saved().unlocked, Object.keys(G.saved().stars).length], [2, 'play', 3, 0]);
});
test('bribe: you cannot bribe before 12 deaths or on the last level', () => {
  const G = openGame({ query: '?level=2' }); G.peek('stuck=11'); assert.equal(G.peek('canBribe()'), false);
  const last = openGame({ query: '?level=25' }); last.peek('stuck=50'); assert.equal(last.peek('canBribe()'), false);
});
test('nothing moves while an ad is on screen', async () => {
  const { G, P } = await stuckGame(); G.key('ArrowRight', true); G.frames(10); G.peek('openPause(),bribe()');
  assert.equal(P.ads, 1); const before = G.peek('[S.f,S.p.x]');
  G.key('ArrowRight', true); G.frames(300);
  assert.deepEqual([...G.peek('[S.f,S.p.x]')], [...before]); assert.equal(P.ads, 1);
});
test('keys, buttons and lost focus do nothing during an ad, and the next level opens after it', async () => {
  const { G, P } = await stuckGame(); G.peek('openPause(),bribe()'); G.frames(5);
  const b = G.peek("buttons.filter(function(q){ return q.id==='mute'; })[0]"), k = G.peek('[scale,offX,offY]');
  G.peek('window.was=S'); G.press('Escape'); G.fire('blur', {}); tapPad(G, START); G.press('KeyR'); G.press('KeyM');
  G.fire('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: k[1] + (b.x + 9) * k[0], clientY: k[2] + (b.y + 9) * k[0] });
  assert.deepEqual([G.peek('mode'), G.peek('S===was'), G.peek('save.sfx')], ['play', true, true]);
  P.end(); await settle(); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx'), P.ads], ['play', 2, 1]);
});
test('winning a level shows one ad, and an ad that never ends gives up after 45 seconds', async () => {
  const { G, P } = await stuckGame(); G.peek('S.won=true,onWin()'); G.frames(200);
  assert.deepEqual([P.ads, G.peek('lvIdx')], [1, 1]);
  G.frames(460, 100); assert.deepEqual([P.ads, G.peek('lvIdx'), G.peek('mode')], [1, 2, 'play']);
  P.end(); await settle(); G.frames(60); assert.equal(G.peek('lvIdx'), 2); // the late answer changes nothing
});

const volume = (G) => G.peek('master.gain.value');
async function adGame() { const q = await stuckGame(); q.G.press('ArrowRight'); q.G.peek('openPause(),bribe()'); q.G.frames(5); return q; }
test('sound goes off during an ad and comes back after it', async () => {
  const { G, P } = await adGame(); assert.equal(volume(G), 0.8);
  P.begin(); assert.equal(volume(G), 0); P.end(); await settle(); assert.equal(volume(G), 0.8);
});
test('an ad that starts after the game went on freezes and mutes it, and both end with the ad', async () => {
  const { G, P } = await adGame(); G.frames(460, 100); G.frames(60); assert.equal(G.peek('lvIdx'), 2);
  P.begin(); G.frames(2); const f = G.peek('S.f'); G.frames(60); assert.deepEqual([volume(G), G.peek('S.f')], [0, f]);
  P.end(); await settle(); G.frames(60); assert.equal(volume(G), 0.8); assert.ok(G.peek('S.f') > f); assert.equal(G.peek('lvIdx'), 2);
});
test('a late ad over the pause card ignores the gamepad, keys and taps', async () => {
  const { G, P } = await adGame(); G.frames(460, 100); G.peek('openPause()'); P.begin(); G.frames(2);
  tapPad(G, A); assert.equal(G.peek('mode'), 'pause'); G.press('Enter'); assert.equal(G.peek('mode'), 'pause');
  P.end(); await settle(); tapPad(G, A); assert.equal(G.peek('mode'), 'play');
});
test('a long ad is not cut off after 45 seconds, but one that never ends is after 3 minutes', async () => {
  const { G, P } = await adGame(); P.begin(); G.frames(600, 100);
  assert.deepEqual([G.peek('SDK.inAd'), volume(G), G.peek('lvIdx')], [true, 0, 1]);
  G.frames(1300, 100); assert.deepEqual([G.peek('SDK.inAd'), volume(G), G.peek('lvIdx')], [false, 0.8, 2]);
});
test('an ad that ends while you are in another tab leaves the next level paused', async () => {
  const { G, P } = await adGame(); P.begin(); G.hide(true); P.end(); await settle(); G.hide(false); G.frames(120);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx'), G.peek('S.f') <= 1, G.peek('SDK.playing')], ['pause', 2, true, false]);
});
test('a tab you left and came back to before the ad ended goes on as usual', async () => {
  const { G, P } = await adGame(); P.begin(); G.hide(true); G.hide(false); P.end(); await settle(); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['play', 2]);
});
test('on a computer, an ad that ends while another window is in front leaves the next level paused', async () => {
  const P = portal(), G = openGame({ query: '?level=2', sdk: P, touch: false }); await settle(); G.frames(60); G.peek('stuck=12,started=true,openPause(),bribe()');
  G.focused = false; P.end(); await settle(); G.frames(60); assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['pause', 2]);
});
const lateAd = async () => { const q = await adGame(); q.G.frames(460, 100); q.G.frames(60); assert.deepEqual([q.G.peek('lvIdx'), q.G.peek('mode')], [2, 'play']); q.P.begin(); q.G.frames(2); return q; };
test('a late ad that ends while you are in another tab leaves the level paused', async () => {
  const { G, P } = await lateAd(), f = G.peek('S.f'); G.hide(true); P.end(); await settle(); G.hide(false); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('S.f'), G.peek('SDK.playing')], ['pause', f, false]);
});
test('a late ad that ends under a closing curtain, in another tab, leaves the next level paused', async () => {
  const { G, P } = await adGame(); for (let i = 0; i < 460 && !G.peek('!!trans'); i++) G.frame(100); assert.equal(G.peek('lvIdx'), 1);
  P.begin(); G.hide(true); P.end(); await settle(); G.hide(false); G.frames(120); assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['pause', 2]);
});
test('on a computer, a late ad that ends while another window is in front leaves the level paused', async () => {
  const P = portal(), G = openGame({ query: '?level=2', sdk: P, touch: false }); await settle(); G.frames(60); G.peek('stuck=12,started=true,openPause(),bribe()');
  G.frames(460, 100); G.frames(60); assert.equal(G.peek('mode'), 'play'); P.begin(); G.focused = false; G.fire('blur', {}); P.end(); await settle(); G.frames(60);
  assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['pause', 2]);
});
for (const ads of [false, true]) test('gamepad: a page that never had focus goes on to the next level ' + (ads ? 'after an ad' : 'without ads'), async () => {
  const P = ads ? portal() : undefined, G = openGame({ query: '?level=2', sdk: P, touch: false }); G.focused = false; await settle(); G.frames(60); G.peek('S.won=true,onWin()'); G.frames(100);
  if (ads) { P.begin(); G.frames(10); P.end(); await settle(); } G.frames(100); assert.deepEqual([G.peek('mode'), G.peek('lvIdx')], ['play', 2]);
});

// Two ads at once: the first one was so late that the next break has already begun.
async function twoAds() {
  const ads = [], P = { ...portal(), commercialBreak: (begin) => new Promise((end) => { ads.push({ begin, end }); }) };
  const G = openGame({ query: '?level=2', sdk: P }); await settle(); G.frames(60); G.press('ArrowRight'); G.peek('stuck=12,openPause(),bribe()');
  G.frames(460, 100); G.frames(60); G.peek('stuck=12,openPause(),bribe()'); G.frames(5); assert.deepEqual([ads.length, G.peek('lvIdx')], [2, 2]);
  return { G, first: ads[0], second: ads[1] };
}
const held = (G) => [G.peek('SDK.inAd'), volume(G), G.peek('lvIdx')];
test('the late answer of an old ad does not start the game or its sound under a new ad', async () => {
  const { G, first, second } = await twoAds(); second.begin(); first.end(); await settle(); G.frames(60); assert.deepEqual(held(G), [true, 0, 2]);
  second.end(); await settle(); G.frames(60); assert.deepEqual([...held(G), G.peek('mode')], [false, 0.8, 3, 'play']);
});
test('an old ad that plays while a new one is awaited gives the sound back, but the game still waits', async () => {
  const { G, first, second } = await twoAds(); first.begin(); G.frames(5); assert.deepEqual(held(G), [true, 0, 2]);
  first.end(); await settle(); G.frames(60); assert.deepEqual(held(G), [true, 0.8, 2]);
  second.end(); await settle(); G.frames(60); assert.deepEqual(held(G), [false, 0.8, 3]);
});
test('a new ad that ends first leaves the old one that is still on screen alone', async () => {
  const { G, first, second } = await twoAds(); first.begin(); second.end(); await settle(); G.frames(60); assert.deepEqual(held(G), [true, 0, 2]);
  first.end(); await settle(); G.frames(60); assert.deepEqual([...held(G), G.peek('mode')], [false, 0.8, 3, 'play']);
});

// CrazyGames reports an ad with three callbacks instead of a promise.
async function crazyGame() {
  const X = { ads: [], log: [], init: () => Promise.resolve(), game: { loadingStop() {}, gameplayStart() { X.log.push('start'); }, gameplayStop() { X.log.push('stop'); }, settings: { muteAudio: false }, addSettingsChangeListener(f) { X.settings = f; } }, ad: { requestAd(kind, cb) { X.ads.push({ kind, ...cb }); } } };
  const G = openGame({ query: '?level=2', crazy: X }); await settle(); G.frames(60); G.press('ArrowRight'); G.peek('started=true'); G.frames(5); G.peek('stuck=12,openPause(),bribe()'); G.frames(60); return { G, X };
}
test('CrazyGames: the game stands still and is silent during the ad, then the next level opens once', async () => {
  const { G, X } = await crazyGame(); assert.deepEqual([X.ads.length, X.ads[0].kind, G.peek('SDK.inAd'), G.peek('lvIdx'), X.log.at(-1)], [1, 'midgame', true, 1, 'stop']);
  X.ads[0].adStarted(); G.frames(60); assert.deepEqual(held(G), [true, 0, 1]); X.ads[0].adFinished(); G.frames(60);
  assert.deepEqual([...held(G), G.peek('mode'), X.log.at(-1)], [false, 0.8, 2, 'play', 'start']);
});
for (const began of [false, true]) test('CrazyGames: an ad that fails ' + (began ? 'halfway' : 'to load') + ' opens the next level once', async () => {
  const { G, X } = await crazyGame(); if (began) X.ads[0].adStarted(); X.ads[0].adError({ code: 'unfilled' }); G.frames(60); assert.deepEqual([...held(G), G.peek('mode')], [false, 0.8, 2, 'play']);
  X.ads[0].adFinished(); G.frames(60); assert.deepEqual(held(G), [false, 0.8, 2]);
});
test('CrazyGames: the mute switch of the site stays in charge after an ad', async () => {
  const { G, X } = await crazyGame(); X.settings({ muteAudio: true }); X.ads[0].adStarted(); X.ads[0].adFinished(); G.frames(60); assert.equal(volume(G), 0);
  X.settings({ muteAudio: false }); assert.equal(volume(G), 0.8);
});

// ---------- music ----------
// Level 13: the song follows the pistons. Counts the steps the band plays, without playing them.
function beatGame(clock, sdk) {
  const G = openGame({ query: '?level=13', sdk }); G.peek('window.steps=[],playStep=function(i,t){ steps.push([i,t]); },window.setInterval=function(f){ window.band=f; }');
  G.frames(clock - 30); G.press('ArrowRight'); G.peek('touchMode=true'); G.frames(30);
  G.listenTo = (s) => { G.peek('steps.length=0'); for (let i = 0; i < s * 60; i++) { G.frame(); if (i % 3 === 0) G.peek('band()'); } return [...G.peek('steps')].map((q) => [...q]); };
  return G;
}
const goesOn = (steps, s) => { assert.ok(Math.abs(steps.length - s * 4) <= 2, steps.length + ' steps in ' + s + ' seconds'); steps.forEach((q, i) => { if (i) assert.equal(q[0], steps[i - 1][0] + 1, 'the song jumped'); }); };
for (const clock of [121, 127, 133]) test('the song goes on while the phone is upright on a piston level, clock at ' + clock, () => {
  const G = beatGame(clock); G.listenTo(1); G.resize(390, 844); const f = G.peek('S.f'); goesOn(G.listenTo(4), 4); assert.equal(G.peek('S.f'), f);
  G.resize(844, 390); G.listenTo(1); const now = G.peek('AC.currentTime'), pos = G.peek('S.f') / 15, last = G.listenTo(0.5)[0];
  const off = ((last[0] - pos - (last[1] - now) * 4) % 8 + 8) % 8; assert.ok(Math.min(off, 8 - off) < 0.25, 'after turning back the song is ' + off + ' steps away from the pistons');
});
test('the song goes on while a piston level waits for an ad', async () => {
  const G = beatGame(127, portal()); await settle(); G.listenTo(1); G.peek('stuck=12,openPause(),bribe()'); assert.equal(G.peek('SDK.inAd'), true); goesOn(G.listenTo(4), 4);
});

for (const clock of [121, 127, 133]) test('the song does not stutter while the curtain closes on a piston level, clock at ' + clock, () => {
  const G = beatGame(clock); G.listenTo(1); G.peek('stuck=12,openPause(),bribe()'); const steps = G.listenTo(0.25); assert.ok(steps.length <= 2, steps.length + ' steps in a quarter of a second');
});

test('a gamepad press brings the sound back after another tab', () => {
  const G = openGame({ query: '?level=2' }); G.frames(5); G.press('ArrowRight'); assert.equal(G.peek('AC.state'), 'running');
  G.hide(true); G.hide(false); G.frames(5); assert.equal(G.peek('AC.state'), 'suspended');
  tapPad(G, A); assert.equal(G.peek('AC.state'), 'running');
});

// ---------- kept pictures ----------
const big = (G) => G.made.filter((c) => c.width * c.height >= G.canvas.width * G.canvas.height * 0.1).length;
test('restarting a level paints nothing again', () => {
  const G = openGame({ query: '?level=2' }); G.frames(30); G.made = []; G.peek('restartLevel()'); G.frames(5); assert.equal(big(G), 0);
});
test('turning the phone paints the whole level at once, not piece by piece later', () => {
  const G = openGame({ query: '?level=5' }); G.frames(30); G.resize(932, 430); G.resize(900, 420); G.frame();
  const all = G.peek('Math.min(6,Math.ceil(L.w/32)*Math.ceil(L.h/18))'); assert.ok(all > 1);
  assert.equal(G.peek('Object.keys(art.chunks).length'), all);
});

// ---------- drawing ----------
test('the fading speech bubble does not make other things see-through', () => {
  const G = openGame({ query: '?level=2' }); G.frames(5);
  const a = G.peek("ctx.globalAlpha=1,line={msg:'Oops.',t:0.05,age:1,q:[]},face.w=1,face.x=cam.x+VW/2,face.y=cam.y+300,speech(),ctx.globalAlpha"); assert.equal(a, 1);
});

// ---------- level links ----------
const row = (s) => (s + '.'.repeat(32)).slice(0, 32).split('');
function maker() { const G = openGame({}); G.grid = (rows) => { const g = G.peek('edBlank()'); rows.forEach((r, i) => { g[3 + i] = row(r); }); return G.peek('edEncode')(g); }; return G; }
test('a link within the trap limits opens', () => {
  const G = maker(), code = G.grid(['F.'.repeat(13), '', 'C.'.repeat(13), '', 'H.'.repeat(10)]);
  const F = openGame({ hash: '#L=' + code }); F.frames(5); assert.equal(F.peek('custom&&custom.kind'), 'friend');
});
for (const [name, rows] of [['27 falling traps', ['F.'.repeat(14), '', 'C.'.repeat(13)]], ['11 pop spikes', ['H.'.repeat(11)]]]) test('a made-up link with ' + name + ' is refused', () => {
  const G = maker(), F = openGame({ hash: '#L=' + G.grid(rows) }); F.frames(5);
  assert.equal(F.peek('custom'), null); assert.match(F.peek('toast.msg'), /broken/);
});
test('a made-up link cannot fill up memory', () => {
  const G = openGame({}); let code = 'a576'.repeat(20000); // 11 million tiles if nobody counts
  const before = process.memoryUsage().heapUsed, t = Date.now(); assert.equal(G.peek('edDecode')('1' + code), null);
  assert.ok(Date.now() - t < 100, 'took ' + (Date.now() - t) + ' ms');
});

// ---------- levels on real phones ----------
// On top of scripts/validate-levels.js and tools/check-levels.js, which use the biggest level size and no notch.
test('every level keeps its tiles inside its own size', () => {
  E.LEVELS.forEach((L, i) => L.def.fill.forEach((f) => assert.ok(f[0] >= 0 && f[0] < L.h && f[1] >= 0 && f[2] < L.w && f[1] <= f[2], 'level ' + (i + 1) + ': ' + JSON.stringify(f))));
});
test('the start is never under a touch button on a phone with a notch', () => {
  for (const [w, h, safe] of [[844, 390, 47], [932, 430, 59], [667, 375, 0]]) for (let n = 1; n <= 25; n++) {
    const G = openGame({ w, h, safe, query: '?level=' + n }), q = G.peek('(function(){ var c=padSpots(), x=offX+(S.p.x-cam.x)*scale, y=offY+(S.p.y-cam.y)*scale; return [[c.lx,c.y,c.r],[c.rx,c.y,c.r],[c.jx,c.y,c.jr]].map(function(b){ return Math.hypot(Math.max(x-b[0],0,b[0]-x-PW*scale),Math.max(y-b[1],0,b[1]-y-PHT*scale))-b[2]; }); })()');
    assert.ok(Math.min(...q) >= 0, 'level ' + n + ' on ' + w + 'x' + h + ' with a ' + safe + ' px notch: ' + [...q].map(Math.round));
  }
});

// ---------- recorded runs ----------
function record(before, ...args) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runs-')), out = path.join(dir, 'runs.json'); fs.writeFileSync(out, JSON.stringify(before));
  try { const r = spawnSync(process.execPath, [path.join(__dirname, 'record.js'), ...args, '--out', out], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(fs.readFileSync(out, 'utf8')); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
test('a search that runs out of time keeps the run that was recorded before', () => {
  const old = { 25: { name: 'old', run: 'r9', hash: 'x' } }; assert.deepEqual(record(old, '25@0', '--secs', '0.001'), old);
});
test('a search that finds a run replaces the old one', () => {
  const q = record({ 1: { name: 'old', run: 'r9', hash: 'x' } }, '1', '--secs', '40')[1]; assert.notEqual(q.run, 'r9'); assert.notEqual(q.name, 'old');
});
