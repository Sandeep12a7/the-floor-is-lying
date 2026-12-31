#!/usr/bin/env node
// Parse LEVEL_DEFS from index.html, compile each level, and check start + exit.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script>\s*\/\/ ===== The Floor Is Lying — deterministic engine[\s\S]*?<\/script>/);
if (!match) {
  console.error('FAIL: could not find the engine script in index.html');
  process.exit(1);
}

const src = match[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
const ctx = {};
vm.createContext(ctx);
try {
  vm.runInContext(src, ctx);
} catch (err) {
  console.error('FAIL: engine script did not run:', err && err.message ? err.message : err);
  process.exit(1);
}

const EXPECTED = 25;
const errors = [];
const defs = ctx.LEVEL_DEFS;
const levels = ctx.LEVELS;
const GW = ctx.GW;
const GH = ctx.GH;

if (!Array.isArray(defs) || defs.length !== EXPECTED) {
  errors.push('LEVEL_DEFS length is ' + (defs && defs.length) + ', expected ' + EXPECTED);
}
if (!Array.isArray(levels) || levels.length !== EXPECTED) {
  errors.push('LEVELS length is ' + (levels && levels.length) + ', expected ' + EXPECTED);
}

const count = Math.min((defs && defs.length) || 0, (levels && levels.length) || 0);
for (let i = 0; i < count; i++) {
  const n = i + 1;
  const def = defs[i];
  const L = levels[i];
  const label = 'Level ' + n + (def && def.name ? ' (' + def.name + ')' : '');
  if (!def || typeof def.name !== 'string' || !def.name) errors.push(label + ': missing name');
  if (!def || !Array.isArray(def.fill)) errors.push(label + ': missing fill');
  if (!L || !L.start) errors.push(label + ': missing start (P)');
  if (!L || !L.door) errors.push(label + ': missing exit (D)');
  if (!L || !L.rows) {
    errors.push(label + ': did not compile');
    continue;
  }
  let pCount = 0;
  let dCount = 0;
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      if (L.rows[y][x] === 'P') pCount++;
      if (L.rows[y][x] === 'D') dCount++;
    }
  }
  if (pCount !== 1) errors.push(label + ': expected 1 start P, found ' + pCount);
  if (dCount !== 1) errors.push(label + ': expected 1 exit D, found ' + dCount);
  if (def && Array.isArray(def.fill)) {
    def.fill.forEach(function (f, fi) {
      if (!Array.isArray(f) || f.length < 4) {
        errors.push(label + ': fill[' + fi + '] is not [row, colFrom, colTo, char]');
        return;
      }
      const row = f[0], c0 = f[1], c1 = f[2];
      if (row < 0 || row >= GH || c0 < 0 || c1 >= GW || c0 > c1) {
        errors.push(label + ': fill[' + fi + '] out of 32x18 bounds');
      }
    });
  }
}

if (errors.length) {
  errors.forEach(function (e) { console.error('FAIL: ' + e); });
  process.exit(1);
}

console.log('OK: ' + EXPECTED + ' levels parsed, each with a start and exit');
for (let i = 0; i < EXPECTED; i++) {
  console.log((i + 1) + '. ' + defs[i].name);
}
