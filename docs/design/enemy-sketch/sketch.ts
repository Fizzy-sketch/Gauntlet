// Sketch sheets for the enemies of level 1. A proposal by Cameron (aqua); enemies belong to Tony.
// Open with npm run dev at /docs/design/enemy-sketch/index.html. Add ?page=2 for battles 2 and 3, ?page=3 for battle 4 and the mini boss.
import tokens from '../../../design/tokens.json';
import { P } from '../../../src/cards/palette';
import { drawText, drawTextCentered, wrap } from '../../../src/cards/pixel-font';
import { drawSprite, flat, Pen, type Sprite, tone } from '../../../src/cards/sprites';

const W = 640;
const H = 360;
const SIZE = 48;
const ELITE = 64;

// The Null Route Wastes palette: the field and surfaces of level 1 (DESIGN.md, D-39), with Juniper-green lights.
const C = tokens.colors;
const WASTES = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  dark: C.surface,
  bone: C.text,
  port: C.field['indigo-dark'],
  moss: C.field['moss-light'],
  mossDark: C.field['moss-dark'],
  rust: C.field['rust-light'],
  rustDark: C.field['rust-dark'],
  glow: C.health.light,
  glowDeep: C.health.base,
  spark: C.energy.light,
  berry: C.shield.deep,
};
const METAL = tone(WASTES.light, WASTES.base, WASTES.shade);
const DARK = tone(WASTES.base, WASTES.shade, WASTES.dark);

function edgeRouter(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 15, 3, DARK);
  p.box(22, 24, 4, 22, WASTES.shade);
  p.box(22, 24, 1, 22, WASTES.base);
  p.line(24, 30, 12, 44, WASTES.shade);
  p.line(25, 30, 37, 44, WASTES.shade);
  p.box(11, 4, 2, 12, WASTES.light);
  p.box(35, 4, 2, 12, WASTES.light);
  p.box(5, 15, 38, 11, WASTES.base);
  p.box(5, 15, 38, 2, WASTES.light);
  p.box(5, 24, 38, 2, WASTES.shade);
  p.box(40, 15, 3, 11, WASTES.shade);
  for (let i = 0; i < 8; i++) p.box(8 + i * 4, 19, 3, 3, WASTES.port);
  p.outline(WASTES.ink);
  for (const i of [0, 1, 3, 6]) p.box(9 + i * 4, 20, 1, 1, WASTES.glowDeep);
  p.box(11, 2, 2, 2, WASTES.glowDeep);
  p.box(35, 2, 2, 2, WASTES.glowDeep);
  p.box(38, 22, 2, 2, WASTES.glow);
  p.line(7, 26, 4, 34, WASTES.moss);
  p.line(15, 26, 16, 31, WASTES.moss);
  p.line(31, 26, 31, 32, WASTES.rust);
  p.line(19, 26, 18, 30, WASTES.rustDark);
  p.box(21, 43, 6, 2, WASTES.moss);
  p.set(26, 42, WASTES.mossDark);
  return p.done();
}

function accessSwitch(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 13, 3, DARK);
  p.box(9, 8, 3, 38, WASTES.shade);
  p.box(36, 8, 3, 38, WASTES.shade);
  p.box(9, 8, 30, 2, WASTES.shade);
  p.box(11, 18, 26, 8, WASTES.base);
  p.box(11, 18, 26, 2, WASTES.light);
  p.box(11, 24, 26, 2, WASTES.shade);
  p.box(11, 30, 26, 7, WASTES.shade);
  p.box(11, 30, 26, 1, WASTES.base);
  for (let i = 0; i < 6; i++) p.box(13 + i * 4, 21, 2, 2, WASTES.port);
  p.outline(WASTES.ink);
  p.box(13, 21, 1, 1, WASTES.glowDeep);
  p.box(25, 21, 1, 1, WASTES.glowDeep);
  p.box(34, 20, 2, 2, WASTES.glow);
  p.line(17, 26, 15, 36, WASTES.rust);
  p.line(21, 26, 24, 41, WASTES.moss);
  p.line(29, 26, 31, 34, WASTES.rust);
  p.line(10, 12, 10, 20, WASTES.rust);
  p.box(12, 43, 8, 2, WASTES.moss);
  p.set(37, 30, WASTES.rustDark);
  return p.done();
}

