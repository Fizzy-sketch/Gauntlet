// Sketch sheets for the enemies of level 1. A proposal by Cameron (aqua); enemies belong to Tony.
// Open with npm run dev at /docs/design/enemy-sketch/index.html?page=N. Level 1 is pages 1 to 3, level 2 pages 4 to 6, level 3 pages 7 to 9, level 4 pages 10 to 12.
import tokens from '../../../design/tokens.json';
import { P } from '../../../src/cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../../../src/cards/pixel-font';
import { drawSprite, flat, Pen, type Sprite, type Tone, tone } from '../../../src/cards/sprites';

const W = 640;
const H = 360;
const SIZE = 48;
const ELITE = 64;
const BOSS = 96;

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
// Firewall Ridge: rust ground, basalt and lava (DESIGN.md, D-39 and D-49), with lights in the red and white of the Fortinet mark.
const RIDGE = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  dark: C.surface,
  basalt: C.field['indigo-dark'],
  rust: C.field['rust-light'],
  lava: C.warning.light,
  lavaHot: C.warning.base,
  red: C.damage.base,
  redDeep: C.damage.deep,
  white: C['text-strong'],
  steam: C.text,
};
const FIRE = tone(RIDGE.lava, RIDGE.lavaHot, RIDGE.red);
const ROCK = tone(RIDGE.base, RIDGE.shade, RIDGE.dark);
const METAL = tone(WASTES.light, WASTES.base, WASTES.shade);
const DARK = tone(WASTES.base, WASTES.shade, WASTES.dark);

// Proxy Marsh: teal water, reeds and boardwalks (DESIGN.md, D-39), with SentinelOne-purple lights.
const MARSH = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  dark: C.surface,
  field: C.field['teal-dark'],
  water: C.field['teal-light'],
  mint: C.energy.base,
  mintLit: C.energy.light,
  reed: C.field['pine-light'],
  reedDark: C.field['pine-dark'],
  leaf: C.health.light,
  moss: C.field['moss-light'],
  mossDark: C.field['moss-dark'],
  wood: C.field['rust-dark'],
  woodLit: C.warning.deep,
  beak: C.warning.light,
  purple: C.status.base,
  purpleDeep: C.status.deep,
  purpleLit: C.status.light,
  eel: C.shield.deep,
  eelDark: C.field['indigo-light'],
  eelDeep: C.field['indigo-dark'],
  white: C['text-strong'],
  bone: C.text,
};
const STEEL = tone(MARSH.light, MARSH.base, MARSH.shade);
// SentinelOne's colors, mapped to the nearest of the game palette: purple, deep purple, acid green and cloud.
const S1 = {
  purple: P.violet,
  deep: P.plum,
  night: P.night,
  acid: C.health.light,
  acidDeep: C.health.base,
  cloud: P.lilac,
  white: C['text-strong'],
};
const VIOLET = tone(MARSH.purpleLit, MARSH.purple, MARSH.purpleDeep);

function ripples(p: Pen, y: number, spots: readonly (readonly [number, number])[]): void {
  for (const [x, w] of spots) {
    p.box(x + 1, y, w - 2, 1, MARSH.water);
    p.box(x + 2, y, Math.min(3, w - 4), 1, MARSH.mint);
  }
}

function reeds(p: Pen, xs: readonly number[], foot: number): void {
  xs.forEach((x, i) => {
    const top = foot - 9 - (i % 3) * 3;
    const tip = x + (i % 2 ? 1 : -1);
    p.line(x, foot, tip, top, MARSH.reedDark);
    p.line(x - 1, foot - 2, tip - 1, top + 2, MARSH.reed);
    p.box(tip, top - 2, 1, 3, MARSH.wood);
  });
}

function purpleEye(p: Pen, cx: number, cy: number, rx: number, ry: number): void {
  p.ell(cx, cy, rx + 1.5, ry + 1.5, flat(MARSH.ink));
  p.ell(cx, cy, rx, ry, VIOLET);
  p.ell(cx, cy, rx * 0.35, ry * 0.6, flat(MARSH.ink));
  p.box(cx - 1, cy - 1, 2, 1, MARSH.white);
}

function roundBox(p: Pen, x: number, y: number, w: number, h: number, r: number, c: string): void {
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const dx = Math.max(r - xx - 0.5, xx + 0.5 - (w - r), 0);
      const dy = Math.max(r - yy - 0.5, yy + 0.5 - (h - r), 0);
      if (dx * dx + dy * dy <= r * r) p.set(x + xx, y + yy, c);
    }
  }
}

// The Fortinet mark: a grid of three by three red blocks with no center and round outer corners, on a white plate.
function fortiMark(p: Pen, x: number, y: number, cw: number, ch: number, gap: number, r: number): void {
  const w = cw * 3 + gap * 2;
  const h = ch * 3 + gap * 2;
  const pad = gap + 1;
  roundBox(p, x - pad - 1, y - pad - 1, w + pad * 2 + 2, h + pad * 2 + 2, r + 2, RIDGE.ink);
  roundBox(p, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 1, RIDGE.white);
  p.box(x - pad + r + 1, y + h + pad - 1, w + pad * 2 - r * 2 - 2, 1, RIDGE.steam);
  p.box(x - pad + r, y - pad + 1, w + pad * 2 - r * 2, 1, RIDGE.white);
  roundBox(p, x, y, w, h, r, RIDGE.red);
  for (const k of [1, 2]) {
    p.box(x + k * (cw + gap) - gap, y, gap, h, RIDGE.white);
    p.box(x, y + k * (ch + gap) - gap, w, gap, RIDGE.white);
  }
  p.box(x + cw, y + ch, cw + gap * 2, ch + gap * 2, RIDGE.white);
}

function edgeRouter(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 15, 3, DARK);
  p.box(22, 24, 4, 22, WASTES.shade);
  p.box(22, 24, 1, 22, WASTES.base);
  p.line(24, 30, 12, 44, WASTES.shade);
  p.line(25, 30, 37, 44, WASTES.shade);
  p.box(11, 4, 2, 12, WASTES.light);
  p.box(35, 4, 2, 12, WASTES.light);
  roundBox(p, 5, 15, 38, 11, 2, WASTES.base);
  p.box(5, 15, 38, 2, WASTES.light);
  p.box(5, 24, 38, 2, WASTES.shade);
  p.box(40, 15, 3, 11, WASTES.shade);
  for (let i = 0; i < 8; i++) p.box(8 + i * 4, 19, 3, 3, WASTES.port);
  p.outline(WASTES.ink);
  for (const i of [0, 1, 3, 6]) p.box(9 + i * 4, 20, 1, 1, WASTES.glowDeep);
  p.box(11, 2, 2, 2, WASTES.glowDeep);
  p.box(35, 2, 2, 2, WASTES.glowDeep);
  p.box(38, 22, 2, 2, WASTES.glow);
  p.line(7, 25, 4, 34, WASTES.moss);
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
  roundBox(p, 11, 18, 26, 8, 2, WASTES.base);
  p.box(11, 18, 26, 2, WASTES.light);
  p.box(11, 24, 26, 2, WASTES.shade);
  roundBox(p, 11, 30, 26, 7, 2, WASTES.shade);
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
  p.line(41, 31, 45, 35, WASTES.rust);
  p.line(45, 35, 44, 42, WASTES.rust);
  p.box(41, 26, 2, 2, WASTES.spark);
  p.line(38, 32, 42, 34, WASTES.bone);
  return p.done();
}

function sessionRouter(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 17, 3, DARK);
  roundBox(p, 6, 12, 36, 32, 2, WASTES.shade);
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
  roundBox(p, 12, 3, 40, 23, 3, WASTES.base);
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
    [59, 50],
    [10, 60],
    [54, 60],
    [20, 59],
    [44, 59],
  ] as const)
    p.box(x, y, 2, 2, WASTES.glowDeep);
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
  p.line(26, 18, 33, 31, WASTES.moss);
  p.outline(WASTES.ink);
  p.ring(24, 13, 8, 2.5, WASTES.glowDeep);
  p.set(16, 13, WASTES.glow);
  for (const [r, color] of [
    [17, WASTES.glowDeep],
    [21, WASTES.moss],
  ] as const) {
    p.ring(24, 14, r, r * 0.6, color, 0, Math.PI * 1.15, Math.PI * 1.85);
  }
  p.line(21, 17, 21, 27, WASTES.rust);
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
    [7, 13],
    [41, 13],
    [10, 34],
    [38, 34],
  ] as const)
    p.box(x, y, 2, 2, WASTES.spark);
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
  p.line(11, 13, 18, 22, WASTES.light);
  p.line(18, 22, 16, 28, WASTES.ink);
  p.line(23, 19, 36, 8, WASTES.light);
  roundBox(p, 35, 6, 4, 4, 1, WASTES.shade);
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
  p.box(38, 15, 2, 2, WASTES.spark);
  p.box(45, 14, 2, 2, WASTES.spark);
  return p.done();
}

