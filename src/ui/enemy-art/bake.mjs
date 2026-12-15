// Bakes the enemy sketches of Cameron (aqua) (docs/design/enemy-sketch/sketch.ts) to the PNG files and manifest.json of this folder.
// Run it again after a sketch changes: node src/ui/enemy-art/bake.mjs. Owner: Cameron (lead).
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const SKETCH = '/docs/design/enemy-sketch/sketch.ts';
// The fight screen has room for a sprite of 128 dp (ENEMY_SLOT of ../layout.ts). A bigger sketch is baked at two thirds of its size: 192 to 128, and 144 to 96.
const LARGEST = 128;
const SHRINK = 2 / 3;
const POOLS = {
  'level-1-battle-1': ['MX ROUTER', 'EX SWITCH', 'JUNOS RAT'],
  'level-1-battle-2': ['MIST AP', 'MIST MOTH'],
  'level-1-battle-3': ['PTX DISH', 'QFX CRAWLER'],
  'level-1-battle-4': ['SESSION SMART'],
  'level-1-mini-boss': ['THREAT LABS'],
  'level-2-battle-1': ['FORTIGATE', 'FORTIBAT'],
  'level-2-battle-2': ['FORTIWEB', 'FORTIBEETLE'],
  'level-2-battle-3': ['FORTISANDBOX', 'FORTICRAB'],
  'level-2-battle-4': ['FORTIANALYZER', 'FORTIWORM'],
  'level-2-mini-boss': ['FORTIGUARD LABS'],
  'level-3-battle-1': ['SENTINEL AGENT', 'SENTINEL FROG'],
  'level-3-battle-2': ['RANGER', 'RANGER HERON'],
  'level-3-battle-3': ['STORYLINE', 'STORYLINE EEL'],
  'level-3-battle-4': ['PURPLE AI', 'PURPLE GATOR'],
  'level-3-mini-boss': ['SENTINELLABS'],
  'level-4-battle-1': ['CORTEX XDR', 'PRISMA CLOUD'],
  'level-4-battle-2': ['QRADAR', 'GUARDIUM'],
  'level-4-battle-3': ['SECOPS', 'VIRUSTOTAL'],
  'level-4-battle-4': ['MANAGED DEFENSE', 'ADVANTAGE'],
  'level-4-mini-boss': ['OVERWATCH'],
};

function anything() {
  return new Proxy(() => anything(), { get: () => anything() });
}

// The sketch is a page: it draws to a canvas when it loads. It gets a canvas that takes every call and keeps nothing.
function standInPage() {
  globalThis.document = { querySelector: () => ({ getContext: () => anything() }) };
  globalThis.window = { innerWidth: 0, innerHeight: 0, addEventListener: () => undefined };
  globalThis.location = { search: '' };
}

function rgba(color) {
  if (color === null) return [0, 0, 0, 0];
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`A sprite color is not a hex color: ${color}`);
  return [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16)).concat(255);
}

// Each pixel of the smaller picture takes the color that covers the most of its area in the sketch.
function shrunk(sprite, size) {
  const step = sprite.w / size;
  const px = Array.from({ length: size * size }, (_, i) => {
    const left = (i % size) * step;
    const top = Math.floor(i / size) * step;
    const cover = new Map();
    for (let y = Math.floor(top); y < top + step; y += 1) {
      for (let x = Math.floor(left); x < left + step; x += 1) {
        const w = Math.min(x + 1, left + step) - Math.max(x, left);
        const h = Math.min(y + 1, top + step) - Math.max(y, top);
        const color = sprite.px[y * sprite.w + x] ?? null;
        cover.set(color, (cover.get(color) ?? 0) + w * h);
      }
    }
    return [...cover].reduce((most, entry) => (entry[1] > most[1] ? entry : most))[0];
  });
  return { w: size, h: size, px };
}

function chunk(type, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, sum]);
}

function png(sprite) {
  const stride = sprite.w * 4 + 1;
  const raw = Buffer.alloc(stride * sprite.h);
  sprite.px.forEach((color, i) => {
    raw.set(rgba(color), Math.floor(i / sprite.w) * stride + 1 + (i % sprite.w) * 4);
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(sprite.w, 0);
  header.writeUInt32BE(sprite.h, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

standInPage();
const server = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'export-the-sketched-enemies',
      transform: (code, id) => (id.endsWith(SKETCH) ? `${code}\nexport const SKETCHED = PAGES;\n` : null),
    },
  ],
});
const { SKETCHED } = await server.ssrLoadModule(SKETCH);
await server.close();

const sketched = new Map(SKETCHED.flatMap((page) => page.cast).map((entry) => [entry.name, entry.sprite]));
const pooled = Object.values(POOLS).flat();
const unplaced = [...sketched.keys()].filter((name) => !pooled.includes(name));
if (unplaced.length > 0) throw new Error(`No stop in POOLS for: ${unplaced.join(', ')}`);

for (const file of readdirSync(HERE)) if (file.endsWith('.png')) rmSync(resolve(HERE, file));
const art = Object.entries(POOLS).flatMap(([stop, names]) =>
  names.map((name) => {
    const drawn = sketched.get(name);
    if (!drawn) throw new Error(`The sketch has no enemy named ${name}`);
    const sprite = drawn.w > LARGEST && drawn.w === drawn.h ? shrunk(drawn, Math.round(drawn.w * SHRINK)) : drawn;
    if (sprite.w > LARGEST || sprite.w !== sprite.h) throw new Error(`${name} is ${sprite.w}x${sprite.h}`);
    const id = name.toLowerCase().replaceAll(' ', '-');
    const file = `${id}-${sprite.w}x${sprite.h}.png`;
    writeFileSync(resolve(HERE, file), png(sprite));
    return { id, name, stop, size: sprite.w, file };
  }),
);

const manifest = {
  version: '0.1.0',
  owner: 'Cameron (lead)',
  notes:
    'The enemy pictures of the fight screen, baked by bake.mjs from the sketches of Cameron (aqua) in docs/design/enemy-sketch. Do not edit by hand. A fight at a stop shows one enemy of that stop, picked at random (docs/VENDORS.md). size is the width and height in dp.',
  art,
};
const rows = art.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n');
const head = JSON.stringify({ ...manifest, art: [] }, null, 2).replace('"art": []', `"art": [\n${rows}\n  ]`);
writeFileSync(resolve(HERE, 'manifest.json'), `${head}\n`);
console.log(`Baked ${art.length} enemies to ${HERE}`);