function cableRat(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.line(10, 36, 4, 32, WASTES.base);
  p.line(4, 32, 3, 25, WASTES.base);
  p.line(3, 25, 7, 21, WASTES.base);
  p.ell(21, 34, 12, 8, METAL);
  p.ell(34, 30, 6.5, 5.5, METAL);
  p.ell(31, 23, 3, 3.5, METAL);
  p.ell(31, 23, 1.5, 2, flat(WASTES.moss));
  p.box(13, 40, 3, 4, WASTES.shade);
  p.box(25, 40, 3, 4, WASTES.shade);
  p.box(40, 30, 2, 2, WASTES.moss);
  p.outline(WASTES.ink);
  p.box(35, 28, 2, 2, WASTES.glowDeep);
  p.line(41, 32, 46, 36, WASTES.rust);
  p.line(46, 36, 44, 44, WASTES.rust);
  p.rows(42, 24, ['.y.', 'yyy', '.y.'], { y: WASTES.spark });
  p.line(38, 32, 42, 34, WASTES.bone);
  return p.done();
}

function sessionRouter(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 17, 3, DARK);
  p.box(6, 12, 36, 32, WASTES.shade);
  p.box(6, 12, 36, 3, WASTES.base);
  p.box(8, 16, 32, 10, WASTES.base);
  p.box(8, 16, 32, 2, WASTES.light);
  p.box(8, 28, 32, 14, WASTES.base);
  p.box(8, 28, 32, 2, WASTES.light);
  p.box(38, 16, 2, 26, WASTES.shade);
  for (let i = 0; i < 6; i++) p.box(10 + i * 5, 19, 3, 4, WASTES.port);
  for (let i = 0; i < 3; i++) p.box(11 + i * 9, 32, 7, 7, WASTES.port);
  p.box(18, 4, 12, 8, WASTES.shade);
  p.box(18, 4, 12, 2, WASTES.base);
  p.outline(WASTES.ink);
  for (const i of [0, 2, 3, 5]) p.box(11 + i * 5, 20, 1, 2, WASTES.glowDeep);
  for (let i = 0; i < 3; i++) p.box(13 + i * 9, 34, 3, 3, WASTES.berry);
  p.box(22, 6, 4, 2, WASTES.glow);
  p.line(4, 26, 2, 40, WASTES.moss);
  p.line(43, 30, 46, 42, WASTES.rust);
  p.line(7, 16, 7, 28, WASTES.rust);
  p.box(10, 42, 10, 2, WASTES.moss);
  p.box(30, 43, 6, 1, WASTES.mossDark);
  return p.done();
}