function branchFirewall(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 18, 3, DARK);
  roundBox(p, 6, 16, 36, 26, 2, RIDGE.shade);
  p.box(6, 16, 36, 3, RIDGE.light);
  p.box(8, 21, 30, 9, RIDGE.base);
  p.box(8, 21, 30, 1, RIDGE.light);
  for (let i = 0; i < 6; i++) p.box(10 + i * 5, 24, 3, 4, RIDGE.basalt);
  p.box(8, 32, 30, 8, RIDGE.dark);
  for (const y of [34, 37]) p.box(10, y, 26, 1, RIDGE.shade);
  p.box(38, 16, 4, 26, RIDGE.dark);
  flame(p, 12, 16, 7, 9);
  flame(p, 21, 16, 7, 12);
  flame(p, 30, 16, 7, 8);
  p.outline(RIDGE.ink);
  for (const i of [0, 2, 4]) p.box(11 + i * 5, 25, 1, 2, RIDGE.red);
  p.box(33, 22, 3, 2, RIDGE.lava);
  return p.done();
}

function cinderBat(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const wing = tone(RIDGE.base, RIDGE.shade, RIDGE.dark);
  p.tri(24, 18, 1, 8, 9, 32, wing);
  p.tri(24, 18, 47, 8, 39, 32, wing);
  p.tri(9, 32, 14, 24, 19, 34, wing);
  p.tri(39, 32, 34, 24, 29, 34, wing);
  p.ell(24, 25, 6, 9, tone(RIDGE.shade, RIDGE.dark, RIDGE.basalt));
  p.tri(19, 18, 20, 9, 23, 17, wing);
  p.tri(29, 18, 28, 9, 25, 17, wing);
  p.outline(RIDGE.ink);
  p.set(22, 22, RIDGE.lava);
  p.set(26, 22, RIDGE.lava);
  p.set(23, 27, RIDGE.steam);
  p.set(25, 27, RIDGE.steam);
  for (const [x, y] of [
    [2, 10],
    [45, 10],
    [10, 30],
    [38, 30],
  ] as const)
    p.box(x, y, 2, 2, RIDGE.lavaHot);
  return p.done();
}

function webFirewall(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 16, 3, DARK);
  roundBox(p, 9, 6, 30, 38, 2, RIDGE.shade);
  p.box(9, 6, 30, 2, RIDGE.light);
  p.box(37, 6, 2, 38, RIDGE.dark);
  p.box(13, 11, 22, 4, RIDGE.light);
  p.tri(13, 14, 35, 14, 24, 35, METAL);
  p.tri(17, 17, 31, 17, 24, 30, flat(RIDGE.basalt));
  p.box(12, 37, 24, 4, RIDGE.dark);
  p.outline(RIDGE.ink);
  for (let x = 19; x <= 29; x += 2) p.line(x, 18, x, 24 - Math.abs(x - 24) * 0.3, RIDGE.shade);
  p.box(22, 21, 4, 2, RIDGE.red);
  for (const x of [14, 18, 22, 26, 30]) p.set(x, 39, RIDGE.red);
  p.set(34, 39, RIDGE.lava);
  return p.done();
}

function slagBeetle(): Sprite {
  const p = new Pen(SIZE, SIZE);
  for (const y of [20, 28, 36]) {
    p.line(12, y, 3, y + 6, RIDGE.dark);
    p.line(36, y, 45, y + 6, RIDGE.dark);
  }
  p.ell(10, 27, 7, 15, ROCK);
  p.ell(38, 27, 7, 15, ROCK);
  p.ell(24, 29, 14, 16, tone(RIDGE.base, RIDGE.shade, RIDGE.dark));
  p.ell(24, 10, 7, 6, tone(RIDGE.shade, RIDGE.dark, RIDGE.basalt));
  p.tri(17, 13, 21, 13, 16, 19, ROCK);
  p.tri(31, 13, 27, 13, 32, 19, ROCK);
  p.line(20, 5, 16, 1, RIDGE.dark);
  p.line(28, 5, 32, 1, RIDGE.dark);
  p.outline(RIDGE.ink);
  for (const y of [18, 40, 43]) p.line(16, y, 32, y, RIDGE.dark);
  for (const r of [0, 1, 2]) {
    for (const c of [0, 1, 2]) {
      if (r === 1 && c === 1) continue;
      const x0 = 17 + c * 5;
      const y0 = 23 + r * 4;
      for (let y = y0; y < y0 + 3; y++) {
        for (let x = x0; x < x0 + 4; x++) {
          const cornerX = (c === 0 && x === x0) || (c === 2 && x === x0 + 3);
          const cornerY = (r === 0 && y === y0) || (r === 2 && y === y0 + 2);
          if (cornerX && cornerY) continue;
          const shaded = y === y0 + 2 || c === 2 || (r === 2 && x === x0 + 3);
          p.set(x, y, shaded ? RIDGE.redDeep : RIDGE.red);
        }
      }
      if (r === 0 || c === 0) p.set(x0 + (c === 0 ? 1 : 0), y0 + (r === 0 ? 1 : 0), C.damage.light);
    }
  }
  p.line(9, 14, 11, 24, RIDGE.lavaHot);
  p.line(39, 14, 37, 24, RIDGE.lavaHot);
  p.line(8, 30, 10, 38, RIDGE.lava);
  p.line(40, 30, 38, 38, RIDGE.lava);
  p.set(21, 9, RIDGE.lava);
  p.set(27, 9, RIDGE.lava);
  return p.done();
}

function sandbox(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 17, 3, DARK);
  roundBox(p, 6, 9, 36, 35, 2, RIDGE.shade);
  p.box(6, 9, 36, 3, RIDGE.light);
  p.box(40, 9, 2, 35, RIDGE.dark);
  p.box(10, 14, 28, 19, RIDGE.ink);
  p.box(11, 15, 26, 17, RIDGE.basalt);
  for (let i = 0; i < 6; i++) p.box(8 + i * 5, 36, 3, 5, i % 2 ? RIDGE.dark : RIDGE.lava);
  for (const [x, y] of [
    [8, 11],
    [38, 11],
  ] as const) {
    p.box(x, y, 2, 2, RIDGE.base);
  }
  p.outline(RIDGE.ink);
  p.ell(24, 24, 5, 4, FIRE);
  p.line(20, 27, 17, 30, RIDGE.red);
  p.line(28, 27, 31, 30, RIDGE.red);
  p.line(19, 22, 15, 20, RIDGE.red);
  p.line(29, 22, 33, 20, RIDGE.red);
  p.set(13, 17, RIDGE.light);
  p.set(14, 16, RIDGE.light);
  return p.done();
}

function basaltCrab(): Sprite {
  const p = new Pen(SIZE, SIZE);
  for (const x of [14, 20, 28, 34]) p.line(x, 34, x + (x < 24 ? -6 : 6), 43, RIDGE.dark);
  p.line(16, 28, 9, 22, RIDGE.dark);
  p.line(32, 28, 39, 22, RIDGE.dark);
  p.ell(8, 19, 6, 5, ROCK);
  p.ell(40, 19, 6, 5, ROCK);
  p.line(5, 17, 8, 16, RIDGE.light);
  p.line(37, 17, 40, 16, RIDGE.base);
  p.ell(24, 31, 14, 9, ROCK);
  p.line(20, 23, 19, 15, RIDGE.dark);
  p.line(28, 23, 29, 15, RIDGE.dark);
  p.outline(RIDGE.ink);
  p.box(18, 14, 2, 2, RIDGE.lava);
  p.box(28, 14, 2, 2, RIDGE.lava);
  p.line(16, 31, 23, 28, RIDGE.lavaHot);
  p.line(26, 34, 31, 30, RIDGE.lavaHot);
  p.line(5, 17, 9, 21, RIDGE.ink);
  p.line(43, 17, 39, 21, RIDGE.ink);
  return p.done();
}

function logAnalyzer(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.ell(24, 45, 15, 3, DARK);
  roundBox(p, 10, 3, 28, 41, 2, RIDGE.shade);
  p.box(10, 3, 28, 2, RIDGE.light);
  p.box(36, 3, 2, 41, RIDGE.dark);
  p.box(13, 7, 22, 16, RIDGE.ink);
  for (const y of [27, 32, 37]) {
    p.box(12, y, 24, 3, RIDGE.base);
    p.box(12, y, 24, 1, RIDGE.light);
  }
  p.outline(RIDGE.ink);
  for (const [y, w, color] of [
    [9, 14, RIDGE.red],
    [12, 10, RIDGE.lava],
    [15, 17, RIDGE.red],
    [18, 8, RIDGE.lava],
    [21, 12, RIDGE.red],
  ] as const) {
    p.box(15, y, w, 1, color);
  }
  for (const y of [28, 33, 38]) p.set(33, y, RIDGE.red);
  return p.done();
}

