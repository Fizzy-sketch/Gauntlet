// Prints the land of the map sketch as text and checks that every stop is on land in its level.
// Usage: node docs/design/world-map-sketch/check.cjs
globalThis.window = {};
require(require('node:path').resolve(process.argv[2] ?? `${__dirname}/src/night-city.js`));
const C = window.CONCEPT,
  G = C.debug;
const pts = C.path().points;
const stops = pts.filter((p) => p[2]);
const lines = [];
for (let y = 24; y < 312; y += 8) {
  let row = '';
  for (let x = 2; x < 640; x += 4) {
    const s = stops.findIndex((p) => Math.abs(p[0] - x) <= 2 && Math.abs(p[1] - y) <= 4);
    if (s >= 0) {
      row += s % 5 === 4 && s < 20 ? 'M' : s === 20 ? 'B' : '*';
      continue;
    }
    if (G.LABELS.some((l) => Math.abs(l.x - x) < 2 && Math.abs(l.y + 6 - y) < 4)) {
      row += 'L';
      continue;
    }
    row += G.isLand(x, y) ? String(G.levelOf(x, y)) : ' ';
  }
  lines.push(row);
}
console.log(lines.join('\n'));
const probs = [];
stops.forEach((p, i) => {
  const want = i === 20 ? 4 : Math.floor(i / 5);
  const land = G.isLand(p[0], p[1]);
  const lvl = G.levelOf(p[0], p[1]);
  const gate = i === 9;
  if (!land || (!gate && lvl !== want))
    probs.push(`stop ${i} (${p[0]},${p[1]}) land=${land} level=${lvl} want=${want}`);
});
console.log('gate', G.GATE, 'problems:', probs.length ? probs : 'none');