/** The mini boss, Threat Labs: a lattice relay tower with a core switch for a head, wrapped in cable. */
function backboneSentinel(): Sprite {
  const p = new Pen(ELITE, ELITE);
  const mast = WASTES.shade;
  p.ell(32, 61, 24, 3, DARK);
  p.box(14, 56, 36, 5, WASTES.base);
  p.box(14, 56, 36, 1, WASTES.light);
  p.box(46, 56, 4, 5, WASTES.shade);
  for (const dx of [0, 1, 2]) {
    p.line(19 + dx, 56, 26 + dx, 25, mast);
    p.line(45 - dx, 56, 38 - dx, 25, mast);
  }
  for (let y = 27; y < 55; y += 5) {
    const inset = (y - 25) * 0.22;
    p.line(26 - inset, y, 38 + inset, y + 5, mast);
    p.line(38 + inset, y, 26 - inset, y + 5, mast);
    p.line(26 - inset, y, 38 + inset, y, WASTES.base);
  }
  for (const [x0, y0, x1, y1, x2, y2] of [
    [22, 24, 9, 31, 4, 50],
    [42, 24, 55, 31, 60, 50],
    [25, 26, 14, 43, 9, 62],
    [39, 26, 50, 43, 55, 62],
    [20, 21, 4, 21, 0, 36],
    [44, 21, 60, 21, 63, 36],
    [28, 27, 22, 47, 19, 62],
    [36, 27, 42, 47, 45, 62],
  ] as const) {
    for (const d of [0, 1]) {
      p.line(x0 + d, y0, x1 + d, y1, d ? WASTES.shade : WASTES.base);
      p.line(x1 + d, y1, x2 + d, y2, d ? WASTES.shade : WASTES.base);
    }
  }
  p.box(12, 3, 40, 23, WASTES.base);
  p.box(12, 3, 40, 3, WASTES.light);
  p.box(12, 22, 40, 4, WASTES.shade);
  p.box(47, 3, 5, 23, WASTES.shade);
  p.box(16, 8, 32, 13, WASTES.ink);
  p.box(28, 0, 8, 3, WASTES.shade);
  p.box(8, 7, 4, 15, WASTES.shade);
  p.box(52, 7, 4, 15, WASTES.shade);
  p.box(8, 7, 4, 2, WASTES.base);
  p.box(52, 7, 4, 2, WASTES.base);
  p.outline(WASTES.ink);
  p.rows(18, 9, ['iii.....', 'iiiii...', '.iiiiii.'], { i: WASTES.glow });
  p.rows(38, 9, ['.....iii', '...iiiii', '.iiiiii.'], { i: WASTES.glow });
  p.box(21, 11, 2, 1, WASTES.glowDeep);
  p.box(41, 11, 2, 1, WASTES.glowDeep);
  for (let x = 18; x < 46; x += 3) {
    p.box(x, 15, 2, 4, WASTES.bone);
    p.set(x, 18, WASTES.light);
  }
  p.box(31, 0, 2, 2, WASTES.glowDeep);
  for (const [x, y] of [
    [4, 50],
    [60, 50],
    [9, 62],
    [55, 62],
    [0, 36],
    [63, 36],
    [19, 62],
    [45, 62],
  ] as const) {
    p.set(x, y, WASTES.glow);
    p.set(x + 1, y - 1, WASTES.glow);
    p.set(x - 1, y - 1, WASTES.glowDeep);
  }
  p.box(15, 56, 9, 2, WASTES.moss);
  p.box(38, 57, 8, 2, WASTES.moss);
  p.set(20, 55, WASTES.mossDark);
  p.line(13, 6, 13, 14, WASTES.rust);
  p.line(50, 10, 50, 18, WASTES.rustDark);
  return p.done();
}

function accessPoint(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 12, 3, DARK);
  p.box(22, 18, 4, 27, WASTES.shade);
  p.box(22, 18, 1, 27, WASTES.base);
  p.box(18, 40, 12, 4, WASTES.shade);
  p.ell(24, 16, 14, 5, DARK);
  p.ell(24, 13, 14, 5, METAL);
  p.line(26, 22, 33, 34, WASTES.moss);
  p.outline(WASTES.ink);
  p.ring(24, 13, 8, 2.5, WASTES.glowDeep);
  p.set(16, 13, WASTES.glow);
  for (const [r, color] of [
    [17, WASTES.glowDeep],
    [21, WASTES.moss],
  ] as const) {
    p.ring(24, 14, r, r * 0.6, color, 0, Math.PI * 1.15, Math.PI * 1.85);
  }
  p.line(21, 24, 21, 30, WASTES.rust);
  return p.done();
}