function ventWorm(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const hide = tone(RIDGE.base, RIDGE.shade, RIDGE.dark);
  p.ell(24, 41, 15, 5, ROCK);
  p.ell(24, 40, 9, 3, flat(RIDGE.ink));
  for (const [x, y, r] of [
    [24, 35, 5],
    [22, 28, 5],
    [21, 21, 5.5],
    [24, 13, 7],
  ] as const) {
    p.ell(x, y, r, r, hide);
  }
  p.ell(25, 11, 3.5, 3, flat(RIDGE.ink));
  p.outline(RIDGE.ink);
  for (const x of [23, 25, 27]) p.set(x, 9, RIDGE.steam);
  p.set(20, 12, RIDGE.lava);
  p.set(30, 12, RIDGE.lava);
  p.line(17, 33, 31, 33, RIDGE.lavaHot);
  for (const [x, y] of [
    [34, 30],
    [35, 24],
    [33, 18],
    [13, 26],
  ] as const)
    p.ell(x, y, 2, 1.5, flat(RIDGE.steam));
  return p.done();
}

/** The mini boss of level 2: the gate of the Firewall, two towers with fire on top. */
function flame(p: Pen, x: number, base: number, w: number, h: number): void {
  const mid = x + w / 2;
  p.tri(x, base, x + w, base, mid - 1, base - h, flat(RIDGE.red));
  p.tri(x + 1, base, x + w - 1, base, mid + 1, base - h * 0.72, flat(RIDGE.lavaHot));
  p.tri(mid - 1, base, mid + 2, base, mid, base - h * 0.42, flat(RIDGE.lava));
}

function firewallGate(): Sprite {
  const p = new Pen(BOSS, BOSS);
  const towers = [
    [15, 1],
    [81, -1],
  ] as const;
  p.ell(48, 92, 47, 3, DARK);
  [9, 13, 8, 14, 10, 12, 8].forEach((h, i) => {
    flame(p, 28 + i * 6, 31, 6, h);
  });
  roundBox(p, 27, 30, 42, 61, 2, RIDGE.dark);
  p.box(27, 30, 42, 2, RIDGE.shade);
  for (let x = 28; x < 68; x += 8) roundBox(p, x, 26, 5, 6, 2, RIDGE.shade);
  for (const [cx] of towers) {
    [10, 14, 11, 15, 9].forEach((h, i) => {
      flame(p, cx - 15 + i * 6, 13, 6, h);
    });
    for (let y = 10; y <= 90; y++) {
      const hw = y < 17 ? 15 : 12 + (y - 17) * 0.05;
      for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) {
        const t = (x - cx) / hw;
        p.set(x, y, t < -0.82 ? RIDGE.light : t < -0.4 ? RIDGE.base : t < 0.45 ? RIDGE.shade : RIDGE.dark);
      }
    }
    for (const dx of [-15, -4, 7]) roundBox(p, cx + dx, 5, 8, 7, 2, RIDGE.shade);
    for (const dx of [-15, -4, 7]) p.box(cx + dx, 6, 2, 5, RIDGE.base);
  }
  p.outline(RIDGE.ink);
  for (const [cx] of towers) {
    p.line(cx - 14, 17, cx + 14, 17, RIDGE.dark);
    for (let y = 22, row = 0; y < 90; y += 6, row++) {
      for (let x = cx - 10 + (row % 2) * 4; x < cx + 9; x += 9) p.line(x, y, x + 4, y, RIDGE.dark);
    }
  }
  for (const [cx, dir] of towers) {
    p.ell(cx, 38, 10, 6, flat(RIDGE.ink));
    p.ell(cx + dir, 39, 8, 4, tone(RIDGE.red, RIDGE.red, RIDGE.redDeep));
    p.ell(cx + dir * 3, 39, 2.5, 2.5, flat(RIDGE.lava));
    p.box(cx + dir * 3, 38, 2, 2, RIDGE.white);
    for (const d of [0, 1, 2, 3]) p.line(cx - 11 * dir, 29 + d, cx + 11 * dir, 36 + d, RIDGE.ink);
    p.line(cx - 11 * dir, 28, cx + 11 * dir, 35, RIDGE.base);
    roundBox(p, cx - 7, 57, 15, 3, 1, RIDGE.white);
    roundBox(p, cx - 5, 60, 11, 11, 1, RIDGE.red);
    p.tri(cx - 5, 71, cx, 71, cx - 5, 77, flat(RIDGE.red));
    p.tri(cx, 71, cx + 5, 71, cx + 5, 77, flat(RIDGE.red));
    p.box(cx + 4, 60, 2, 11, RIDGE.redDeep);
    for (const r of [0, 1, 2]) {
      for (const c of [0, 1, 2]) {
        if (r !== 1 || c !== 1) p.box(cx - 4 + c * 3, 62 + r * 3, 2, 2, RIDGE.white);
      }
    }
  }
  fortiMark(p, 34, 35, 8, 6, 2, 4);
  p.ell(48, 75, 16, 12, flat(RIDGE.ink));
  roundBox(p, 32, 75, 33, 16, 3, RIDGE.ink);
  p.ell(48, 88, 11, 5, tone(RIDGE.lava, RIDGE.lavaHot, RIDGE.red));
  for (let x = 34; x < 62; x += 5) {
    const mid = (x + 2.5 - 48) / 16;
    const top = 75 - 12 * Math.sqrt(1 - mid * mid) + 1;
    const fang = x === 34 || x === 59 ? 11 : 7;
    p.tri(x, top, x + 5, top, x + 2.5, top + fang, tone(RIDGE.white, RIDGE.white, RIDGE.steam));
  }
  for (let x = 33; x < 63; x += 5) {
    const fang = x === 38 || x === 53 ? 9 : 5;
    p.tri(x, 91, x + 5, 91, x + 2.5, 91 - fang, tone(RIDGE.white, RIDGE.white, RIDGE.steam));
  }
  for (const [x, rx] of [
    [9, 9],
    [30, 5],
    [66, 6],
    [87, 8],
  ] as const) {
    p.ell(x, 93, rx, 2, flat(RIDGE.lavaHot));
    p.box(x - 2, 92, 4, 1, RIDGE.lava);
  }
  return p.done();
}

function sentinelAgent(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.box(22, 33, 4, 12, MARSH.wood);
  p.box(8, 31, 32, 3, MARSH.woodLit);
  p.box(8, 33, 32, 1, MARSH.wood);
  roundBox(p, 11, 5, 26, 21, 3, MARSH.base);
  p.box(12, 6, 24, 2, MARSH.light);
  roundBox(p, 8, 26, 32, 4, 1, MARSH.light);
  p.box(8, 29, 32, 1, MARSH.shade);
  p.outline(MARSH.ink);
  roundBox(p, 13, 8, 22, 15, 2, MARSH.ink);
  purpleEye(p, 24, 15, 6, 4);
  for (const x of [15, 31]) p.box(x, 20, 3, 1, MARSH.mint);
  for (let x = 11; x < 37; x += 3) p.set(x, 27, MARSH.shade);
  ripples(p, 46, [
    [6, 9],
    [29, 11],
  ]);
  return p.done();
}

function sentinelFrog(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const skin = tone(MARSH.leaf, MARSH.reed, MARSH.reedDark);
  p.ell(24, 42, 20, 3, flat(MARSH.reedDark));
  p.ell(9, 37, 7, 4, skin);
  p.ell(39, 37, 7, 4, skin);
  p.ell(24, 31, 14, 10, skin);
  p.ell(24, 22, 11, 8, skin);
  p.ell(16, 14, 5, 5, skin);
  p.ell(32, 14, 5, 5, skin);
  p.outline(MARSH.ink);
  purpleEye(p, 16, 14, 2.5, 2.5);
  purpleEye(p, 32, 14, 2.5, 2.5);
  p.ring(24, 21, 8, 5, MARSH.reedDark, 0, 0.3, Math.PI - 0.3);
  p.ell(24, 33, 7, 5, tone(MARSH.white, MARSH.bone, MARSH.leaf));
  for (const [x, y] of [
    [12, 27],
    [36, 28],
    [14, 33],
    [34, 34],
  ] as const) {
    p.box(x, y, 2, 2, MARSH.purple);
  }
  p.line(6, 39, 14, 39, MARSH.leaf);
  return p.done();
}

