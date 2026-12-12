#!/usr/bin/env node
// Builds the generated design files from the token block at the top of
// DESIGN.md, and checks the contract's mechanical rules.
//
//   node design/build.mjs          regenerate files, then run the checks
//   node design/build.mjs --check  change nothing; fail if files are stale
//
// No dependencies. The token block is a small subset of YAML: nested maps of
// scalars, two-space indents. Anything else is an error here on purpose.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const checkOnly = process.argv.includes('--check');
const problems = [];
const fail = (msg) => problems.push(msg);

// ---- read the token block -------------------------------------------------

function parseScalar(raw) {
  if (/^".*"$/.test(raw)) return raw.slice(1, -1);
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

function parseTokenBlock(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) throw new Error('DESIGN.md has no token block between --- lines');
  const top = {};
  const stack = [{ indent: -2, node: top }];
  match[1].split('\n').forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const m = /^( *)([A-Za-z0-9_-]+):(?: (.*))?$/.exec(line);
    if (!m) throw new Error(`token block line ${i + 2}: cannot read "${line}"`);
    const indent = m[1].length;
    if (indent % 2) throw new Error(`token block line ${i + 2}: odd indent`);
    while (stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack[stack.length - 1].node;
    if (m[3] === undefined) {
      parent[m[2]] = {};
      stack.push({ indent, node: parent[m[2]] });
    } else {
      parent[m[2]] = parseScalar(m[3].trim());
    }
  });
  return top;
}

const src = parseTokenBlock(readFileSync(join(root, 'DESIGN.md'), 'utf8'));

const palette = readFileSync(join(here, 'palette/gauntlet-64.hex'), 'utf8')
  .split('\n')
  .map((l) => l.trim().toLowerCase())
  .filter(Boolean)
  .map((h) => `#${h}`);

// ---- helpers --------------------------------------------------------------

const flatten = (node, prefix = []) =>
  Object.entries(node).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, [...prefix, k]) : [[[...prefix, k], v]],
  );

const lookup = (path) => path.split('.').reduce((n, k) => (n == null ? n : n[k]), src);

function resolve(value) {
  const m = typeof value === 'string' && /^\{(.+)\}$/.exec(value);
  if (!m) return value;
  const found = lookup(m[1]);
  if (found === undefined) fail(`broken reference ${value}`);
  return found;
}

const unit = (v) => {
  const m = typeof v === 'string' && /^(-?\d+(?:\.\d+)?)(px|ms)$/.exec(v);
  return m ? Number(m[1]) : v;
};

const strip = (node) =>
  Object.fromEntries(Object.entries(node).map(([k, v]) => [k, v && typeof v === 'object' ? strip(v) : unit(v)]));

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- checks ---------------------------------------------------------------

if (palette.length !== 64 || new Set(palette).size !== 64) {
  fail(`palette must hold 64 different colors, found ${palette.length}`);
}

// The card palette (D-22). A color token may come from either file until O-10 is settled.
const cyber = readFileSync(join(here, 'palette/gauntlet-cyber.hex'), 'utf8')
  .split('\n')
  .map((l) => l.trim().toLowerCase())
  .filter(Boolean)
  .map((h) => `#${h}`);

for (const [path, hex] of flatten(src.colors)) {
  if (!palette.includes(String(hex).toLowerCase()) && !cyber.includes(String(hex).toLowerCase())) {
    fail(`colors.${path.join('.')} = ${hex} is not in the master palette`);
  }
}

const native = { 'Departure Mono': src.gauntlet.font['body-native'], 'Jersey 15': src.gauntlet.font['display-native'] };
for (const [name, t] of Object.entries(src.typography)) {
  const base = native[t.fontFamily];
  if (!base) fail(`typography.${name}: "${t.fontFamily}" is not one of the two fonts`);
  else if (unit(t.fontSize) % base) fail(`typography.${name}: ${t.fontSize} is not a multiple of ${base}px`);
}

const LARGE = new Set(['{typography.display}', '{typography.display-lg}', '{typography.heading}']);
const contrastRows = [];
for (const [name, c] of Object.entries(src.components)) {
  for (const key of Object.keys(c)) resolve(c[key]);
  if (!c.backgroundColor || !c.textColor) continue;
  const ratio = contrast(resolve(c.backgroundColor), resolve(c.textColor));
  const need = LARGE.has(c.typography) ? 3 : 4.5;
  contrastRows.push([name, ratio, need]);
  if (ratio < need) fail(`components.${name}: contrast ${ratio.toFixed(2)} is below ${need}`);
}