function staticMoth(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const wing = tone(WASTES.light, WASTES.base, WASTES.shade);
  p.ell(14, 18, 11, 9, wing);
  p.ell(34, 18, 11, 9, wing);
  p.ell(16, 32, 8, 7, DARK);
  p.ell(32, 32, 8, 7, DARK);
  p.ell(24, 26, 3.5, 12, tone(WASTES.base, WASTES.shade, WASTES.dark));
  p.ell(24, 13, 3.5, 3, METAL);
  p.ell(14, 18, 4, 3, flat(WASTES.port));
  p.ell(34, 18, 4, 3, flat(WASTES.port));
  p.outline(WASTES.ink);
  p.line(22, 11, 17, 3, WASTES.base);
  p.line(26, 11, 31, 3, WASTES.base);
  p.set(23, 13, WASTES.glow);
  p.set(25, 13, WASTES.glow);
  p.set(14, 18, WASTES.glowDeep);
  p.set(34, 18, WASTES.glowDeep);
  for (const [x, y] of [
    [5, 8],
    [43, 9],
    [6, 38],
    [42, 37],
  ] as const) {
    p.rows(x - 1, y - 1, ['.y.', 'yyy', '.y.'], { y: WASTES.spark });
  }
  return p.done();
}

function uplinkDish(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 15, 3, DARK);
  p.line(24, 28, 12, 44, WASTES.shade);
  p.line(24, 28, 36, 44, WASTES.shade);
  p.line(24, 28, 24, 44, WASTES.shade);
  p.ell(22, 18, 16, 13, METAL);
  p.ell(23, 19, 11, 9, DARK);
  p.outline(WASTES.ink);
  p.line(10, 12, 18, 22, WASTES.ink);
  p.line(18, 22, 16, 28, WASTES.ink);
  p.line(23, 19, 36, 8, WASTES.light);
  p.box(35, 6, 4, 4, WASTES.shade);
  p.box(36, 7, 2, 2, WASTES.glow);
  p.line(8, 20, 9, 28, WASTES.rust);
  p.box(14, 42, 8, 2, WASTES.moss);
  return p.done();
}

function pitCrawler(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const shell = tone(WASTES.base, WASTES.shade, WASTES.dark);
  for (const [x, r] of [
    [8, 4],
    [15, 5],
    [23, 6],
    [31, 5.5],
  ] as const) {
    p.line(x - 2, 38, x - 4, 44, WASTES.shade);
    p.line(x + 2, 38, x + 4, 44, WASTES.shade);
    p.ell(x, 36 - r * 0.6, r, r, shell);
  }
  p.ell(39, 31, 7, 6, METAL);
  p.outline(WASTES.ink);
  for (const x of [10, 17, 25]) p.line(x, 31, x + 2, 36, WASTES.rust);
  p.box(40, 29, 2, 2, WASTES.glow);
  p.box(43, 30, 2, 2, WASTES.glow);
  p.line(41, 26, 38, 16, WASTES.moss);
  p.line(44, 26, 46, 15, WASTES.moss);
  p.set(38, 15, WASTES.spark);
  p.set(46, 14, WASTES.spark);
  return p.done();
}

interface Entry {
  sprite: Sprite;
  name: string;
  kind: string;
  hp: number;
  weak: string;
  resist: string;
  moves: readonly string[];
  note: string;
}

interface Page {
  title: string;
  cast: readonly Entry[];
}