function ranger(): Sprite {
  const p = new Pen(SIZE, SIZE);
  roundBox(p, 6, 43, 36, 3, 1, MARSH.woodLit);
  p.box(6, 45, 36, 1, MARSH.wood);
  for (const d of [0, 1]) {
    p.line(23 + d, 27, 12 + d, 43, MARSH.shade);
    p.line(24 + d, 27, 35 + d, 43, MARSH.shade);
    p.line(23 + d, 27, 23 + d, 43, MARSH.base);
  }
  p.box(22, 4, 2, 7, MARSH.shade);
  roundBox(p, 13, 10, 22, 17, 5, MARSH.base);
  p.box(17, 11, 14, 2, MARSH.light);
  p.box(31, 14, 3, 9, MARSH.shade);
  p.outline(MARSH.ink);
  purpleEye(p, 23, 18, 5, 4);
  p.box(22, 4, 2, 2, MARSH.mintLit);
  for (const r of [12, 16]) {
    p.ring(23, 18, r + 4, r, MARSH.mint, 0, -0.5, 0.5);
    p.ring(23, 18, r + 4, r, MARSH.mint, 0, Math.PI - 0.5, Math.PI + 0.5);
  }
  return p.done();
}

function rangerHeron(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const feather = tone(MARSH.white, MARSH.bone, MARSH.light);
  p.line(21, 33, 20, 45, MARSH.beak);
  p.line(26, 33, 28, 45, MARSH.beak);
  p.tri(6, 24, 15, 26, 13, 33, tone(MARSH.light, MARSH.base, MARSH.shade));
  p.ell(22, 28, 10, 7, feather);
  for (const d of [0, 1, 2]) {
    p.line(28 + d, 24, 32 + d, 17, MARSH.bone);
    p.line(32 + d, 17, 29 + d, 10, MARSH.bone);
  }
  p.ell(31, 8, 4, 3.5, feather);
  p.tri(34, 6, 34, 10, 45, 9, flat(MARSH.beak));
  p.outline(MARSH.ink);
  p.ell(19, 29, 7, 4, tone(MARSH.light, MARSH.base, MARSH.shade));
  p.line(29, 5, 22, 3, MARSH.purple);
  p.line(29, 6, 23, 6, MARSH.purpleDeep);
  p.box(31, 7, 2, 2, MARSH.purple);
  p.set(31, 7, MARSH.white);
  reeds(p, [5, 9, 40, 43], 46);
  ripples(p, 46, [
    [14, 8],
    [30, 6],
  ]);
  return p.done();
}

function storyline(): Sprite {
  const p = new Pen(SIZE, SIZE);
  p.box(22, 31, 4, 10, MARSH.shade);
  roundBox(p, 13, 40, 22, 4, 2, MARSH.light);
  roundBox(p, 5, 5, 38, 27, 4, MARSH.base);
  p.box(9, 6, 30, 2, MARSH.light);
  p.box(39, 10, 3, 18, MARSH.shade);
  p.outline(MARSH.ink);
  roundBox(p, 8, 8, 31, 21, 3, MARSH.ink);
  const nodes = [
    [12, 12],
    [21, 18],
    [31, 11],
    [15, 24],
    [32, 23],
  ] as const;
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
  ] as const) {
    const from = nodes[a];
    const to = nodes[b];
    p.line(from[0] + 1, from[1] + 1, to[0] + 1, to[1] + 1, MARSH.mint);
  }
  for (const [x, y] of nodes) p.box(x, y, 3, 3, MARSH.purple);
  p.box(21, 18, 3, 3, MARSH.purpleLit);
  reeds(p, [4, 43], 46);
  return p.done();
}

function storylineEel(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const skin = tone(MARSH.eel, MARSH.eelDark, MARSH.eelDeep);
  const at = (i: number): readonly [number, number, number] => [4 + i * 1.6, 25 + 9 * Math.sin(i * 0.42), 2 + i * 0.13];
  for (let i = 0; i < 24; i++) {
    const [x, y, r] = at(i);
    p.ell(x, y, r, r, skin);
  }
  p.ell(42, 17, 5, 4, skin);
  p.tri(0, 22, 0, 30, 5, 25, skin);
  p.outline(MARSH.ink);
  for (let i = 2; i < 23; i += 4) {
    const [x, y] = at(i);
    p.box(x, y, 2, 2, MARSH.purpleLit);
    if (i > 2) {
      const [px, py] = at(i - 4);
      p.line(px + 2, py + 1, x - 1, y, MARSH.purple);
    }
  }
  p.box(43, 15, 2, 2, MARSH.purple);
  p.set(43, 15, MARSH.white);
  p.line(43, 19, 46, 19, MARSH.ink);
  ripples(p, 42, [
    [4, 10],
    [22, 8],
    [36, 9],
  ]);
  return p.done();
}

function purpleAi(): Sprite {
  const p = new Pen(SIZE, SIZE);
  roundBox(p, 7, 36, 34, 5, 2, MARSH.light);
  roundBox(p, 10, 27, 28, 11, 4, MARSH.base);
  p.box(34, 29, 3, 7, MARSH.shade);
  p.ell(24, 18, 13, 13, VIOLET);
  p.outline(MARSH.ink);
  p.ring(24, 18, 9, 9, MARSH.purpleLit, 0, Math.PI, Math.PI * 1.5);
  for (const x of [18, 27]) {
    p.box(x, 15, 3, 5, MARSH.white);
    p.box(x + 1, 17, 2, 3, MARSH.ink);
  }
  p.ring(24, 21, 5, 3, MARSH.white, 0, 0.3, Math.PI - 0.3);
  for (const x of [14, 22, 30]) p.box(x, 31, 4, 2, MARSH.mint);
  for (const [x, y] of [
    [11, 13],
    [36, 11],
    [37, 27],
  ] as const) {
    p.box(x - 1, y, 3, 1, MARSH.mintLit);
    p.box(x, y - 1, 1, 3, MARSH.mintLit);
  }
  ripples(p, 43, [
    [2, 8],
    [36, 10],
  ]);
  return p.done();
}

function purpleGator(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const hide = tone(MARSH.moss, MARSH.reedDark, MARSH.mossDark);
  p.tri(1, 27, 12, 27, 11, 35, hide);
  p.ell(20, 31, 13, 6, hide);
  roundBox(p, 28, 26, 19, 8, 3, MARSH.reedDark);
  p.box(30, 26, 15, 2, MARSH.moss);
  p.ell(31, 24, 3.5, 3.5, hide);
  for (const x of [12, 25]) roundBox(p, x, 34, 5, 6, 2, MARSH.mossDark);
  for (let x = 4; x < 28; x += 5) p.tri(x, 26, x + 5, 26, x + 2.5, 21, VIOLET);
  p.outline(MARSH.ink);
  p.box(30, 23, 3, 2, MARSH.purple);
  p.set(31, 23, MARSH.white);
  p.line(32, 31, 46, 31, MARSH.ink);
  for (let x = 34; x < 46; x += 3) p.tri(x, 32, x + 2, 32, x + 1, 35, flat(MARSH.white));
  p.set(45, 27, MARSH.ink);
  ripples(p, 40, [
    [0, 12],
    [18, 6],
    [30, 14],
  ]);
  return p.done();
}

