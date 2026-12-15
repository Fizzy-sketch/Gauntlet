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

// Subnet Sprawl: the megacorp city, where each security team fields its own war mechs in its own colors.
const CITY = {
  field: C.field['plum-dark'],
  ink: C.ink,
  frame: P.dusk,
  joint: P.graphite,
  white: C['text-strong'],
  cable: P.grape,
  cableLit: P.navy,
};
const GREASE = tone(CITY.joint, CITY.frame, CITY.ink);
const CHROME = tone(P.silver, P.grey, P.graphite);

interface Livery {
  armor: Tone;
  trims: readonly [string, string, string, string];
  glow: string;
  glass: string;
}

type Hand = 'sword' | 'axe' | 'hammer' | 'blade' | 'shield' | 'claw';

interface MechSpec {
  size: number;
  livery: Livery;
  heavy: boolean;
  head: 'horn' | 'visor' | 'crest' | 'mono' | 'jaw' | 'falcon';
  shoulders: 'slab' | 'spike' | 'wheel' | 'stack' | 'round';
  chest: 'core' | 'glass' | 'grille';
  back: 'wings' | 'stacks' | 'radar' | 'fins' | 'blades';
  right: Hand;
  left: Hand;
  decal?: readonly string[];
}

type Pt = readonly [number, number];

const LIVERY = {
  unit42: {
    armor: tone(C['text-muted'], C.line, C['surface-raised']),
    trims: [C.warning.base, C.warning.base, C.warning.base, C.warning.base],
    glow: C.warning.light,
    glass: C.warning.base,
  },
  xforce: {
    armor: tone(P.denim, P.cobalt, P.sapphire),
    trims: [P.mist, P.mist, P.mist, P.mist],
    glow: P.cyan,
    glass: P.aqua,
  },
  google: {
    armor: tone(P.mist, P.silver, P.grey),
    trims: [C.shield.base, C.damage.base, C.currency.base, C.health.base],
    glow: C.shield.light,
    glass: C.shield.base,
  },
  mandiant: {
    armor: tone(C.damage.light, C.damage.base, C.damage.deep),
    trims: [P.mist, P.mist, P.mist, P.mist],
    glow: P.ice,
    glass: P.ice,
  },
  crowdstrike: {
    armor: tone(P.grey, P.graphite, P.dusk),
    trims: [C.damage.base, C.damage.base, C.damage.base, C.damage.base],
    glow: C.damage.base,
    glass: C.damage.light,
  },
} as const satisfies Record<string, Livery>;

function inside(pts: readonly Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i] as Pt;
    const [xj, yj] = pts[j] as Pt;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// A beveled armor plate: lit on its top and left edges, shaded two pixels deep on its bottom and right.
function plate(p: Pen, pts: readonly Pt[], t: Tone): void {
  const xs = pts.map(([x]) => x);
  const ys = pts.map(([, y]) => y);
  const on = (x: number, y: number) => inside(pts, x + 0.5, y + 0.5);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      if (!on(x, y)) continue;
      const lit = !on(x, y - 1) || !on(x - 1, y);
      const dim = !on(x, y + 1) || !on(x + 1, y) || !on(x + 2, y) || !on(x, y + 2);
      p.set(x, y, lit ? t[0] : dim ? t[2] : t[1]);
    }
  }
}

const rect = (x: number, y: number, w: number, h: number): readonly Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