const PAGES: readonly Page[] = [
  {
    title: 'LEVEL 1  BATTLE 1',
    cast: [
      {
        sprite: edgeRouter(),
        name: 'EDGE ROUTER',
        kind: 'DEFENSE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['NULL-ROUTE THE SOURCE: SHIELD 4', 'LOG THE SESSION: DETECT 3', 'RAISE AN ALARM: DETECT 5'],
        note: 'A BACKBONE ROUTER ON A LEANING RELAY MAST. EXPOSED AND UNPATCHED.',
      },
      {
        sprite: accessSwitch(),
        name: 'ACCESS SWITCH',
        kind: 'DEFENSE',
        hp: 22,
        weak: 'CREDENTIAL',
        resist: 'NONE',
        moves: ['LOCK THE PORT: SHIELD 4', 'SEND A TRAP: DETECT 3', 'SHUT THE VLAN: DETECT 5'],
        note: 'A SWITCH IN A BROKEN RACK, STILL ON ITS FACTORY PASSWORD.',
      },
      {
        sprite: cableRat(),
        name: 'CABLE RAT',
        kind: 'CREATURE',
        hp: 20,
        weak: 'FLOOD',
        resist: 'PHISH',
        moves: ['GNAW THE UPLINK: DETECT 3', 'SCURRY: SHIELD 3', 'CHEW THROUGH: DETECT 5'],
        note: 'A SCAVENGER OF THE RUINS. IT CHEWS LIVE CABLE AND TRIPS ALARMS.',
      },
    ],
  },
  {
    title: 'BATTLES 2 AND 3',
    cast: [
      {
        sprite: accessPoint(),
        name: 'ACCESS POINT',
        kind: 'BATTLE 2',
        hp: 26,
        weak: 'PHISH',
        resist: 'STEALTH',
        moves: ['SCAN THE AIR: DETECT 3', 'KICK A CLIENT: SHIELD 4', 'ROGUE ALERT: DETECT 5'],
        note: 'A CLOUD-RUN ACCESS POINT ON A DEAD LAMP POST. IT HEARS EVERY DEVICE, BUT TRUSTS A FRIENDLY LOGIN PAGE.',
      },
      {
        sprite: staticMoth(),
        name: 'STATIC MOTH',
        kind: 'BATTLE 2 CREATURE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['FLUTTER: SHIELD 3', 'SWARM THE SIGNAL: DETECT 4', 'WHITE NOISE: DETECT 5'],
        note: 'DRAWN TO RADIO NOISE. A FLOOD OF TRAFFIC ONLY FEEDS IT.',
      },
      {
        sprite: uplinkDish(),
        name: 'UPLINK DISH',
        kind: 'BATTLE 3',
        hp: 28,
        weak: 'INJECTION',
        resist: 'EXPLOIT',
        moves: ['LOCK ON: SHIELD 5', 'BEAM THE LOGS: DETECT 4', 'WIDE SWEEP: DETECT 5'],
        note: 'A CRACKED DISH ON THE CRATER RIM. IT RELAYS ANY SIGNAL IT IS SENT.',
      },
      {
        sprite: pitCrawler(),
        name: 'PIT CRAWLER',
        kind: 'BATTLE 3 CREATURE',
        hp: 26,
        weak: 'STEALTH',
        resist: 'FLOOD',
        moves: ['BURROW: SHIELD 4', 'LASH OUT: DETECT 4', 'COIL AND STRIKE: DETECT 6'],
        note: 'SOMETHING THE PIT CHANGED. FIBER GLOWS UNDER ITS SHELL. IT HUNTS BY SOUND.',
      },
    ],
  },
  {
    title: 'BATTLE 4 AND MINI BOSS',
    cast: [
      {
        sprite: sessionRouter(),
        name: 'SESSION ROUTER',
        kind: 'DEFENSE',
        hp: 30,
        weak: 'STEALTH',
        resist: 'CREDENTIAL',
        moves: ['DROP THE SESSION: SHIELD 5', 'CHECK THE TOKEN: DETECT 4', 'REVOKE ACCESS: DETECT 6'],
        note: 'A HEAVY ROUTER THAT CHECKS EVERY LOGIN. IT TRUSTS NOTHING IT SEES, SO IT MISSES WHAT IT CANNOT SEE.',
      },
      {
        sprite: backboneSentinel(),
        name: 'THREAT LABS',
        kind: 'JUNIPER MINI BOSS',
        hp: 70,
        weak: 'INJECTION',
        resist: 'FLOOD, EXPLOIT',
        moves: [
          'WAIL ON EVERY PORT: DETECT 8',
          'COIL THE CABLES: SHIELD 8',
          'TRACE THE ROUTE: DETECT 5',
          'SCREAM THROUGH THE WASTES: DETECT 10',
        ],
        note: 'THE WATCHTOWER OF JUNIPER THREAT LABS: A RELAY TOWER WITH A CORE SWITCH FOR A HEAD, WRAPPED IN LIVE CABLE. ITS ALARM CARRIES ACROSS THE WASTES TO SCARE OFF ATTACKERS.',
      },
    ],
  },
];