function sentinelLabs(): Sprite {
  const p = new Pen(BOSS, BOSS);
  const cloud = tone(S1.white, S1.cloud, S1.purple);
  for (const [cx, cy, rx, ry] of [
    [20, 30, 15, 12],
    [38, 18, 17, 15],
    [60, 16, 18, 15],
    [79, 28, 15, 12],
    [10, 42, 10, 8],
    [87, 42, 9, 8],
    [48, 40, 39, 15],
  ] as const) {
    p.ell(cx, cy, rx, ry, cloud);
  }
  p.ell(48, 51, 41, 6, tone(S1.purple, S1.deep, S1.night));
  p.outline(S1.night);
  for (const [x, y, w] of [
    [24, 7, 7],
    [46, 3, 9],
    [68, 4, 6],
  ] as const) {
    p.box(x, y, w, 1, S1.white);
  }
  p.ell(48, 37, 25, 18, STEEL);
  p.ell(48, 37, 21, 14, flat(S1.night));
  p.ell(48, 38, 19, 12, tone(S1.white, S1.white, S1.cloud));
  p.ell(48, 42, 12, 9, tone(S1.cloud, S1.purple, S1.deep));
  p.ring(48, 42, 9, 7, S1.cloud, 0, Math.PI, Math.PI * 1.5);
  p.ell(48, 44, 2.5, 6, flat(S1.night));
  p.box(42, 36, 4, 3, S1.white);
  for (let d = 0; d < 7; d++) {
    p.line(22, 15 + d, 47, 27 + d, d < 2 ? S1.purple : S1.deep);
    p.line(74, 15 + d, 49, 27 + d, d < 2 ? S1.purple : S1.deep);
  }
  p.line(22, 22, 47, 34, S1.night);
  p.line(74, 22, 49, 34, S1.night);
  for (const r of [29, 35]) {
    p.ring(48, 37, r, r * 0.68, S1.acid, 0, -0.42, 0.42);
    p.ring(48, 37, r, r * 0.68, S1.acid, 0, Math.PI - 0.42, Math.PI + 0.42);
  }
  for (let y = 62; y < 90; y += 6) {
    const spread = (y - 54) * 0.75;
    for (let x = Math.ceil(48 - spread) + 2; x < 47 + spread; x += 3) p.set(x, y, S1.acidDeep);
  }
  for (const d of [0, 1]) {
    p.line(38 + d, 58, 15 + d, 90, S1.acid);
    p.line(57 + d, 58, 80 + d, 90, S1.acid);
  }
  for (const [x0, flip] of [
    [15, -1],
    [81, 1],
  ] as const) {
    for (const d of [0, 1]) {
      p.line(x0 + d, 55, x0 + d - 4 * flip, 63, S1.acid);
      p.line(x0 + d - 4 * flip, 63, x0 + d + 2 * flip, 65, S1.acid);
      p.line(x0 + d + 2 * flip, 65, x0 + d - 3 * flip, 77, S1.acid);
    }
  }
  for (const [x, y] of [
    [27, 62],
    [32, 72],
    [64, 64],
    [68, 74],
    [7, 66],
    [90, 62],
    [24, 82],
    [73, 84],
  ] as const) {
    p.line(x, y, x - 1, y + 3, S1.cloud);
  }
  p.ring(48, 90, 26, 3, S1.acid);
  p.ring(48, 90, 16, 2, S1.acidDeep);
  reeds(p, [3, 7, 89, 93], 93);
  return p.done();
}

// Subnet Sprawl: the megacorp city, where each security team fields its own mechs in its own colors.
const MECH = 72;
const CITY = {
  field: C.field['plum-dark'],
  ink: C.ink,
  frame: P.dusk,
  joint: P.graphite,
  glass: P.aqua,
  white: C['text-strong'],
};

interface Livery {
  armor: Tone;
  trims: readonly [string, string, string, string];
  visor: string;
}

type Head = 'crest' | 'twin' | 'mono' | 'dome' | 'horn';
type Hand = 'rifle' | 'shield' | 'cannon' | 'blade' | 'fist';
type Pack = 'thrusters' | 'radar' | 'cannons' | 'fins';

interface MechSpec {
  livery: Livery;
  head: Head;
  right: Hand;
  left: Hand;
  pack: Pack;
  heavy: boolean;
  decal?: readonly string[];
}

const LIVERY = {
  unit42: {
    armor: tone(C['text-muted'], C.line, C['surface-raised']),
    trims: [C.warning.base, C.warning.base, C.warning.base, C.warning.base],
    visor: C.warning.light,
  },
  xforce: {
    armor: tone(P.denim, P.cobalt, P.sapphire),
    trims: [P.mist, P.mist, P.mist, P.mist],
    visor: P.cyan,
  },
  google: {
    armor: tone(P.mist, P.silver, P.grey),
    trims: [C.shield.base, C.damage.base, C.currency.base, C.health.base],
    visor: C.shield.base,
  },
  mandiant: {
    armor: tone(C.damage.light, C.damage.base, C.damage.deep),
    trims: [P.mist, P.mist, P.mist, P.mist],
    visor: P.mist,
  },
} as const satisfies Record<string, Livery>;

function mech(spec: MechSpec): Sprite {
  const p = new Pen(MECH, MECH);
  const { armor, trims, visor } = spec.livery;
  const w = spec.heavy ? 2 : 0;
  const shoulderX = (side: number) => 36 + side * (16 + w);
  p.ell(36, 69, 25, 2.5, flat(CITY.frame));
  if (spec.pack === 'thrusters') {
    for (const x of [22, 42]) roundBox(p, x, 10, 8, 16, 3, CITY.frame);
  } else if (spec.pack === 'radar') {
    p.box(35, 4, 2, 8, CITY.joint);
    p.ell(36, 4, 14, 4, armor);
  } else if (spec.pack === 'cannons') {
    for (const x of [21, 47]) {
      p.box(x, 1, 4, 24, CITY.frame);
      p.box(x, 1, 4, 2, CITY.joint);
    }
  } else {
    for (const side of [-1, 1]) p.tri(36 + side * 6, 22, 36 + side * 30, 3, 36 + side * 12, 26, armor);
  }
  for (const side of [-1, 1]) {
    const x = 36 + side * 7;
    roundBox(p, x - 3, 38, 7, 12, 2, CITY.joint);
    roundBox(p, x - 5 - w / 2, 49, 10 + w, 15, 3, armor[1]);
    p.box(x - 4 - w / 2, 50, 2, 13, armor[0]);
    p.box(x + 3 + w / 2, 50, 1, 13, armor[2]);
    p.ell(x, 50, 4, 3, armor);
    roundBox(p, x - 6 - w / 2, 63, 12 + w, 6, 2, armor[1]);
    p.box(x - 6 - w / 2, 67, 12 + w, 2, armor[2]);
  }
  roundBox(p, 27, 34, 18, 6, 2, armor[1]);
  for (const x of [27, 37]) roundBox(p, x, 37, 8, 8, 2, armor[1]);
  p.box(34, 36, 4, 7, CITY.joint);
  p.box(30, 32, 12, 4, CITY.joint);
  roundBox(p, 25 - w, 17, 22 + w * 2, 17, 5, armor[1]);
  p.box(26 - w, 19, 3, 12, armor[0]);
  p.box(44 + w, 19, 2, 12, armor[2]);
  p.ell(31, 23, 5, 4, armor);
  p.ell(41, 23, 5, 4, armor);
  p.box(34, 14, 4, 5, CITY.joint);
  p.ell(36, 11, 5, 5, armor);
  for (const side of [-1, 1]) {
    const x = shoulderX(side);
    p.box(x - 3, 24, 6, 8, CITY.joint);
    roundBox(p, x - 4, 31, 8, 11, 2, armor[1]);
    p.box(x - 4, 32, 2, 9, armor[0]);
    roundBox(p, x - 3, 41, 6, 5, 2, CITY.joint);
    p.ell(x, 20, 8 + w, 7, armor);
  }
  for (const [side, hand] of [
    [-1, spec.right],
    [1, spec.left],
  ] as const) {
    const x = shoulderX(side);
    if (hand === 'rifle') {
      roundBox(p, x - 4 + side * 4 - 6, 40, 16, 5, 1, CITY.frame);
      p.box(side < 0 ? x - 18 : x + 10, 41, 8, 2, CITY.joint);
      p.box(x - 2, 44, 4, 4, CITY.frame);
    } else if (hand === 'shield') {
      roundBox(p, x - 7, 26, 14, 26, 5, armor[1]);
      p.box(x - 6, 28, 3, 21, armor[0]);
      p.box(x + 4, 28, 2, 21, armor[2]);
    } else if (hand === 'cannon') {
      roundBox(p, x - 5, 36, 10, 14, 2, CITY.frame);
      p.box(x - 3, 49, 6, 6, CITY.joint);
    } else if (hand === 'blade') {
      p.tri(x - 3, 45, x + 3, 45, x, 67, tone(CITY.white, P.silver, P.grey));
      p.box(x - 4, 44, 8, 2, CITY.joint);
    }
  }
  p.outline(CITY.ink);
  for (const side of [-1, 1]) {
    const x = shoulderX(side);
    const trim = side < 0 ? trims[0] : trims[1];
    p.box(x - 6 - w, 24, 12 + w * 2, 2, trim);
    p.box(36 + side * 7 - 3, 55, 6, 2, side < 0 ? trims[2] : trims[3]);
    p.line(36 + side * 7 - 4, 63, 36 + side * 7 + 4, 63, armor[0]);
  }
  for (const [side, hand] of [
    [-1, spec.right],
    [1, spec.left],
  ] as const) {
    const x = shoulderX(side);
    if (hand === 'shield') {
      p.ring(x, 39, 4, 6, side < 0 ? trims[0] : trims[1]);
      p.box(x - 1, 37, 2, 4, visor);
    } else if (hand === 'cannon') {
      p.box(x - 2, 52, 4, 2, visor);
    } else if (hand === 'rifle') {
      p.box(side < 0 ? x - 10 : x + 2, 41, 6, 1, trims[side < 0 ? 0 : 1]);
    }
  }
  if (spec.pack === 'thrusters') {
    for (const x of [24, 44]) p.box(x, 8, 4, 2, visor);
  } else if (spec.pack === 'radar') {
    p.ring(36, 4, 9, 2, trims[0]);
  } else if (spec.pack === 'cannons') {
    for (const x of [22, 48]) p.box(x, 0, 2, 2, visor);
  }
  roundBox(p, 32, 20, 8, 7, 2, CITY.frame);
  roundBox(p, 33, 21, 6, 5, 2, visor);
  p.box(34, 22, 2, 1, CITY.white);
  for (const x of [28, 41]) p.box(x, 29, 3, 1, armor[2]);
  if (spec.head === 'crest') {
    p.tri(35, 7, 37, 7, 36, 0, flat(trims[0]));
    p.box(32, 10, 8, 2, visor);
  } else if (spec.head === 'twin') {
    p.line(34, 7, 30, 1, trims[0]);
    p.line(38, 7, 42, 1, trims[1]);
    p.box(32, 11, 3, 2, visor);
    p.box(37, 11, 3, 2, visor);
  } else if (spec.head === 'mono') {
    p.box(31, 10, 10, 3, CITY.frame);
    p.box(36, 10, 2, 3, visor);
    p.set(37, 10, CITY.white);
  } else if (spec.head === 'dome') {
    p.ring(36, 11, 5, 5, armor[0], 0, Math.PI, Math.PI * 1.6);
    p.box(32, 11, 8, 1, visor);
    p.box(35, 11, 2, 4, visor);
  } else {
    for (const side of [-1, 1]) p.tri(36 + side * 3, 8, 36 + side * 6, 8, 36 + side * 8, 1, flat(trims[0]));
    p.box(32, 10, 8, 2, visor);
  }
  spec.decal?.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') p.set(shoulderX(1) - 3 + x, 17 + y, trims[1]);
  });
  return p.done();
}