// Card names must fit the nameplate. Reads card data, changes nothing.
const cardsFile = join(root, 'src/cards/cards.json');
let cardCount = 0;
if (existsSync(cardsFile)) {
  const { 'name-lines': maxLines, 'name-chars-per-line': maxChars } = src.gauntlet.card;
  for (const card of JSON.parse(readFileSync(cardsFile, 'utf8')).cards ?? []) {
    cardCount += 1;
    let words = card.name.split(' ');
    if (words.length === 1 && card.name.length > maxChars) {
      words = card.name.match(/[A-Z][a-z0-9]+|[A-Z0-9]+(?![a-z])/g) ?? words;
    }
    const lines = [];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if (last !== undefined && last.length + 1 + w.length <= maxChars) lines[lines.length - 1] = `${last} ${w}`;
      else lines.push(w);
    }
    if (lines.length > maxLines || lines.some((l) => l.length > maxChars)) {
      fail(`card name "${card.name}" does not fit ${maxLines} lines of ${maxChars}`);
    }
  }
}

// ---- outputs --------------------------------------------------------------

const components = Object.fromEntries(
  Object.entries(src.components).map(([name, c]) => [
    name,
    Object.fromEntries(
      Object.entries(c).map(([k, v]) => [
        k,
        k === 'typography' ? String(v).replace(/^\{typography\.(.+)\}$/, '$1') : unit(resolve(v)),
      ]),
    ),
  ]),
);

const tokens = {
  $comment:
    'Generated from DESIGN.md by design/build.mjs. Do not edit. Sizes are design pixels, times are milliseconds.',
  name: src.name,
  palette,
  colors: src.colors,
  typography: strip(src.typography),
  spacing: strip(src.spacing),
  rounded: strip(src.rounded),
  motion: strip(src.motion),
  ...strip(src.gauntlet),
  components,
};

const css = [
  '/* Generated from DESIGN.md by design/build.mjs. Do not edit. */',
  '/* Sizes are design pixels. Multiply by the frame scale before use. */',
  ':root {',
  ...palette.map((h, i) => `  --g-palette-${String(i + 1).padStart(2, '0')}: ${h};`),
  ...flatten(src.colors).map(([p, v]) => `  --g-color-${p.join('-')}: ${v};`),
  ...Object.entries(src.typography).flatMap(([n, t]) => [
    `  --g-font-${n}-family: "${t.fontFamily}";`,
    `  --g-font-${n}-size: ${t.fontSize};`,
    `  --g-font-${n}-line: ${t.lineHeight};`,
  ]),
  ...Object.entries(src.spacing).map(([n, v]) => `  --g-space-${n}: ${v};`),
  ...Object.entries(src.rounded).map(([n, v]) => `  --g-rounded-${n}: ${v};`),
  ...Object.entries(src.motion).flatMap(([n, m]) => [
    `  --g-motion-${n}-duration: ${m.duration};`,
    `  --g-motion-${n}-ease: ${m.timingFunction};`,
  ]),
  ...flatten(src.gauntlet).map(([p, v]) => `  --g-${p.join('-')}: ${v};`),
  '}',
  '',
].join('\n');

const gpl = [
  'GIMP Palette',
  'Name: Gauntlet 64 (Resurrect 64 by Kerrie Lake)',
  'Columns: 8',
  '#',
  ...palette.map((h) => {
    const rgb = [1, 3, 5].map((i) => String(parseInt(h.slice(i, i + 2), 16)).padStart(3));
    return `${rgb.join(' ')}\t${h}`;
  }),
  '',
].join('\n');

const outputs = [
  ['tokens.json', `${JSON.stringify(tokens, null, 2)}\n`],
  ['tokens.css', css],
  ['palette/gauntlet-64.gpl', gpl],
];

for (const [file, content] of outputs) {
  const path = join(here, file);
  const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
  if (current === content) continue;
  if (checkOnly) fail(`design/${file} is stale. Run: node design/build.mjs`);
  else {
    writeFileSync(path, content);
    console.log(`wrote design/${file}`);
  }
}

// ---- report ---------------------------------------------------------------

const lowest = [...contrastRows].sort((a, b) => a[1] - b[1])[0];
console.log(
  `${flatten(src.colors).length} colors in palette, ${contrastRows.length} text pairings checked` +
    ` (lowest: ${lowest[0]} at ${lowest[1].toFixed(2)}), ${cardCount} card names checked`,
);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log('design contract: ok');