const found = document.querySelector<HTMLCanvasElement>('#sheet');
if (!found) throw new Error('#sheet canvas missing');
const canvas: HTMLCanvasElement = found;
const context = canvas.getContext('2d');
if (!context) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = context;
const pageNumber = Number(new URLSearchParams(location.search).get('page') ?? '1');
const page = PAGES[Math.min(Math.max(pageNumber, 1), PAGES.length) - 1] ?? PAGES[0];

const CARD_TOP = 32;
const CARD_H = 320;
const ART_H = 150;
const PAD = 6;
const LINE = 10;

function panel(x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = P.void;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = P.deep;
  ctx.fillRect(x, y, w, h);
}

function lines(text: string, x: number, y: number, width: number, color: string): number {
  let at = y;
  for (const line of wrap(text, width)) {
    drawText(ctx, line, x, at, color);
    at += LINE;
  }
  return at;
}

function details(entry: Entry, x: number, top: number, width: number): void {
  const mid = x + width / 2;
  drawTextCentered(ctx, entry.name, mid, top, P.mist, 2, P.void);
  drawTextCentered(ctx, `${entry.kind}  HP ${entry.hp}`, mid, top + 20, P.aqua);
  drawText(ctx, `WEAK: ${entry.weak}`, x + PAD, top + 36, P.lime);
  drawText(ctx, `RESISTS: ${entry.resist}`, x + PAD, top + 48, P.rose);
  let y = top + 64;
  for (const move of entry.moves) y = lines(move, x + PAD, y, width - PAD * 2, P.ice);
  lines(entry.note, x + PAD, y + 4, width - PAD * 2, P.steel);
}

function card(entry: Entry, x: number, width: number): void {
  panel(x, CARD_TOP, width, CARD_H);
  const art = entry.sprite.w * 3;
  if (width >= 400) {
    ctx.fillStyle = WASTES.mossDark;
    ctx.fillRect(x + 4, CARD_TOP + 4, art + 8, CARD_H - 8);
    drawSprite(ctx, entry.sprite, x + 8, CARD_TOP + (CARD_H - art) / 2, 3);
    details(entry, x + art + 12, CARD_TOP + 8, width - art - 14);
    return;
  }
  ctx.fillStyle = WASTES.mossDark;
  ctx.fillRect(x + 4, CARD_TOP + 4, width - 8, ART_H);
  drawSprite(ctx, entry.sprite, x + (width - art) / 2, CARD_TOP + 6, 3);
  details(entry, x, CARD_TOP + ART_H + 10, width);
}

function draw(): void {
  if (!page) return;
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  canvas.width = W * scale;
  canvas.height = H * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = P.night;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, page.title, 10, 8, P.pink, 2, P.plum);
  drawText(ctx, 'NULL ROUTE WASTES - JUNIPER - SKETCH', 400, 12, P.steel);
  if (page.cast.length === 4) {
    page.cast.forEach((entry, i) => {
      card(entry, 10 + i * 157, 152);
    });
  } else if (page.cast.length === 3) {
    page.cast.forEach((entry, i) => {
      card(entry, 10 + i * 210, 200);
    });
  } else {
    const [first, boss] = page.cast;
    if (first) card(first, 10, 200);
    if (boss) card(boss, 220, 410);
  }
}

draw();
window.addEventListener('resize', draw);