function overwatch(): Sprite {
  const p = new Pen(BOSS, BOSS);
  const armor = tone(P.graphite, P.dusk, P.night);
  const red = C.damage.base;
  const feathers: (readonly [number, number, number, number])[] = [];
  p.ell(48, 93, 36, 3, flat(P.deep));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = 0.55 + i * 0.3;
      const len = 46 - i * 5;
      const ax = 48 + side * 14;
      const ay = 30 + i * 3;
      const tx = ax + side * Math.sin(t) * len;
      const ty = ay - Math.cos(t) * len;
      p.tri(ax, ay - 5, ax, ay + 9, tx, ty, armor);
      p.tri(ax, ay + 9, tx, ty, tx - side * 3, ty + 6, armor);
      feathers.push([ax, ay - 5, tx, ty]);
    }
  }
  for (const side of [-1, 1]) {
    const x = 48 + side * 10;
    roundBox(p, x - 4, 54, 9, 15, 3, CITY.joint);
    roundBox(p, x - 6, 66, 12, 17, 4, armor[1]);
    p.box(x - 5, 67, 2, 15, armor[0]);
    p.ell(x, 67, 5, 4, armor);
    for (const d of [-5, 0, 5]) p.tri(x + d - 2, 82, x + d + 2, 82, x + d * 1.3, 92, flat(P.graphite));
  }
  roundBox(p, 35, 49, 26, 8, 3, armor[1]);
  roundBox(p, 31, 24, 34, 27, 8, armor[1]);
  p.box(33, 28, 3, 18, armor[0]);
  p.ell(40, 34, 7, 6, armor);
  p.ell(56, 34, 7, 6, armor);
  for (const side of [-1, 1]) {
    const x = 48 + side * 23;
    p.box(x - 4, 34, 8, 10, CITY.joint);
    roundBox(p, x - 6, 43, 12, 15, 4, armor[1]);
    p.box(x - 5, 44, 2, 13, armor[0]);
    for (const d of [-4, 0, 4]) p.tri(x + d - 2, 57, x + d + 2, 57, x + d * 1.4, 66, flat(P.graphite));
    p.ell(x, 30, 11, 9, armor);
  }
  p.box(45, 18, 6, 8, CITY.joint);
  for (const side of [-1, 1]) p.tri(48 + side * 3, 10, 48 + side * 14, 2, 48 + side * 6, 16, armor);
  p.ell(48, 14, 9, 8, armor);
  p.outline(CITY.ink);
  for (const [ax, ay, tx, ty] of feathers) {
    p.line(ax + (tx - ax) * 0.35, ay + (ty - ay) * 0.35, tx, ty, red);
    p.line(ax + (tx - ax) * 0.35, ay + (ty - ay) * 0.35 + 1, tx, ty + 1, armor[0]);
  }
  for (const side of [-1, 1]) {
    const x = 48 + side * 23;
    p.box(x - 9, 34, 18, 2, red);
    p.box(x - 4, 50, 8, 2, red);
    p.box(48 + side * 10 - 4, 74, 8, 2, red);
  }
  p.tri(44, 16, 52, 16, 48, 25, tone(C.currency.light, C.currency.base, C.currency.deep));
  for (const d of [0, 1]) {
    p.line(40, 11 + d, 45, 13 + d, red);
    p.line(56, 11 + d, 51, 13 + d, red);
  }
  p.set(42, 12, CITY.white);
  p.set(54, 12, CITY.white);
  roundBox(p, 42, 30, 12, 10, 3, CITY.frame);
  roundBox(p, 44, 32, 8, 6, 2, red);
  p.box(45, 33, 3, 1, CITY.white);
  for (let y = 42; y < 49; y += 3) p.box(42, y, 12, 1, armor[2]);
  return p.done();
}

interface Entry {
  sprite: Sprite;
  scale?: number;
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
  subtitle: string;
  field: string;
  cast: readonly Entry[];
}

const WASTES_SUB = 'NULL ROUTE WASTES - JUNIPER - SKETCH';
const RIDGE_SUB = 'FIREWALL RIDGE - FORTINET - SKETCH';
const MARSH_SUB = 'PROXY MARSH - SENTINELONE - SKETCH';
const CITY_SUB = 'SUBNET SPRAWL - FIVE TEAMS - SKETCH';

