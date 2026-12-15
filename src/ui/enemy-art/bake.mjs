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
// Each enemy is baked at the size of its sketch, one pixel to one dp, so that the sizes of the enemies compare: 48, 144 and 192 dp.
// A picture taller than the room above the stage has its foot under the stage (ENEMY_SLOT and ENEMY_LARGEST of ../layout.ts).
const LARGEST = 192;
// The sketch names no motion for the mechs: they breathe (docs/VENDORS.md, Animations).
const DEFAULT_MOTION = 'breathe';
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
      transform: (code, id) =>
        id.endsWith(SKETCH)
          ? `${code}\nexport const SKETCHED = PAGES;\nexport const MOVES = MOTION;\nexport const FACES = FACE;\nexport const DIVE = STOOP;\n`
          : null,
    },
  ],
});
const { SKETCHED, MOVES, FACES, DIVE } = await server.ssrLoadModule(SKETCH);
await server.close();

const sketched = new Map(SKETCHED.flatMap((page) => page.cast).map((entry) => [entry.name, entry.sprite]));
const kinds = new Map(SKETCHED.flatMap((page) => page.cast).map((entry) => [entry.name, entry.kind]));
// As defeatOf of the sketch: mini bosses and the mechs of level 4 break apart, creatures run off, and machines power down.
function defeatOf(name, stop) {
  const kind = kinds.get(name) ?? '';
  if (kind.includes('MINI BOSS') || stop.startsWith('level-4')) return 'break-apart';
  return kind.includes('CREATURE') ? 'flee' : 'power-down';
}
const pooled = Object.values(POOLS).flat();
const unplaced = [...sketched.keys()].filter((name) => !pooled.includes(name));
if (unplaced.length > 0) throw new Error(`No stop in POOLS for: ${unplaced.join(', ')}`);

for (const file of readdirSync(HERE)) if (file.endsWith('.png')) rmSync(resolve(HERE, file));
const art = Object.entries(POOLS).flatMap(([stop, names]) =>
  names.map((name) => {
    const sprite = sketched.get(name);
    if (!sprite) throw new Error(`The sketch has no enemy named ${name}`);
    if (sprite.w > LARGEST || sprite.w !== sprite.h) throw new Error(`${name} is ${sprite.w}x${sprite.h}`);
    const id = name.toLowerCase().replaceAll(' ', '-');
    const file = `${id}-${sprite.w}x${sprite.h}.png`;
    writeFileSync(resolve(HERE, file), png(sprite));
    return {
      id,
      name,
      stop,
      size: sprite.w,
      file,
      motion: MOVES[name] ?? DEFAULT_MOTION,
      defeat: defeatOf(name, stop),
    };
  }),
);

const idOf = (name) => name.toLowerCase().replaceAll(' ', '-');
// The boxes of the sketch are in pixels of the sketch. A baked picture can be smaller.
function shrinkOf(name) {
  const drawn = sketched.get(name);
  const baked = art.find((entry) => entry.name === name);
  if (!drawn || !baked) throw new Error(`The sketch has a face or a move for ${name}, which is not an enemy`);
  return baked.size / drawn.w;
}
const boxOf = ([x, y, w, h], k) => ({
  x: Math.round(x * k),
  y: Math.round(y * k),
  w: Math.round(w * k),
  h: Math.round(h * k),
});
const faces = Object.fromEntries(
  Object.entries(FACES).map(([name, face]) => {
    const k = shrinkOf(name);
    const made = { eyes: face.eyes.map((eye) => boxOf(eye, k)), lid: face.lid, slit: face.slit };
    if (face.jaw) {
      made.jaw = {
        upper: boxOf(face.jaw.upper, k),
        lower: boxOf(face.jaw.lower, k),
        throat: boxOf(face.jaw.throat, k),
      };
    }
    if (face.scan) {
      made.scan = {
        x: Math.round(face.scan.tip[0] * k),
        y: Math.round(face.scan.tip[1] * k),
        foot: Math.round(face.scan.foot * k),
        half: Math.round(face.scan.half * k),
      };
    }
    if (face.loose) made.loose = face.loose.map((box) => boxOf(box, k));
    return [idOf(name), made];
  }),
);
const diveShrink = shrinkOf(DIVE.name);
const extras = {
  version: '0.1.0',
  owner: 'Cameron (lead)',
  notes:
    'The moving faces of the mini bosses and the stoop of OverWatch, baked by bake.mjs from FACE and STOOP of the sketch of Cameron (aqua). Do not edit by hand. The numbers are dp of the baked picture.',
  faces,
  stoop: {
    id: idOf(DIVE.name),
    shrink: diveShrink,
    core: { x: Math.round(DIVE.core[0] * diveShrink), y: Math.round(DIVE.core[1] * diveShrink) },
    eye: { x: Math.round(DIVE.eye[0] * diveShrink), y: Math.round(DIVE.eye[1] * diveShrink) },
  },
};
writeFileSync(resolve(HERE, 'extras.json'), `${JSON.stringify(extras, null, 2)}\n`);

const manifest = {
  version: '0.1.0',
  owner: 'Cameron (lead)',
  notes:
    'The enemy pictures of the fight screen, baked by bake.mjs from the sketches of Cameron (aqua) in docs/design/enemy-sketch. Do not edit by hand. A fight at a stop shows one enemy of that stop, picked at random (docs/VENDORS.md). size is the width and height in dp. motion is the idle motion of the enemy in the sketch, and defeat is how it leaves the fight when it is beaten.',
  art,
};
const rows = art.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n');
const head = JSON.stringify({ ...manifest, art: [] }, null, 2).replace('"art": []', `"art": [\n${rows}\n  ]`);
writeFileSync(resolve(HERE, 'manifest.json'), `${head}\n`);
console.log(`Baked ${art.length} enemies to ${HERE}`);
