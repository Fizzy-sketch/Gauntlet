#!/usr/bin/env node
// Builds the world map sketch as one page. A design sketch, not game code. Owner: Tony.
// Reads the run, the tokens, the palette and the fonts from this repo.
// Usage: node docs/design/world-map-sketch/build.mjs [output folder]

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../../..');
// The built page goes under node_modules so that git and the linter ignore it. Pass a folder to put it somewhere else.
const OUT = process.argv[2] ?? join(REPO, 'node_modules/.cache/world-map-sketch');
mkdirSync(OUT, { recursive: true });
const read = (...p) => readFileSync(join(...p), 'utf8');
const b64 = (...p) => readFileSync(join(...p)).toString('base64');

const tokens = JSON.parse(read(REPO, 'design/tokens.json'));
const levelsFile = JSON.parse(read(REPO, 'src/levels/levels.json'));
const bossFile = JSON.parse(read(REPO, 'src/boss/boss.json'));
const palette = read(REPO, 'design/palette/gauntlet-64.hex')
  .split('\n')
  .filter(Boolean)
  .map((h) => `#${h.trim().toLowerCase()}`);

const run = [
  ...levelsFile.levels.flatMap((level, l) =>
    level.battles.map((battle, b) => ({
      id: battle.id,
      kind: battle.kind,
      field: level.field,
      level: l + 1,
      battle: b + 1,
    })),
  ),
  { id: bossFile.boss.id, kind: 'boss', field: bossFile.boss.field, level: null, battle: null },
];

const fields = {};
for (const [key, hex] of Object.entries(tokens.colors.field)) {
  const [name, stop] = key.split('-');
  fields[name] = { ...fields[name], [stop]: hex };
}

const flat = Object.fromEntries(Object.entries(tokens.colors).filter(([, v]) => typeof v === 'string'));
const data = {
  grid: tokens.grid,
  colors: flat,
  ramps: {
    primary: tokens.colors.shield,
    currency: tokens.colors.currency,
    warning: tokens.colors.warning,
    damage: tokens.colors.damage,
  },
  fields,
  palette,
  motion: Object.fromEntries(Object.entries(tokens.motion).map(([k, v]) => [k, v.duration])),
  idle: tokens.idle,
  crt: tokens.crt,
  run,
  battlesPerLevel: levelsFile.battlesPerLevel,
};

const fontDeparture = b64(REPO, 'design/fonts/DepartureMono-Regular.woff2');
const fontJersey = b64(REPO, 'design/fonts/Jersey15-Regular.ttf');
const engine = read(HERE, 'src/engine.js');

const CONCEPTS = [
  {
    file: 'night-city',
    title: 'Night City',
    stance: 'A coast on a dark sea. Wastes, the Firewall, Proxy Marsh, the city, then the CCC Security Center.',
  },
];

function page(concept) {
  const source = read(HERE, 'src', `${concept.file}.js`);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gauntlet world map: ${concept.title}</title>
<style>
@font-face { font-family: "Departure Mono"; src: url(data:font/woff2;base64,${fontDeparture}) format("woff2"); }
@font-face { font-family: "Jersey 15"; src: url(data:font/ttf;base64,${fontJersey}) format("truetype"); }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #000; color: #c7dcd0; font: 13px/1.4 "Departure Mono", ui-monospace, monospace; }
body { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 10px; padding-top: 8px; overflow: hidden; }
#frame { position: relative; line-height: 0; }
#game { display: block; image-rendering: pixelated; outline: none; cursor: default; }
#crt { position: absolute; inset: 0; pointer-events: none;
  background:
    repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0, rgba(0,0,0,0) calc(var(--u, 2px) / 2), rgba(0,0,0,${tokens.crt.scanline * 2}) calc(var(--u, 2px) / 2), rgba(0,0,0,${tokens.crt.scanline * 2}) var(--u, 2px)),
    radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${tokens.crt.vignette * 1.6}) 100%); }
