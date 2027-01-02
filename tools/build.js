#!/usr/bin/env node
// Join src/ into the single index.html that Vercel serves. No dependencies.
//   node tools/build.js           write index.html
//   node tools/build.js --check   fail if index.html does not match src/
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// Order matters: files are joined exactly as listed. The ui/, art/, audio/ files and
// maker.js share one function scope, opened in ui/palette.js and closed in main.js.
const ORDER = [
  'shell/head.html',
  'engine/constants.js', 'levels/campaign.js', 'engine/engine.js', // no browser code here
  'shell/between.html',
  'ui/palette.js', 'ui/viewport.js', 'art/paper.js', 'ui/save.js', 'ui/platform.js', 'audio/audio.js',
  'ui/state.js', 'ui/input.js', 'ui/menus.js', 'ui/share.js', 'ui/tick.js',
  'art/sets.js', 'art/render.js', 'ui/screens.js', 'maker.js', 'main.js',
  'shell/foot.html'
];
const lf = (s) => s.replace(/\r\n/g, '\n'); // Git on Windows may check files out with CRLF

function listFiles(dir, base) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = base ? base + '/' + e.name : e.name;
    return e.isDirectory() ? listFiles(path.join(dir, e.name), rel) : [rel];
  });
}
function build(root) {
  const src = path.join(root || ROOT, 'src');
  const extra = listFiles(src, '').filter((f) => !ORDER.includes(f));
  if (extra.length) throw new Error('not listed in tools/build.js: ' + extra.join(', '));
  return ORDER.map((f) => lf(fs.readFileSync(path.join(src, f), 'utf8'))).join('');
}
function isFresh(root) {
  return lf(fs.readFileSync(path.join(root || ROOT, 'index.html'), 'utf8')) === build(root);
}
module.exports = { build, isFresh, ORDER };

if (require.main === module) {
  if (process.argv.includes('--check')) {
    if (!isFresh()) { console.error('FAIL: index.html does not match src/. Run: node tools/build.js'); process.exit(1); }
    console.log('OK: index.html matches src/');
  } else {
    const out = build();
    fs.writeFileSync(path.join(ROOT, 'index.html'), out);
    console.log('Built index.html, ' + Buffer.byteLength(out) + ' bytes');
  }
}