const PAGES: readonly Page[] = [
  {
    title: 'LEVEL 1  BATTLE 1',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: edgeRouter(),
        name: 'MX ROUTER',
        kind: 'DEFENSE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['NULL-ROUTE THE SOURCE: SHIELD 4', 'LOG THE SESSION: DETECT 3', 'RAISE AN ALARM: DETECT 5'],
        note: 'A BACKBONE ROUTER ON A LEANING RELAY MAST. EXPOSED AND UNPATCHED.',
      },
      {
        sprite: accessSwitch(),
        name: 'EX SWITCH',
        kind: 'DEFENSE',
        hp: 22,
        weak: 'CREDENTIAL',
        resist: 'NONE',
        moves: ['LOCK THE PORT: SHIELD 4', 'SEND A TRAP: DETECT 3', 'SHUT THE VLAN: DETECT 5'],
        note: 'A SWITCH IN A BROKEN RACK, STILL ON ITS FACTORY PASSWORD.',
      },
      {
        sprite: cableRat(),
        name: 'JUNOS RAT',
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
    title: 'LEVEL 1  BATTLES 2 AND 3',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: accessPoint(),
        name: 'MIST AP',
        kind: 'BATTLE 2',
        hp: 26,
        weak: 'PHISH',
        resist: 'STEALTH',
        moves: ['SCAN THE AIR: DETECT 3', 'KICK A CLIENT: SHIELD 4', 'ROGUE ALERT: DETECT 5'],
        note: 'A CLOUD-RUN ACCESS POINT ON A DEAD LAMP POST. IT HEARS EVERY DEVICE, BUT TRUSTS A FRIENDLY LOGIN PAGE.',
      },
      {
        sprite: staticMoth(),
        name: 'MIST MOTH',
        kind: 'BATTLE 2 CREATURE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['FLUTTER: SHIELD 3', 'SWARM THE SIGNAL: DETECT 4', 'WHITE NOISE: DETECT 5'],
        note: 'DRAWN TO RADIO NOISE. A FLOOD OF TRAFFIC ONLY FEEDS IT.',
      },
      {
        sprite: uplinkDish(),
        name: 'PTX DISH',
        kind: 'BATTLE 3',
        hp: 28,
        weak: 'INJECTION',
        resist: 'EXPLOIT',
        moves: ['LOCK ON: SHIELD 5', 'BEAM THE LOGS: DETECT 4', 'WIDE SWEEP: DETECT 5'],
        note: 'A CRACKED DISH ON THE CRATER RIM. IT RELAYS ANY SIGNAL IT IS SENT.',
      },
      {
        sprite: pitCrawler(),
        name: 'QFX CRAWLER',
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
    title: 'LEVEL 1  BATTLE 4, BOSS',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: sessionRouter(),
        name: 'SESSION SMART',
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
  {
    title: 'LEVEL 2  BATTLES 1 AND 2',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: branchFirewall(),
        name: 'FORTIGATE',
        kind: 'BATTLE 1',
        hp: 32,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['DROP PACKET: SHIELD 5', 'INSPECT: DETECT 4', 'BLOCK THE IP: DETECT 6'],
        note: 'IT STOPS ATTACKS, NOT STOLEN LOGINS.',
      },
      {
        sprite: cinderBat(),
        name: 'FORTIBAT',
        kind: 'BATTLE 1 CREATURE',
        hp: 30,
        weak: 'STEALTH',
        resist: 'FLOOD',
        moves: ['SWOOP: DETECT 4', 'ASH CLOUD: SHIELD 5', 'EMBER BITE: DETECT 6'],
        note: 'IT ROOSTS IN WARM VENTS AND HUNTS BY NOISE.',
      },
      {
        sprite: webFirewall(),
        name: 'FORTIWEB',
        kind: 'BATTLE 2',
        hp: 34,
        weak: 'PHISH',
        resist: 'INJECTION',
        moves: ['FILTER: SHIELD 6', 'FLAG PAYLOAD: DETECT 5', 'BAN SESSION: DETECT 7'],
        note: 'IT BLOCKS BAD REQUESTS, NOT TRICKED USERS.',
      },
      {
        sprite: slagBeetle(),
        name: 'FORTIBEETLE',
        kind: 'BATTLE 2 CREATURE',
        hp: 32,
        weak: 'INJECTION',
        resist: 'EXPLOIT',
        moves: ['HARDEN SHELL: SHIELD 6', 'RAM: DETECT 5', 'MOLTEN SPIT: DETECT 7'],
        note: 'IT REARS UP TO SHOW THE FORTINET MARK ON ITS BELLY. LAVA RUNS IN ITS SHELL.',
      },
    ],
  },
  {
    title: 'LEVEL 2  BATTLES 3 AND 4',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: sandbox(),
        name: 'FORTISANDBOX',
        kind: 'BATTLE 3',
        hp: 36,
        weak: 'STEALTH',
        resist: 'EXPLOIT',
        moves: ['DETONATE: DETECT 5', 'QUARANTINE: SHIELD 7', 'SHARE HASH: DETECT 8'],
        note: 'IT RUNS SAMPLES TO SEE WHAT THEY DO. QUIET CODE SLIPS BY.',
      },
      {
        sprite: basaltCrab(),
        name: 'FORTICRAB',
        kind: 'BATTLE 3 CREATURE',
        hp: 34,
        weak: 'FLOOD',
        resist: 'PHISH',
        moves: ['CLAMP: SHIELD 7', 'PINCH: DETECT 5', 'ROCKSLIDE: DETECT 8'],
        note: 'IT WEARS A SHELL OF BASALT FROM THE LAVA FIELDS.',
      },
      {
        sprite: logAnalyzer(),
        name: 'FORTIANALYZER',
        kind: 'BATTLE 4',
        hp: 38,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 6', 'INDEX LOGS: SHIELD 7', 'INCIDENT: DETECT 8'],
        note: 'IT READS EVERY LOG. A FLOOD OF EVENTS BURIES IT.',
      },
      {
        sprite: ventWorm(),
        name: 'FORTIWORM',
        kind: 'BATTLE 4 CREATURE',
        hp: 36,
        weak: 'EXPLOIT',
        resist: 'CREDENTIAL',
        moves: ['STEAM BURST: DETECT 6', 'BURROW: SHIELD 7', 'SCALD: DETECT 8'],
        note: 'IT RISES FROM THE STEAM VENTS OF THE VOLCANO.',
      },
    ],
  },
  {
    title: 'LEVEL 2  MINI BOSS',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: firewallGate(),
        scale: 2,
        name: 'FORTIGUARD LABS',
        kind: 'FORTINET MINI BOSS',
        hp: 90,
        weak: 'PHISH',
        resist: 'FLOOD, EXPLOIT',
        moves: ['SEAL THE GATE: SHIELD 10', 'DEEP INSPECTION: DETECT 7', 'GEO-BLOCK: DETECT 9', 'FIRESTORM: DETECT 12'],
        note: 'THE GATE OF THE FIREWALL IS ALIVE. ITS TOWERS ARE EYES, ITS DOOR IS A MOUTH, AND IT WEARS THE FORTINET MARK. A FIREWALL STOPS ATTACKS, NOT PEOPLE.',
      },
    ],
  },
  {
    title: 'LEVEL 3  BATTLES 1 AND 2',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: sentinelAgent(),
        name: 'SENTINEL AGENT',
        kind: 'BATTLE 1',
        hp: 40,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['KILL PROCESS: DETECT 5', 'QUARANTINE: SHIELD 7', 'BEHAVIOR AI: DETECT 8'],
        note: 'IT WATCHES WHAT CODE DOES. A VALID LOGIN LOOKS NORMAL.',
      },
      {
        sprite: sentinelFrog(),
        name: 'SENTINEL FROG',
        kind: 'BATTLE 1 CREATURE',
        hp: 38,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['TONGUE LASH: DETECT 5', 'MUD COAT: SHIELD 7', 'CROAK ALARM: DETECT 8'],
        note: 'IT SITS STILL AND SEES EVERY RIPPLE.',
      },
      {
        sprite: ranger(),
        name: 'RANGER',
        kind: 'BATTLE 2',
        hp: 42,
        weak: 'STEALTH',
        resist: 'CREDENTIAL',
        moves: ['SWEEP: DETECT 6', 'ISOLATE: SHIELD 8', 'FINGERPRINT: DETECT 9'],
        note: 'IT MAPS EVERY DEVICE IT CAN SEE. HIDE AND IT FINDS NOTHING.',
      },
      {
        sprite: rangerHeron(),
        name: 'RANGER HERON',
        kind: 'BATTLE 2 CREATURE',
        hp: 40,
        weak: 'INJECTION',
        resist: 'FLOOD',
        moves: ['SPEAR: DETECT 6', 'WADE OFF: SHIELD 8', 'DIVE: DETECT 9'],
        note: 'IT STALKS THE SHALLOWS ON LONG LEGS.',
      },
    ],
  },
  {
    title: 'LEVEL 3  BATTLES 3 AND 4',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: storyline(),
        name: 'STORYLINE',
        kind: 'BATTLE 3',
        hp: 44,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['LINK EVENTS: DETECT 6', 'ROLLBACK: SHIELD 9', 'FULL STORY: DETECT 10'],
        note: 'IT LINKS EVENTS INTO ONE STORY. A FLOOD TANGLES IT.',
      },
      {
        sprite: storylineEel(),
        name: 'STORYLINE EEL',
        kind: 'BATTLE 3 CREATURE',
        hp: 42,
        weak: 'EXPLOIT',
        resist: 'INJECTION',
        moves: ['COIL: SHIELD 9', 'SHOCK: DETECT 6', 'CHAIN BOLT: DETECT 10'],
        note: 'LIGHTS RUN DOWN ITS BODY, LINKED IN A LINE.',
      },
      {
        sprite: purpleAi(),
        name: 'PURPLE AI',
        kind: 'BATTLE 4',
        hp: 46,
        weak: 'INJECTION',
        resist: 'PHISH',
        moves: ['ASK: DETECT 7', 'AUTO TRIAGE: SHIELD 10', 'HUNT: DETECT 11'],
        note: 'AN AI ANALYST. FEED IT THE WRONG WORDS AND IT OBEYS.',
      },
      {
        sprite: purpleGator(),
        name: 'PURPLE GATOR',
        kind: 'BATTLE 4 CREATURE',
        hp: 44,
        weak: 'PHISH',
        resist: 'EXPLOIT',
        moves: ['SNAP: DETECT 7', 'SINK: SHIELD 10', 'DEATH ROLL: DETECT 11'],
        note: 'IT WAITS UNDER THE BOARDWALK FOR BAIT.',
      },
    ],
  },
  {
    title: 'LEVEL 3  MINI BOSS',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: sentinelLabs(),
        scale: 2,
        name: 'SENTINELLABS',
        kind: 'SENTINELONE MINI BOSS',
        hp: 110,
        weak: 'STEALTH',
        resist: 'EXPLOIT, INJECTION',
        moves: [
          'ROLLBACK: SHIELD 12',
          'REVERSE ENGINEER: DETECT 8',
          'HUNT QUERY: DETECT 11',
          'PUBLISH THE REPORT: DETECT 14',
        ],
        note: 'A STORM CLOUD WITH ONE GIANT RANGER EYE. IT HANGS OVER THE MARSH AND SCANS EVERYTHING BELOW. IT STUDIES WHAT IT CAN SEE, SO STAY UNSEEN.',
      },
    ],
  },
  {
    title: 'LEVEL 4  BATTLES 1 AND 2',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: mech({
          livery: LIVERY.unit42,
          head: 'crest',
          right: 'rifle',
          left: 'fist',
          pack: 'thrusters',
          heavy: false,
          decal: ['x.x.xx.', 'x.x..x.', 'xxx.xx.', '..x.x..', '..x.xx.'],
        }),
        scale: 2,
        name: 'CORTEX XDR',
        kind: 'BATTLE 1 UNIT 42',
        hp: 48,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['TRACK: DETECT 6', 'ISOLATE HOST: SHIELD 9', 'XDR VOLLEY: DETECT 10'],
        note: 'THE FRONT-LINE MECH OF UNIT 42. IT SEES EVERY ENDPOINT, BUT A REAL LOGIN WALKS PAST.',
      },
      {
        sprite: mech({
          livery: LIVERY.unit42,
          head: 'horn',
          right: 'blade',
          left: 'shield',
          pack: 'fins',
          heavy: false,
          decal: ['x.x.xx.', 'x.x..x.', 'xxx.xx.', '..x.x..', '..x.xx.'],
        }),
        scale: 2,
        name: 'PRISMA CLOUD',
        kind: 'BATTLE 1 UNIT 42',
        hp: 46,
        weak: 'STEALTH',
        resist: 'INJECTION',
        moves: ['GUARD THE CLOUD: SHIELD 9', 'SLASH: DETECT 6', 'POSTURE CHECK: DETECT 10'],
        note: 'A CLOUD GUARD WITH A SHIELD AND A BLADE. IT CHECKS WHAT IT CAN SEE.',
      },
      {
        sprite: mech({
          livery: LIVERY.xforce,
          head: 'mono',
          right: 'cannon',
          left: 'cannon',
          pack: 'radar',
          heavy: true,
          decal: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
        }),
        scale: 2,
        name: 'QRADAR',
        kind: 'BATTLE 2 X-FORCE',
        hp: 52,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 7', 'OFFENSE RAISED: DETECT 11', 'HOLD THE LINE: SHIELD 10'],
        note: 'A HEAVY SIEM MECH WITH A RADAR ON ITS BACK. TOO MANY ALERTS JAM IT.',
      },
      {
        sprite: mech({
          livery: LIVERY.xforce,
          head: 'dome',
          right: 'fist',
          left: 'shield',
          pack: 'thrusters',
          heavy: true,
          decal: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
        }),
        scale: 2,
        name: 'GUARDIUM',
        kind: 'BATTLE 2 X-FORCE',
        hp: 54,
        weak: 'PHISH',
        resist: 'INJECTION',
        moves: ['VAULT SHUT: SHIELD 11', 'AUDIT: DETECT 7', 'DATA LOCK: DETECT 10'],
        note: 'IT GUARDS THE DATA VAULTS. IT TRUSTS ANYONE WITH THE RIGHT KEY.',
      },
    ],
  },
  {
    title: 'LEVEL 4  BATTLES 3 AND 4',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: mech({
          livery: LIVERY.google,
          head: 'twin',
          right: 'rifle',
          left: 'shield',
          pack: 'fins',
          heavy: false,
        }),
        scale: 2,
        name: 'SECOPS',
        kind: 'BATTLE 3 GOOGLE',
        hp: 56,
        weak: 'INJECTION',
        resist: 'FLOOD',
        moves: ['SEARCH IT ALL: DETECT 8', 'PLAYBOOK: SHIELD 11', 'HUNT: DETECT 12'],
        note: 'THE HUNTER MECH OF GOOGLE. NO FLOOD IS TOO BIG FOR ITS SEARCH.',
      },
      {
        sprite: mech({
          livery: LIVERY.google,
          head: 'crest',
          right: 'fist',
          left: 'cannon',
          pack: 'radar',
          heavy: false,
        }),
        scale: 2,
        name: 'VIRUSTOTAL',
        kind: 'BATTLE 3 GOOGLE',
        hp: 54,
        weak: 'STEALTH',
        resist: 'EXPLOIT',
        moves: ['SCAN THE FILE: DETECT 8', 'SEVENTY ENGINES: SHIELD 11', 'VERDICT: DETECT 12'],
        note: 'IT CHECKS EVERY FILE AGAINST WHAT IS KNOWN. NEW TRICKS SLIP BY.',
      },
      {
        sprite: mech({
          livery: LIVERY.mandiant,
          head: 'horn',
          right: 'blade',
          left: 'fist',
          pack: 'thrusters',
          heavy: true,
        }),
        scale: 2,
        name: 'MANAGED DEFENSE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 58,
        weak: 'FLOOD',
        resist: 'CREDENTIAL',
        moves: ['RESPOND: DETECT 9', 'CONTAIN: SHIELD 12', 'EVICT: DETECT 13'],
        note: 'THE INCIDENT RESPONSE MECH. IT ARRIVES AFTER THE BREACH, BLADE FIRST.',
      },
      {
        sprite: mech({
          livery: LIVERY.mandiant,
          head: 'mono',
          right: 'rifle',
          left: 'rifle',
          pack: 'cannons',
          heavy: false,
        }),
        scale: 2,
        name: 'ADVANTAGE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 56,
        weak: 'CREDENTIAL',
        resist: 'PHISH',
        moves: ['ATTRIBUTE: DETECT 9', 'INTEL FEED: SHIELD 12', 'TWIN FIRE: DETECT 13'],
        note: 'IT KNOWS EVERY THREAT ACTOR BY NAME. A STOLEN LOGIN HAS NO NAME.',
      },
    ],
  },
  {
    title: 'LEVEL 4  MINI BOSS',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: overwatch(),
        scale: 2,
        name: 'OVERWATCH',
        kind: 'CROWDSTRIKE MINI BOSS',
        hp: 130,
        weak: 'CREDENTIAL',
        resist: 'STEALTH, EXPLOIT',
        moves: ['WINGS UP: SHIELD 14', 'HUNT FROM ABOVE: DETECT 10', 'TALON STRIKE: DETECT 13', 'STOOP: DETECT 16'],
        note: 'CROWDSTRIKE OVERWATCH: A FALCON MECH WITH BLADE WINGS. IT HUNTS HANDS ON THE KEYBOARD, SO LOG IN LIKE A REAL USER.',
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
  const fits = textWidth(entry.name, 2) <= width - 4;
  const names =
    fits || !entry.name.startsWith('FORTI') ? wrap(entry.name, width - 4, 2) : ['FORTI', entry.name.slice(5)];
  names.forEach((line, i) => {
    drawTextCentered(ctx, line, mid, top + i * 16, P.mist, 2, P.void);
  });
  const at = top + (names.length - 1) * 16;
  drawTextCentered(ctx, `${entry.kind}  HP ${entry.hp}`, mid, at + 20, P.aqua);
  drawText(ctx, `WEAK: ${entry.weak}`, x + PAD, at + 36, P.lime);
  drawText(ctx, `RESISTS: ${entry.resist}`, x + PAD, at + 48, P.rose);
  let y = at + 64;
  for (const move of entry.moves) y = lines(move, x + PAD, y, width - PAD * 2, P.ice);
  lines(entry.note, x + PAD, y + 4, width - PAD * 2, P.steel);
}

function card(entry: Entry, x: number, width: number): void {
  panel(x, CARD_TOP, width, CARD_H);
  const scale = entry.scale ?? 3;
  const art = entry.sprite.w * scale;
  if (width >= 400) {
    ctx.fillStyle = page?.field ?? WASTES.mossDark;
    ctx.fillRect(x + 4, CARD_TOP + 4, art + 8, CARD_H - 8);
    drawSprite(ctx, entry.sprite, x + 8, CARD_TOP + (CARD_H - art) / 2, scale);
    details(entry, x + art + 12, CARD_TOP + 8, width - art - 14);
    return;
  }
  ctx.fillStyle = page?.field ?? WASTES.mossDark;
  ctx.fillRect(x + 4, CARD_TOP + 4, width - 8, ART_H);
  drawSprite(ctx, entry.sprite, x + (width - art) / 2, CARD_TOP + 6, scale);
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
  drawText(ctx, page.subtitle, W - 10 - textWidth(page.subtitle), 12, P.steel);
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
    if (first && !boss) {
      card(first, 115, 410);
      return;
    }
    if (first) card(first, 10, 200);
    if (boss) card(boss, 220, 410);
  }
}

draw();
window.addEventListener('resize', draw);