// Every mech is drawn in a 144 by 144 design space and scaled to its size. Parts are given for the
// left side of the picture and mirrored to the right.
function mech(spec: MechSpec): Sprite {
  const k = spec.size / 144;
  const p = new Pen(spec.size, spec.size);
  const { armor, trims, glow, glass } = spec.livery;
  const h = spec.heavy ? 4 : 0;
  type Mx = (v: number) => number;
  const mid: Mx = (v) => v * k;
  const sides: readonly (readonly [Mx, number])[] = [
    [(v) => v * k, 0],
    [(v) => (144 - v) * k, 1],
  ];
  const part = (x: Mx, pts: readonly Pt[], t: Tone) =>
    plate(
      p,
      pts.map(([a, b]) => [x(a), b * k] as const),
      t,
    );
  const ln = (x: Mx, x0: number, y0: number, x1: number, y1: number, c: string) =>
    p.line(x(x0), y0 * k, x(x1), y1 * k, c);
  const dot = (x: Mx, a: number, b: number, c: string) => p.set(x(a), b * k, c);
  const wheel = (x: Mx, cx: number, cy: number, r: number) => {
    p.ell(x(cx), cy * k, r * k, r * k, GREASE);
    p.ell(x(cx), cy * k, r * 0.6 * k, r * 0.6 * k, CHROME);
    p.ell(x(cx), cy * k, r * 0.25 * k, r * 0.25 * k, armor);
  };
  const hands = [spec.right, spec.left] as const;
  const edge = tone(CITY.white, P.silver, P.grey);
  const slab = (x: Mx, cx: number, cy: number, ux: number, uy: number, a: number, w: number, t: Tone) =>
    part(
      x,
      [
        [cx + ux * a - uy * w, cy + uy * a + ux * w],
        [cx + ux * a + uy * w, cy + uy * a - ux * w],
        [cx - ux * a + uy * w, cy - uy * a - ux * w],
        [cx - ux * a - uy * w, cy - uy * a + ux * w],
      ],
      t,
    );
  const loc = (x: Mx, cx: number, cy: number, ux: number, uy: number, pts: readonly Pt[], t: Tone) =>
    part(
      x,
      pts.map(([a, b]) => [cx + ux * a - uy * b, cy + uy * a + ux * b] as const),
      t,
    );
  const aim = (tx: number, ty: number) => {
    const gx = 39 - h;
    const len = Math.hypot(tx - gx, ty - 108);
    return [gx, (tx - gx) / len, (ty - 108) / len, len] as const;
  };
  const wingEdges: [Mx, number, number, number, number][] = [];

  p.ell(72 * k, 139 * k, 56 * k, 3 * k, flat(CITY.frame));
  for (const [x] of sides) {
    if (spec.back === 'wings') {
      for (let i = 0; i < 6; i++) {
        const t = 0.75 + i * 0.28;
        const len = 56 - i * 7;
        const ay = 40 + i * 3;
        const tx = 50 - Math.sin(t) * len;
        const ty = ay - Math.cos(t) * len;
        part(
          x,
          [
            [54, ay - 4],
            [54, ay + 10],
            [tx + 9, ty + 12],
            [tx, ty],
          ],
          armor,
        );
        wingEdges.push([x, 54, ay - 4, tx, ty]);
      }
    } else if (spec.back === 'fins') {
      part(
        x,
        [
          [54, 42],
          [60, 36],
          [20, 6],
          [30, 30],
        ],
        armor,
      );
    } else if (spec.back === 'blades') {
      for (let i = 0; i < 3; i++) {
        part(
          x,
          [
            [56, 38 + i * 4],
            [60, 46 + i * 4],
            [22 - i * 6, 4 + i * 16],
          ],
          armor,
        );
      }
    } else if (spec.back === 'stacks') {
      for (const sx of [38, 46]) part(x, rect(sx - h, 12 + (sx - 38), 7, 30), CHROME);
    }
  }
  if (spec.back === 'radar') {
    part(mid, rect(70, 4, 4, 18), GREASE);
    p.ell(72 * k, 10 * k, 34 * k, 8 * k, armor);
  }

  for (const [x, side] of sides) {
    part(
      x,
      [
        [58, 86],
        [68, 86],
        [67, 116],
        [59, 116],
      ],
      GREASE,
    );
    part(
      x,
      [
        [52 - h, 86],
        [64, 86],
        [63, 104],
        [54 - h, 106],
      ],
      armor,
    );
    part(
      x,
      [
        [50 - h, 114],
        [66, 114],
        [68, 131],
        [46 - h, 133],
      ],
      armor,
    );
    part(x, rect(53 - h, 116, 10, 3), armor);
    part(
      x,
      [
        [51 - h, 106],
        [66, 104],
        [68, 112],
        [60, 118],
        [52 - h, 114],
      ],
      armor,
    );
    part(x, rect(54, 130, 10, 4), GREASE);
    part(
      x,
      [
        [44 - h, 133],
        [68, 133],
        [70, 140],
        [38 - h, 140],
      ],
      armor,
    );
    if (spec.shoulders === 'wheel') wheel(x, 46 - h, 122, 7);
    void side;
  }

  part(
    mid,
    [
      [60, 72],
      [84, 72],
      [82, 88],
      [62, 88],
    ],
    GREASE,
  );
  for (const [x] of sides) {
    part(
      x,
      [
        [48 - h, 82],
        [62, 82],
        [61, 100],
        [50 - h, 98],
      ],
      armor,
    );
  }
  part(
    mid,
    [
      [64, 82],
      [80, 82],
      [77, 98],
      [67, 98],
    ],
    armor,
  );
  part(
    mid,
    [
      [50 - h, 38],
      [72, 34],
      [94 + h, 38],
      [92 + h, 62],
      [82, 76],
      [62, 76],
      [52 - h, 62],
    ],
    armor,
  );
  for (const [x] of sides) {
    part(
      x,
      [
        [54 - h, 42],
        [70, 40],
        [70, 56],
        [58 - h, 58],
      ],
      armor,
    );
  }
  for (let r = 0; r < 3; r++) {
    part(
      mid,
      [
        [64, 60 + r * 5],
        [80, 60 + r * 5],
        [79, 64 + r * 5],
        [65, 64 + r * 5],
      ],
      armor,
    );
  }
  part(mid, rect(66, 26, 12, 12), GREASE);
  part(
    mid,
    [
      [62, 32],
      [82, 32],
      [80, 40],
      [64, 40],
    ],
    GREASE,
  );

  for (const [x, side] of sides) {
    const hand = hands[side] ?? 'claw';
    part(x, rect(36 - h, 54, 12, 26), GREASE);
    part(
      x,
      [
        [34 - h, 76],
        [50 - h, 76],
        [48 - h, 84],
        [36 - h, 84],
      ],
      armor,
    );
    part(
      x,
      [
        [30 - h * 1.5, 82],
        [50 - h, 82],
        [50 - h, 104],
        [28 - h * 1.5, 104],
      ],
      armor,
    );
    part(x, rect(32 - h, 104, 14, 8), GREASE);
    if (hand === 'sword') {
      const [gx, ux, uy, len] = aim(13, 28);
      slab(x, gx - ux, 108 - uy, ux, uy, 8, 1.5, GREASE);
      loc(
        x,
        gx,
        108,
        ux,
        uy,
        [
          [-9, 0],
          [-11.5, -2.5],
          [-14, 0],
          [-11.5, 2.5],
        ],
        CHROME,
      );
      loc(
        x,
        gx,
        108,
        ux,
        uy,
        [
          [9, -4.5],
          [len * 0.3, -5.5],
          [len * 0.8, -3.5],
          [len, 0],
          [len * 0.8, 3.5],
          [len * 0.3, 5.5],
          [9, 4.5],
        ],
        edge,
      );
      loc(
        x,
        gx,
        108,
        ux,
        uy,
        [
          [6, -11],
          [10, -9],
          [10, 9],
          [6, 11],
          [7.5, 0],
        ],
        armor,
      );
    } else if (hand === 'axe') {
      const [gx, ux, uy, len] = aim(18, 126);
      slab(x, gx + ux * (len / 2 - 5), 108 + uy * (len / 2 - 5), ux, uy, len / 2 + 8, 1.5, CHROME);
      loc(
        x,
        18,
        126,
        ux,
        uy,
        [
          [-3, 2],
          [-6, 7],
          [-12, 11],
          [-8, 16],
          [0, 19],
          [8, 16],
          [12, 11],
          [6, 7],
          [3, 2],
        ],
        edge,
      );
      loc(
        x,
        18,
        126,
        ux,
        uy,
        [
          [-3, -2],
          [3, -2],
          [0, -10],
        ],
        CHROME,
      );
      loc(
        x,
        18,
        126,
        ux,
        uy,
        [
          [5, -2],
          [5, 2],
          [12, 0],
        ],
        CHROME,
      );
      slab(x, 18, 126, ux, uy, 5, 3.5, armor);
    } else if (hand === 'hammer') {
      const [gx, ux, uy, len] = aim(19, 127);
      slab(x, gx + ux * (len / 2 - 5), 108 + uy * (len / 2 - 5), ux, uy, len / 2 + 7, 1.5, CHROME);
      for (const side2 of [-1, 1]) {
        loc(
          x,
          19,
          127,
          ux,
          uy,
          [
            [-6, 12 * side2],
            [6, 12 * side2],
            [5, 15 * side2],
            [-5, 15 * side2],
          ],
          CHROME,
        );
      }
      loc(
        x,
        19,
        127,
        ux,
        uy,
        [
          [-7, -10],
          [-4, -13],
          [4, -13],
          [7, -10],
          [7, 10],
          [4, 13],
          [-4, 13],
          [-7, 10],
        ],
        armor,
      );
    } else if (hand === 'blade') {
      part(x, rect(33 - h, 108, 12, 4), GREASE);
      part(
        x,
        [
          [35 - h, 112],
          [43 - h, 112],
          [40 - h, 140],
          [38 - h, 140],
        ],
        tone(CITY.white, P.silver, P.grey),
      );
    } else if (hand === 'shield') {
      part(
        x,
        [
          [14 - h, 58],
          [44 - h, 54],
          [46 - h, 108],
          [30 - h, 124],
          [12 - h, 108],
        ],
        armor,
      );
      part(
        x,
        [
          [20 - h, 64],
          [40 - h, 61],
          [41 - h, 104],
          [30 - h, 115],
          [18 - h, 104],
        ],
        armor,
      );
    } else if (hand === 'claw') {
      for (const d of [-6, 0, 6]) {
        part(
          x,
          [
            [36 - h + d, 110],
            [42 - h + d, 110],
            [39 - h + d * 1.5, 130],
          ],
          CHROME,
        );
      }
    }
    if (spec.shoulders === 'round') {
      p.ell(x(40 - h), 46 * k, (17 + h) * k, 14 * k, armor);
    } else {
      const top = spec.shoulders === 'wheel' ? 40 : 36;
      part(
        x,
        [
          [24 - h, top + 4],
          [50, top - 2],
          [58, top + 4],
          [56, 58],
          [26 - h, 60],
        ],
        armor,
      );
      part(
        x,
        [
          [28 - h, top + 8],
          [48, top + 4],
          [52, top + 10],
          [30 - h, top + 14],
        ],
        armor,
      );
    }
    if (spec.shoulders === 'spike') {
      part(
        x,
        [
          [30 - h, 40],
          [38 - h, 38],
          [20 - h, 14],
        ],
        armor,
      );
      part(
        x,
        [
          [40 - h, 37],
          [46 - h, 36],
          [36 - h, 20],
        ],
        armor,
      );
    } else if (spec.shoulders === 'stack') {
      part(x, rect(30 - h, 18, 5, 22), CHROME);
      part(x, rect(38 - h, 24, 5, 16), CHROME);
    } else if (spec.shoulders === 'wheel') {
      wheel(x, 30 - h, 50, 9);
    }
  }

  part(
    mid,
    [
      [62, 14],
      [82, 14],
      [84, 26],
      [78, 34],
      [66, 34],
      [60, 26],
    ],
    armor,
  );
  if (spec.head === 'horn') {
    part(
      mid,
      [
        [69, 16],
        [75, 16],
        [72, 0],
      ],
      armor,
    );
    for (const [x] of sides) {
      part(
        x,
        [
          [60, 20],
          [64, 18],
          [56, 10],
        ],
        armor,
      );
    }
  } else if (spec.head === 'visor') {
    part(
      mid,
      [
        [58, 18],
        [86, 18],
        [86, 30],
        [79, 37],
        [65, 37],
        [58, 30],
      ],
      armor,
    );
    part(
      mid,
      [
        [56, 13],
        [88, 13],
        [85, 19],
        [59, 19],
      ],
      armor,
    );
  } else if (spec.head === 'crest') {
    const crest = flat(trims[0]);
    part(
      mid,
      [
        [70, 14],
        [74, 14],
        [72, 1],
      ],
      crest,
    );
    for (const [x] of sides) {
      part(
        x,
        [
          [64, 16],
          [69, 14],
          [52, 3],
        ],
        crest,
      );
    }
  } else if (spec.head === 'mono') {
    p.ell(72 * k, 22 * k, 13 * k, 12 * k, armor);
  } else if (spec.head === 'jaw') {
    part(
      mid,
      [
        [64, 8],
        [80, 8],
        [83, 28],
        [77, 40],
        [67, 40],
        [61, 28],
      ],
      armor,
    );
    part(
      mid,
      [
        [70, 9],
        [74, 9],
        [72, 0],
      ],
      armor,
    );
  } else {
    for (const [x] of sides) {
      part(
        x,
        [
          [61, 20],
          [67, 12],
          [46, 2],
        ],
        armor,
      );
      part(
        x,
        [
          [62, 26],
          [64, 20],
          [50, 16],
        ],
        armor,
      );
    }
  }

  p.outline(CITY.ink);

  for (const [x, ax, ay, tx, ty] of wingEdges) {
    ln(x, ax - (ax - tx) * 0.3, ay - (ay - ty) * 0.3, tx, ty, trims[0]);
  }
  if (spec.back === 'fins') {
    for (const [x] of sides) ln(x, 52, 38, 24, 10, glow);
  } else if (spec.back === 'stacks') {
    for (const [x] of sides) {
      for (const sx of [38, 46]) {
        part(x, rect(sx - h + 1, 12 + (sx - 38), 5, 2), flat(glow));
        ln(x, sx - h, 20 + (sx - 38), sx - h + 6, 20 + (sx - 38), CITY.frame);
      }
    }
  } else if (spec.back === 'radar') {
    p.ring(72 * k, 10 * k, 24 * k, 5 * k, trims[0]);
    p.ring(72 * k, 10 * k, 12 * k, 2.5 * k, glow);
  }

  for (const [x, side] of sides) {
    const trim = side ? trims[1] : trims[0];
    const legTrim = side ? trims[3] : trims[2];
    const hand = hands[side] ?? 'claw';
    part(x, rect(27 - h, 53, 28, 2), flat(trim));
    part(x, rect(50 - h, 122, 15, 2), flat(legTrim));
    part(x, rect(53 - h, 92, 9, 2), flat(legTrim));
    ln(x, 51 - h, 116, 48 - h, 130, glow);
    ln(x, 61, 90, 63, 113, P.silver);
    ln(x, 62, 90, 64, 113, CITY.joint);
    ln(x, 40 - h, 56, 42 - h, 78, P.silver);
    for (const [a, b] of [
      [30 - h, 44],
      [46, 40],
      [32 - h, 56],
      [54, 56],
    ] as const) {
      dot(x, a, b, armor[0]);
    }
    ln(x, 32 - h, 86, 30 - h, 100, glow);
    for (const fx of [34, 38, 42]) ln(x, fx - h, 106, fx - h, 111, CITY.joint);
    if (hand === 'sword') {
      const [gx, ux, uy, len] = aim(13, 28);
      ln(x, gx + ux * 13, 108 + uy * 13, gx + ux * len * 0.78, 108 + uy * len * 0.78, glow);
      ln(x, gx + ux * 8 - uy * 9, 108 + uy * 8 + ux * 9, gx + ux * 8 + uy * 9, 108 + uy * 8 - ux * 9, trim);
    } else if (hand === 'axe') {
      const [, ux, uy] = aim(18, 126);
      const at = (a: number, b: number): Pt => [18 + ux * a - uy * b, 126 + uy * a + ux * b];
      const arc = [at(-8, 15), at(0, 18), at(8, 15)] as const;
      ln(x, arc[0][0], arc[0][1], arc[1][0], arc[1][1], glow);
      ln(x, arc[1][0], arc[1][1], arc[2][0], arc[2][1], glow);
      ln(x, at(0, -3)[0], at(0, -3)[1], at(0, 3)[0], at(0, 3)[1], trim);
    } else if (hand === 'hammer') {
      const [, ux, uy] = aim(19, 127);
      const at = (a: number, b: number): Pt => [19 + ux * a - uy * b, 127 + uy * a + ux * b];
      for (const b of [-8, 8]) ln(x, at(-6, b)[0], at(-6, b)[1], at(6, b)[0], at(6, b)[1], trim);
      p.ell(x(19), 127 * k, 3 * k, 3 * k, flat(CITY.ink));
      p.ell(x(19), 127 * k, 2 * k, 2 * k, flat(glow));
    } else if (hand === 'blade') {
      ln(x, 36 - h, 113, 38.5 - h, 139, glow);
    } else if (hand === 'shield') {
      p.ring(x(30 - h), 86 * k, 7 * k, 10 * k, trim);
      part(x, rect(28 - h, 82, 4, 8), flat(glow));
    }
    for (let cy = 0; cy < 3; cy++) ln(x, 63 + cy * 2, 73, 66 + cy * 2, 87, cy % 2 ? CITY.cableLit : CITY.cable);
  }

  if (spec.chest === 'core') {
    p.ell(72 * k, 50 * k, 8 * k, 7 * k, GREASE);
    p.ell(72 * k, 50 * k, 5 * k, 4.5 * k, tone(CITY.white, glow, glow));
  } else if (spec.chest === 'glass') {
    for (const [x] of sides) {
      part(
        x,
        [
          [56 - h, 43],
          [69, 41],
          [69, 53],
          [59 - h, 55],
        ],
        tone(CITY.white, glass, CITY.frame),
      );
      ln(x, 60 - h, 45, 66, 44, CITY.white);
    }
  } else {
    part(mid, rect(60, 42, 24, 16), GREASE);
    for (let gy = 44; gy < 57; gy += 3) ln(mid, 62, gy, 82, gy, CITY.frame);
    for (const gx of [64, 72, 80]) dot(mid, gx, 50, glow);
  }

  if (spec.head === 'horn' || spec.head === 'jaw') {
    for (const [x] of sides) {
      ln(x, 64, 21, 69, 24, glow);
      ln(x, 64, 22, 69, 25, glow);
    }
  }
  if (spec.head === 'jaw') {
    part(mid, rect(65, 30, 14, 6), flat(CITY.ink));
    for (let tx = 66; tx < 79; tx += 2) {
      dot(mid, tx, 30, CITY.white);
      dot(mid, tx + 1, 35, CITY.white);
    }
  } else if (spec.head === 'horn') {
    for (const vx of [66, 70, 74, 78]) ln(mid, vx, 28, vx, 32, CITY.frame);
  } else if (spec.head === 'visor') {
    part(mid, rect(60, 23, 24, 3), flat(CITY.ink));
    part(mid, rect(61, 24, 22, 1), flat(glow));
    dot(mid, 72, 24, CITY.white);
    for (const vy of [29, 32]) ln(mid, 66, vy, 78, vy, CITY.frame);
  } else if (spec.head === 'crest') {
    for (const [x] of sides) part(x, rect(64, 21, 5, 2), flat(glow));
    ln(mid, 69, 30, 75, 30, CITY.frame);
  } else if (spec.head === 'mono') {
    part(mid, rect(60, 20, 24, 4), flat(CITY.ink));
    part(mid, rect(70, 21, 4, 2), flat(glow));
    dot(mid, 71, 21, CITY.white);
  } else if (spec.head === 'falcon') {
    part(
      mid,
      [
        [67, 24],
        [77, 24],
        [72, 36],
      ],
      tone(C.currency.light, C.currency.base, C.currency.deep),
    );
    for (const [x] of sides) {
      ln(x, 62, 19, 69, 22, glow);
      ln(x, 62, 20, 69, 23, glow);
    }
  }

  spec.decal?.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] !== '.') dot((v) => (144 - v) * k, 44 - rx, 44 + ry, trims[1]);
    }
  });
  return p.done();
}