#crt.off { display: none; }
.demo { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 6px; width: 100%; max-width: 100%; align-items: center; justify-content: center; }
.demo span { color: #9babb2; margin: 0 4px 0 10px; }
.demo button { font: inherit; color: #ffffff; background: #625565; border: 1px solid #2e222f; border-bottom-width: 3px; padding: 3px 9px; cursor: pointer; }
.demo button:hover { background: #7f708a; }
.demo button:focus-visible { outline: 2px solid #ffffff; outline-offset: 1px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
</head>
<body>
<div id="frame">
  <canvas id="game" tabindex="0" aria-label="World map. Arrow keys choose a stop. Enter starts the next fight."></canvas>
  <div id="crt"></div>
</div>
<div class="demo" aria-label="Demo controls. These are not part of the game screen.">
  <span>DEMO</span>
  <button data-act="win">Win this fight</button>
  <button data-act="reset">New run</button>
  <span>JUMP TO</span>
  <button data-jump="0">Level 1</button>
  <button data-jump="5">Level 2</button>
  <button data-jump="10">Level 3</button>
  <button data-jump="15">Level 4</button>
  <button data-jump="20">Boss</button>
  <span>LOOK</span>
  <button data-act="crt">CRT on/off</button>
</div>
<div id="live" class="sr" aria-live="polite"></div>
<script>window.GAUNTLET_DATA = ${JSON.stringify(data)};</script>
<script>
${source}
</script>
<script>
${engine}
</script>
</body>
</html>
`;
}

const pages = CONCEPTS.map(page);
if (pages.length > 1) {
  for (const [i, concept] of CONCEPTS.entries()) writeFileSync(join(OUT, `${concept.file}.html`), pages[i]);
}

const tabs = CONCEPTS.map(
  (c, i) =>
    `<button role="tab" id="tab-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}"><b>${c.title}</b><small>${c.stance}</small></button>`,
).join('\n    ');
const attr = (html) => html.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const frame = (c, i, source) =>
  `<iframe role="tabpanel" id="panel-${i}" aria-labelledby="tab-${i}" title="${c.title}" ${source} class="${i === 0 ? 'on' : ''}"></iframe>`;
const linked = CONCEPTS.map((c, i) => frame(c, i, `src="${c.file}.html"`)).join('\n    ');
const inlined = CONCEPTS.map((c, i) => frame(c, i, `srcdoc="${attr(pages[i])}"`)).join('\n    ');

const switcher = (frames) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gauntlet world map: three concepts</title>
<style>
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #000; color: #c7dcd0; font: 13px/1.35 ui-monospace, "DejaVu Sans Mono", monospace; }
body { display: flex; flex-direction: column; }
nav { display: flex; gap: 6px; padding: 6px; background: #2e222f; border-bottom: 2px solid #3e3546; }
nav button { flex: 1; text-align: left; font: inherit; color: #9babb2; background: #3e3546; border: 1px solid #2e222f; border-bottom: 3px solid #2e222f; padding: 6px 10px; cursor: pointer; }
nav button b { display: block; color: #c7dcd0; font-size: 15px; }
nav button small { display: block; font-size: 12px; }
nav button:hover { background: #625565; }
nav button[aria-selected="true"] { background: #4d9be6; color: #2e222f; border-bottom-color: #4d65b4; }
nav button[aria-selected="true"] b { color: #2e222f; }
nav button:focus-visible { outline: 2px solid #ffffff; outline-offset: -4px; }
main { position: relative; flex: 1; }
iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; opacity: 0; pointer-events: none; transition: opacity 200ms ease-out; }
iframe.on { opacity: 1; pointer-events: auto; }
@media (prefers-reduced-motion: reduce) { iframe { transition: none; } }
</style>
</head>
<body>
  <nav role="tablist" aria-label="World map concepts">
    ${tabs}
  </nav>
  <main>
    ${frames}
  </main>
<script>
const tabs = [...document.querySelectorAll('[role=tab]')];
const frames = [...document.querySelectorAll('iframe')];
function show(i) {
  tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
  frames.forEach((f, n) => f.classList.toggle('on', n === i));
  history.replaceState(null, '', '#' + i);
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => show(i));
  t.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const next = (i + step + tabs.length) % tabs.length;
    show(next);
    tabs[next].focus();
  });
});
const start = Number(location.hash.slice(1));
if (start > 0 && start < tabs.length) show(start);
</script>
</body>
</html>
`;

// One file, opened straight from disk. With one concept it is the page itself. With several it is a tabbed page.
if (pages.length > 1) writeFileSync(join(OUT, 'index.html'), switcher(linked));
writeFileSync(join(OUT, 'world-map.html'), pages.length > 1 ? switcher(inlined) : pages[0]);

console.log(`built ${join(OUT, 'world-map.html')}: ${CONCEPTS.length} concept(s), ${run.length} stops from the repo`);
