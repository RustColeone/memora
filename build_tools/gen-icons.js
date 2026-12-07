'use strict';
// Regenerate the .svg-icon-* rules in src/static/css/memo.css from the shared icon
// library (../assets). Each SVG is inlined as a URL-encoded data: URI (so masks
// paint under any origin: file:// / Capacitor, not just http) and written once,
// as the --icon custom property; the .svg-icon base rule applies it as the mask.
// The library is the single tracked copy; memoSystem keeps no SVG files of its own.
//
//   edit  build_tools/icon-manifest.json   (icon-name -> shared/pack/file.svg)
//   run   node build_tools/gen-icons.js
//
const fs = require('fs');
const path = require('path');

const manifest = require('./icon-manifest.json');
const SHARED = path.resolve(__dirname, '../../assets');            // Apps/assets
const CSS = path.resolve(__dirname, '../src/static/css/memo.css');
const START = '/* ICONS:GENERATED-START';
const END = '/* ICONS:GENERATED-END */';

// Drop what doesn't draw (XML declaration, doctype, comments, whitespace between
// tags), then percent-encode only what a data: URI inside url("...") needs.
function svgDataUri(svg) {
  const min = svg
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
  // Attribute quotes become ' so the URI can sit inside url("..."); an SVG that
  // already uses ' (or a backslash) would need real escaping, so refuse it.
  if (/['\\]/.test(min)) throw new Error('gen-icons: SVG contains \' or \\; escape it before inlining');
  const encoded = encodeURIComponent(min.replace(/"/g, "'"))
    .replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/')
    .replace(/%2C/g, ',').replace(/%3B/g, ';').replace(/%27/g, "'");
  return `url("data:image/svg+xml,${encoded}")`;
}

const rules = [];
for (const name of Object.keys(manifest)) {
  const svg = fs.readFileSync(path.join(SHARED, manifest[name]), 'utf8');
  rules.push(`.svg-icon-${name} { --icon: ${svgDataUri(svg)}; }`);
}

const lines = fs.readFileSync(CSS, 'utf8').split(/\r?\n/);
const s = lines.findIndex(l => l.includes(START));
const e = lines.findIndex(l => l.includes(END));
if (s === -1 || e === -1 || e < s) throw new Error('gen-icons: ICONS:GENERATED markers not found in memo.css');
const out = [...lines.slice(0, s + 1), ...rules, ...lines.slice(e)];
fs.writeFileSync(CSS, out.join('\n'), 'utf8');
console.log(`gen-icons: wrote ${rules.length} .svg-icon rules into src/static/css/memo.css from ../assets`);