const BOSS_FALCON = 192;
// OverWatch: a giant war falcon facing the player, wings spread and raised, talons out.
function falconMech(): Sprite {
  const size = BOSS_FALCON;
  const p = new Pen(size, size);
  const body = LIVERY.crowdstrike.armor;
  const deep = tone(P.graphite, P.dusk, P.night);
  const wing = tone(C.damage.light, C.damage.base, C.damage.deep);
  const wingDeep = tone(C.damage.base, C.damage.deep, P.crimson);
  const red = C.damage.base;
  const flip = (pts: readonly Pt[]): readonly Pt[] => pts.map(([x, y]) => [size - x, y] as const);
  const both = (pts: readonly Pt[], t: Tone) => {
    plate(p, pts, t);
    plate(p, flip(pts), t);
  };
  const lines = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    p.line(x0, y0, x1, y1, c);
    p.line(size - x0, y0, size - x1, y1, c);
  };
  const feather = (bx: number, by: number, tx: number, ty: number, w: number, t: Tone) => {
    const len = Math.hypot(tx - bx, ty - by);
    const nx = (-(ty - by) / len) * w;
    const ny = ((tx - bx) / len) * w;
    const mx = bx + (tx - bx) * 0.78;
    const my = by + (ty - by) * 0.78;
    both(
      [
        [bx - nx, by - ny],
        [mx - nx, my - ny],
        [tx, ty],
        [mx + nx * 0.5, my + ny * 0.5],
        [bx + nx, by + ny],
      ],
      t,
    );
  };

  p.ell(96, 188, 52, 3, flat(CITY.frame));
  feather(92, 132, 66, 178, 7, wingDeep);
  feather(94, 134, 82, 186, 7, wing);
  plate(
    p,
    [
      [89, 134],
      [103, 134],
      [101, 176],
      [96, 190],
      [91, 176],
    ],
    wing,
  );
  for (const [bx, by, tx, ty] of [
    [70, 90, 64, 128],
    [62, 82, 50, 124],
    [54, 74, 34, 114],
    [46, 66, 20, 100],
    [40, 58, 10, 84],
  ] as const) {
    feather(bx, by, tx, ty, 8, wingDeep);
  }
  for (const [tx, ty] of [
    [3, 66],
    [1, 46],
    [6, 26],
    [17, 10],
    [32, 2],
  ] as const) {
    feather(37, 50, tx, ty, 7, wing);
  }
  for (let f = 0; f < 6; f++) feather(78 - f * 7, 82 - f * 5.4, 72 - f * 8, 100 - f * 5, 5, deep);
  both(
    [
      [80, 72],
      [84, 80],
      [42, 53],
      [33, 46],
      [36, 39],
    ],
    body,
  );
  p.ell(37, 45, 5, 5, body);
  p.ell(size - 37, 45, 5, 5, body);
  both(
    [
      [76, 122],
      [92, 126],
      [90, 150],
      [78, 152],
      [70, 138],
    ],
    body,
  );
  both(
    [
      [78, 150],
      [88, 150],
      [86, 164],
      [80, 164],
    ],
    GREASE,
  );
  both(
    [
      [72, 161],
      [92, 161],
      [94, 170],
      [70, 170],
    ],
    body,
  );
  both(
    [
      [70, 164],
      [77, 168],
      [66, 180],
      [53, 189],
      [59, 176],
    ],
    CHROME,
  );
  both(
    [
      [78, 168],
      [86, 168],
      [86, 180],
      [82, 191],
      [79, 180],
    ],
    CHROME,
  );
  both(
    [
      [87, 168],
      [94, 166],
      [95, 178],
      [94, 188],
      [90, 178],
    ],
    CHROME,
  );
  plate(
    p,
    [
      [72, 76],
      [96, 68],
      [120, 76],
      [124, 104],
      [110, 132],
      [96, 140],
      [82, 132],
      [68, 104],
    ],
    body,
  );
  both(
    [
      [74, 79],
      [95, 73],
      [95, 98],
      [80, 106],
      [72, 99],
    ],
    body,
  );
  for (let r = 0; r < 4; r++) {
    plate(
      p,
      [
        [85 + r * 1.5, 105 + r * 7],
        [96, 110 + r * 7],
        [107 - r * 1.5, 105 + r * 7],
        [106 - r * 1.5, 110 + r * 7],
        [96, 115 + r * 7],
        [86 + r * 1.5, 110 + r * 7],
      ],
      body,
    );
  }
  both(
    [
      [62, 73],
      [70, 66],
      [54, 50],
    ],
    body,
  );
  both(
    [
      [58, 70],
      [80, 62],
      [90, 74],
      [80, 90],
      [62, 86],
    ],
    body,
  );
  plate(p, rect(87, 60, 18, 12), GREASE);
  both(
    [
      [77, 62],
      [86, 64],
      [79, 76],
    ],
    deep,
  );
  both(
    [
      [84, 66],
      [93, 65],
      [88, 80],
    ],
    deep,
  );
  both(
    [
      [86, 37],
      [94, 32],
      [82, 12],
    ],
    body,
  );
  plate(
    p,
    [
      [91, 33],
      [101, 33],
      [96, 6],
    ],
    wing,
  );
  plate(
    p,
    [
      [80, 40],
      [96, 30],
      [112, 40],
      [116, 58],
      [106, 70],
      [86, 70],
      [76, 58],
    ],
    body,
  );
  both(
    [
      [75, 43],
      [95, 52],
      [95, 58],
      [79, 54],
    ],
    deep,
  );
  plate(
    p,
    [
      [86, 57],
      [96, 51],
      [106, 57],
      [103, 72],
      [96, 89],
      [89, 72],
    ],
    CHROME,
  );
  p.outline(CITY.ink);

  for (const dy of [0, 1, 2, 3]) lines(78, 55 + dy, 87, 58 + dy, dy === 3 ? C.damage.deep : red);
  lines(81, 57, 83, 57, CITY.white);
  for (const dx of [0, 1]) lines(79 + dx, 61, 83 + dx, 69, red);
  p.line(96, 54, 96, 82, CITY.white);
  p.line(95, 55, 95, 76, P.silver);
  p.line(93, 76, 96, 88, P.graphite);
  p.line(99, 76, 96, 88, P.graphite);
  lines(91, 62, 92, 64, CITY.ink);
  p.ell(96, 92, 8, 7, GREASE);
  p.ell(96, 92, 5, 4.5, tone(CITY.white, red, red));
  lines(75, 80, 94, 74, red);
  lines(74, 100, 80, 105, P.dusk);
  lines(80, 105, 94, 98, P.dusk);
  lines(60, 72, 79, 64, red);
  lines(36, 38, 78, 73, red);
  lines(36, 39, 78, 74, C.damage.deep);
  lines(72, 138, 90, 143, red);
  lines(73, 164, 91, 164, red);
  for (const [x, y] of [
    [66, 78],
    [76, 86],
    [84, 128],
    [80, 44],
    [46, 52],
    [60, 62],
  ] as const) {
    lines(x, y, x, y, P.silver);
  }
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
          size: 144,
          livery: LIVERY.unit42,
          heavy: false,
          head: 'crest',
          shoulders: 'slab',
          chest: 'core',
          back: 'fins',
          right: 'sword',
          left: 'claw',
          decal: ['x.x.xxx', 'x.x...x', 'xxx.xxx', '..x.x..', '..x.xxx'],
        }),
        scale: 1,
        name: 'CORTEX XDR',
        kind: 'BATTLE 1 UNIT 42',
        hp: 48,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['TRACK: DETECT 6', 'ISOLATE HOST: SHIELD 9', 'XDR SLASH: DETECT 10'],
        note: 'THE FRONT-LINE MECH OF UNIT 42. IT SEES EVERY ENDPOINT, BUT A REAL LOGIN WALKS PAST.',
      },
      {
        sprite: mech({
          size: 144,
          livery: LIVERY.unit42,
          heavy: false,
          head: 'horn',
          shoulders: 'spike',
          chest: 'glass',
          back: 'blades',
          right: 'blade',
          left: 'shield',
          decal: ['x.x.xxx', 'x.x...x', 'xxx.xxx', '..x.x..', '..x.xxx'],
        }),
        scale: 1,
        name: 'PRISMA CLOUD',
        kind: 'BATTLE 1 UNIT 42',
        hp: 46,
        weak: 'STEALTH',
        resist: 'INJECTION',
        moves: ['GUARD THE CLOUD: SHIELD 9', 'SLASH: DETECT 6', 'POSTURE CHECK: DETECT 10'],
        note: 'A HORNED CLOUD GUARD WITH A SHIELD AND A BLADE. IT CHECKS WHAT IT CAN SEE.',
      },
      {
        sprite: mech({
          size: 144,
          livery: LIVERY.xforce,
          heavy: true,
          head: 'mono',
          shoulders: 'stack',
          chest: 'grille',
          back: 'radar',
          right: 'hammer',
          left: 'axe',
          decal: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
        }),
        scale: 1,
        name: 'QRADAR',
        kind: 'BATTLE 2 X-FORCE',
        hp: 52,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 7', 'HAMMER DOWN: DETECT 11', 'HOLD THE LINE: SHIELD 10'],
        note: 'A HEAVY SIEM MECH WITH A RADAR ON ITS BACK. TOO MANY ALERTS JAM IT.',
      },
      {
        sprite: mech({
          size: 144,
          livery: LIVERY.xforce,
          heavy: true,
          head: 'visor',
          shoulders: 'round',
          chest: 'core',
          back: 'stacks',
          right: 'hammer',
          left: 'shield',
          decal: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
        }),
        scale: 1,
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
          size: 144,
          livery: LIVERY.google,
          heavy: false,
          head: 'crest',
          shoulders: 'wheel',
          chest: 'glass',
          back: 'fins',
          right: 'sword',
          left: 'shield',
        }),
        scale: 1,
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
          size: 144,
          livery: LIVERY.google,
          heavy: true,
          head: 'mono',
          shoulders: 'slab',
          chest: 'grille',
          back: 'radar',
          right: 'axe',
          left: 'claw',
        }),
        scale: 1,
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
          size: 144,
          livery: LIVERY.mandiant,
          heavy: true,
          head: 'jaw',
          shoulders: 'spike',
          chest: 'core',
          back: 'stacks',
          right: 'blade',
          left: 'claw',
        }),
        scale: 1,
        name: 'MANAGED DEFENSE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 58,
        weak: 'FLOOD',
        resist: 'CREDENTIAL',
        moves: ['RESPOND: DETECT 9', 'CONTAIN: SHIELD 12', 'EVICT: DETECT 13'],
        note: 'THE INCIDENT RESPONSE MECH. IT ARRIVES AFTER THE BREACH, JAW OPEN, BLADE FIRST.',
      },
      {
        sprite: mech({
          size: 144,
          livery: LIVERY.mandiant,
          heavy: false,
          head: 'visor',
          shoulders: 'wheel',
          chest: 'glass',
          back: 'blades',
          right: 'sword',
          left: 'sword',
        }),
        scale: 1,
        name: 'ADVANTAGE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 56,
        weak: 'CREDENTIAL',
        resist: 'PHISH',
        moves: ['ATTRIBUTE: DETECT 9', 'INTEL FEED: SHIELD 12', 'TWIN BLADES: DETECT 13'],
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
        sprite: falconMech(),
        scale: 1,
        name: 'OVERWATCH',
        kind: 'CROWDSTRIKE MINI BOSS',
        hp: 130,
        weak: 'CREDENTIAL',
        resist: 'STEALTH, EXPLOIT',
        moves: ['WINGS UP: SHIELD 14', 'HUNT FROM ABOVE: DETECT 10', 'TALON STRIKE: DETECT 13', 'STOOP: DETECT 16'],
        note: 'CROWDSTRIKE OVERWATCH: A GIANT WAR FALCON, WINGS SPREAD AND TALONS OUT. IT HUNTS HANDS ON THE KEYBOARD, SO LOG IN LIKE A REAL USER.',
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
