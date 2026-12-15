// Sketch sheets for the enemies of level 1. A proposal by Cameron (aqua); enemies belong to Tony.
// Open with npm run dev at /docs/design/enemy-sketch/index.html?page=N. Level 1 is pages 1 to 3, level 2 pages 4 to 6, level 3 pages 7 to 9, level 4 pages 10 to 12, the final boss page 13, the win screen page 14.
import tokens from '../../../design/tokens.json';
import { BOSS_ART, BOSS_INK } from '../../../src/boss/boss-art';
import { P } from '../../../src/cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../../../src/cards/pixel-font';
import { drawSprite, flat, Pen, type Sprite, tone } from '../../../src/cards/sprites';
import { OVERWATCH_INK, OVERWATCH_ROWS, OVERWATCH_SIZE } from './overwatch-art';
import { ART, ART_INK } from './pixel-art';

const W = 640;
const H = 360;
const SIZE = 48;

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
  lava: C.warning.light,
  lavaHot: C.warning.base,
  red: C.damage.base,
  redDeep: C.damage.deep,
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

// Subnet Sprawl: the megacorp city, where each security team fields its own war mechs in its own colors.
const CITY = {
  field: C.field['plum-dark'],
  ink: C.ink,
};

// OverWatch: a giant war falcon coming in to land. Its pixels are in overwatch-art.ts.
function falconMech(): Sprite {
  const p = new Pen(OVERWATCH_SIZE, OVERWATCH_SIZE);
  p.rows(0, 0, OVERWATCH_ROWS, OVERWATCH_INK);
  p.outline(CITY.ink);
  return p.done();
}

// A sprite from pixel-art.ts: the shapes of a detailed concept image, as beveled plates.
function art(slug: string): Sprite {
  const rows = ART[slug];
  if (!rows) throw new Error(`no art for ${slug}`);
  const p = new Pen(rows.length, rows.length);
  p.rows(0, 0, rows, ART_INK);
  p.outline(C.ink);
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

const DRAWN_PAGES: readonly Page[] = [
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
        sprite: art('threat-labs'),
        scale: 1,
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
        sprite: art('fortiguard-labs'),
        scale: 1,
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
        sprite: art('sentinellabs'),
        scale: 1,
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
        sprite: art('cortex-xdr'),
        scale: 1,
        name: 'CORTEX XDR',
        kind: 'BATTLE 1 UNIT 42',
        hp: 48,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['TRACK: DETECT 6', 'ISOLATE HOST: SHIELD 9', 'XDR VOLLEY: DETECT 10'],
        note: 'THE FRONT-LINE MECH OF UNIT 42. IT SEES EVERY ENDPOINT, BUT A REAL LOGIN WALKS PAST.',
      },
      {
        sprite: art('prisma-cloud'),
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
        sprite: art('qradar'),
        scale: 1,
        name: 'QRADAR',
        kind: 'BATTLE 2 X-FORCE',
        hp: 52,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 7', 'OFFENSE RAISED: DETECT 11', 'HOLD THE LINE: SHIELD 10'],
        note: 'A HEAVY SIEM MECH WITH A RADAR ON ITS BACK. TOO MANY ALERTS JAM IT.',
      },
      {
        sprite: art('guardium'),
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
        sprite: art('secops'),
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
        sprite: art('virustotal'),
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
        sprite: art('managed-defense'),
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
        sprite: art('advantage'),
        scale: 1,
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
        sprite: falconMech(),
        scale: 1,
        name: 'OVERWATCH',
        kind: 'CROWDSTRIKE MINI BOSS',
        hp: 130,
        weak: 'CREDENTIAL',
        resist: 'STEALTH, EXPLOIT',
        moves: ['WINGS UP: SHIELD 14', 'HUNT FROM ABOVE: DETECT 10', 'TALON STRIKE: DETECT 13', 'STOOP: DETECT 16'],
        note: 'CROWDSTRIKE OVERWATCH: A GIANT WAR FALCON OF ARMOR, CABLES AND RED BLADE FEATHERS, COMING IN TO LAND WITH ITS TALONS OPEN. IT HUNTS HANDS ON THE KEYBOARD, SO LOG IN LIKE A REAL USER.',
      },
    ],
  },
];

// The small enemies are drawn 48 pixels wide and shown three times larger. They are kept at the size they are shown,
// so the fight screen, which bakes each sprite at the size it is stored (src/ui/enemy-art/bake.mjs), shows them as large.
const SHOWN = 3;

function grown(sprite: Sprite, by: number): Sprite {
  const w = sprite.w * by;
  const px = Array.from({ length: w * sprite.h * by }, (_, at) => {
    const x = Math.floor((at % w) / by);
    const y = Math.floor(Math.floor(at / w) / by);
    return sprite.px[y * sprite.w + x] ?? null;
  });
  return { w, h: sprite.h * by, px, hat: { x: sprite.hat.x * by, y: sprite.hat.y * by } };
}

const PAGES: readonly Page[] = DRAWN_PAGES.map((page) => ({
  ...page,
  cast: page.cast.map((entry) =>
    entry.scale === undefined ? { ...entry, sprite: grown(entry.sprite, SHOWN), scale: 1 } : entry,
  ),
}));

// The final boss, a proposal for Tony. He starts as a man and turns into a machine as he loses health:
// three pictures, one for each third of his health. The page plays a 26 second loop of the whole fight.
const FINALE = {
  name: 'HSIAWEN HULL',
  hp: 200,
  loop: 31,
  // When each stage starts in the loop, and when the lose screen starts.
  stage2: 7,
  stage3: 14,
  lost: 21,
  // The two eyes of each stage: x, y, width and height in pixels of the sprite.
  eyes: [
    [
      [83, 40, 8, 4],
      [105, 41, 8, 4],
    ],
    [
      [83, 40, 8, 4],
      [106, 41, 8, 4],
    ],
    [
      [83, 40, 8, 5],
      [105, 40, 8, 5],
    ],
  ],
} as const;
const FINALE_ART = ['boss-1', 'boss-2', 'boss-3'].map((slug): Sprite => {
  const rows = BOSS_ART[slug] ?? [];
  const p = new Pen(rows.length, rows.length);
  p.rows(0, 0, rows, BOSS_INK);
  return p.done();
});

const noise = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// The Claude Code mascot, as it is drawn in the terminal: each character of that art is two pixels wide here.
const CRITTER = ((): Sprite => {
  const art = [
    '...111111111111...',
    '...11e111111e11...',
    '.1111111111111111.',
    '...111111111111...',
    '....1.1....1.1....',
  ];
  const p = new Pen(18, 10);
  art.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== '.') p.box(x, y * 2, 1, 2, cell === 'e' ? C.ink : C.warning.deep);
    });
  });
  return p.done();
})();

// The mascot shows up now and then: it slides in from an edge, looks on for a moment, and leaves.
function drawCritter(t: number): void {
  const every = 8;
  const stay = 3.4;
  const visit = Math.floor(t / every);
  const at = t % every;
  if (at > stay) return;
  const scale = 3;
  const w = CRITTER.w * scale;
  const h = CRITTER.h * scale;
  const slide = Math.min(1, at / 0.35, (stay - at) / 0.35);
  const ease = slide * slide * (3 - 2 * slide);
  const edge = Math.floor(noise(visit, 4) * 3);
  const along = noise(visit, 5);
  const bob = Math.round(Math.sin(t * 9) * 1.5);
  const [sheet] = bake(CRITTER);
  let x = 0;
  let y = 0;
  if (edge === 0) {
    x = Math.round(20 + along * (W - 40 - w));
    y = Math.round(H - (h + 4) * ease) + bob;
  } else if (edge === 1) {
    x = Math.round(-w + (w + 6) * ease);
    y = Math.round(50 + along * (H - 100 - h)) + bob;
  } else {
    x = Math.round(W - (w + 6) * ease);
    y = Math.round(50 + along * (H - 100 - h)) + bob;
  }
  ctx.drawImage(sheet, x, y, w, h);
}

function drawLasers(
  eyes: readonly (readonly [number, number, number, number])[],
  x: number,
  y: number,
  at: number,
): void {
  const sweep = Math.sin(at * Math.PI);
  const aim = W / 2 + Math.sin(at * Math.PI * 2) * 150;
  for (const [ex, ey, ew, eh] of eyes) {
    const fromX = x + ex + ew / 2;
    const fromY = y + ey + eh / 2;
    for (const [wide, color, alpha] of [
      [16, C.damage.deep, 0.5],
      [9, C.damage.base, 0.9],
      [3, C['text-strong'], 1],
    ] as const) {
      ctx.globalAlpha = alpha * (0.75 + 0.25 * noise(Math.floor(at * 40), wide));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(fromX - 1, fromY);
      ctx.lineTo(fromX + 1, fromY);
      ctx.lineTo(aim + wide * sweep, H);
      ctx.lineTo(aim - wide * sweep, H);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C['text-strong'];
    ctx.fillRect(Math.round(fromX) - 2, Math.round(fromY) - 2, 4, 4);
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? C.warning.light : C['text-strong'];
    const spark = noise(i, Math.floor(at * 30));
    ctx.fillRect(
      Math.round(aim + (spark - 0.5) * 60),
      H - 4 - Math.round(noise(i + 9, Math.floor(at * 30)) * 22),
      2,
      2,
    );
  }
}

// Honey runs down the screen from the top and covers the game, like the death screen of an old arcade game.
function drawHoney(at: number): void {
  const columns = 40;
  const wide = W / columns;
  for (let i = 0; i < columns; i++) {
    const speed = 0.22 + noise(i, 5) * 0.3;
    const drop = Math.min(H + 20, Math.max(0, at - noise(i, 6) * 1.6) * speed * 110);
    if (drop <= 0) continue;
    const x = Math.round(i * wide);
    const w = Math.ceil(wide) + 1;
    ctx.fillStyle = C.currency.deep;
    ctx.fillRect(x, 0, w, Math.round(drop));
    ctx.fillStyle = C.currency.base;
    ctx.fillRect(x, 0, w - 2, Math.round(drop) - 3);
    ctx.fillStyle = C.currency.light;
    ctx.fillRect(x + 2, 0, 2, Math.max(0, Math.round(drop) - 10));
    ctx.fillStyle = C.currency.base;
    for (let row = 0; row < 6; row++) {
      const half = Math.round((w / 2) * Math.sqrt(1 - (row / 6) ** 2));
      ctx.fillRect(x + Math.floor(w / 2) - half, Math.round(drop) + row - 3, half * 2, 1);
    }
  }
  if (at > 3.5) {
    const text = 'GAME OVER';
    const size = 5;
    const wide = textWidth(text) * size;
    ctx.fillStyle = C.currency.deep;
    ctx.fillRect((W - wide) / 2 - 14, 118, wide + 28, 104);
    ctx.fillStyle = C.currency.base;
    ctx.fillRect((W - wide) / 2 - 12, 120, wide + 24, 100);
    drawText(ctx, text, (W - wide) / 2, 134, C.ink, size, C.currency.deep);
    if (Math.floor(at * 2) % 2 === 0) drawTextCentered(ctx, 'HSIAWEN HULL WINS', W / 2, 196, C.ink, 2);
  }
}

// Every other loop the player wins: at the end of the fight he crumbles to dust, instead of the honey.
function finaleWon(t: number): boolean {
  return Math.floor(t / FINALE.loop) % 2 === 1;
}

function crumble(x: number, y: number, at: number): void {
  const sprite = FINALE_ART[2];
  if (!sprite) return;
  const [normal, white] = bake(sprite);
  const size = sprite.w;
  if (at < 0.4) {
    ctx.drawImage(Math.floor(at / 0.06) % 2 ? normal : white, x, y);
    return;
  }
  const fall = Math.min(1, (at - 0.4) / 2.6);
  for (let top = 0; top < size; top += 2) {
    for (let left = 0; left < size; left += 12) {
      const late = noise(left, top) * 0.6 + (1 - top / size) * 0.3;
      const go = Math.max(0, (fall - late) / (1 - late));
      if (go >= 1) continue;
      ctx.globalAlpha = 1 - go;
      ctx.drawImage(
        normal,
        left,
        top,
        12,
        2,
        x + left + Math.round((noise(top, left) - 0.5) * 30 * go),
        y + top + Math.round(go * go * 140),
        12,
        2,
      );
    }
  }
  ctx.globalAlpha = 1;
}

function finalBoss(x: number, y: number, t: number): void {
  const at = t % FINALE.loop;
  if (at >= FINALE.lost && finaleWon(t)) {
    crumble(x, y, at - FINALE.lost);
    return;
  }
  const stage = at < FINALE.stage2 ? 0 : at < FINALE.stage3 ? 1 : 2;
  const since = at - (stage === 0 ? 0 : stage === 1 ? FINALE.stage2 : FINALE.stage3);
  const sprite = FINALE_ART[stage];
  const earlier = FINALE_ART[Math.max(0, stage - 1)];
  if (!sprite || !earlier) return;
  const [normal, white] = bake(sprite);
  const [before] = bake(earlier);
  const size = sprite.w;
  const fought = Math.min(at, FINALE.lost) / FINALE.lost;
  const hp = Math.max(1, Math.round(FINALE.hp * (1 - fought * 0.97)));
  const breathe = Math.round(Math.sin(t * 2.2) * 1.2);
  const hitAt = (at % 2.3) - 1.6;
  const hit = at < FINALE.lost && hitAt > 0 && hitAt < 0.22;
  const shake = hit ? (Math.floor(at / 0.04) % 2 ? 2 : -2) : 0;
  const changing = stage > 0 && since < 1.1;

  if (changing) {
    const done = since / 1.1;
    const tick = Math.floor(at * 24);
    for (let row = 0; row < size; row += 2) {
      const newer = noise(row, tick) < done;
      const slip = Math.round((noise(row + 7, tick) - 0.5) * 18 * (1 - Math.abs(done - 0.5) * 2 + 0.2));
      const flash = noise(row + 3, tick) > 0.93;
      ctx.drawImage(flash ? white : newer ? normal : before, 0, row, size, 2, x + slip, y + row + breathe, size, 2);
    }
  } else {
    ctx.drawImage(hit && Math.floor(at / 0.06) % 2 === 0 ? white : normal, x + shake, y + breathe);
  }

  const eyes = FINALE.eyes[stage] ?? [];
  if (!changing && t % 3.4 < 0.15) {
    for (const [ex, ey, ew, eh] of eyes) {
      ctx.fillStyle = sprite.px[(ey - 2) * size + ex + Math.floor(ew / 2)] ?? C.ink;
      ctx.fillRect(x + ex + shake, y + ey + breathe, ew, eh);
      ctx.fillStyle = C.ink;
      ctx.fillRect(x + ex + shake, y + ey + breathe + eh - 1, ew, 1);
    }
  }
  if (stage === 2 && !changing) {
    const pulse = 0.25 + 0.2 * Math.sin(t * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = C.damage.light;
    for (const [ex, ey, ew, eh] of eyes) ctx.fillRect(x + ex - 2, y + ey + breathe - 2, ew + 4, eh + 4);
    ctx.globalAlpha = 1;
  }

  const firing = stage === 1 ? since - 3.2 : stage === 2 ? (since - 2) % 3 : -1;
  const lasers = stage === 1 ? eyes.slice(1) : eyes;
  if (!changing && firing > 0 && firing < 1.3 && at < FINALE.lost) {
    drawLasers(
      lasers.map(([ex, ey, ew, eh]) => [ex, ey + breathe, ew, eh] as const),
      x,
      y,
      firing / 1.3,
    );
  }

  const barW = size - 16;
  ctx.fillStyle = C.ink;
  ctx.fillRect(x + 7, CARD_TOP + 11, barW + 2, 8);
  ctx.fillStyle = stage === 0 ? C.health.base : stage === 1 ? C.warning.base : C.damage.base;
  ctx.fillRect(x + 8, CARD_TOP + 12, Math.round((barW * hp) / FINALE.hp), 6);
  drawText(ctx, `HP ${hp}  STAGE ${stage + 1}`, x + 8, CARD_TOP + 22, C['text-strong']);
}

const FINALE_PAGE: Page = {
  title: 'FINAL BOSS',
  subtitle: 'CCC SECURITY CENTER - SKETCH FOR TONY',
  field: C.field['wine-dark'],
  cast: [
    {
      sprite: FINALE_ART[0] ?? art('threat-labs'),
      scale: 1,
      name: FINALE.name,
      kind: 'SOC COMMANDER',
      hp: FINALE.hp,
      weak: 'STEALTH',
      resist: 'FLOOD, PHISH',
      moves: [
        'ALL-HANDS CALL: SHIELD 16',
        'PULL THE LOGS: DETECT 10',
        'LOCK EVERY ACCOUNT: DETECT 13',
        'ESCALATE TO P1: DETECT 16',
        'CONTAINMENT: DETECT 20',
      ],
      note: 'HE LOOKS NORMAL UNTIL YOU HURT HIM. AT TWO THIRDS HEALTH THE MACHINE SHOWS. AT ONE THIRD IT IS ALL THAT IS LEFT.',
    },
  ],
};
// The win screen, a proposal: the attacker wins, and it does not feel like winning. The city burns behind
// falling green code, and the screen counts what it cost. It plays in a 26 second loop.
const WIN_PAGE: Page = {
  title: 'WIN SCREEN',
  subtitle: 'YOU WIN, BUT AT WHAT COST - SKETCH',
  field: C.ink,
  cast: [],
};
const WIN_LOOP = 26;
const COST = [
  'POWER GRID ........ OFFLINE',
  'HOSPITAL RECORDS .. LEAKED',
  'PAYROLL ........... ENCRYPTED',
  'HOLIDAY PARTY ..... CANCELLED',
] as const;
const RAIN = '01ABCDEF0123456789XZ';
const WINDOW_STEP = 7;
const RAIN_COLUMN = 8;
const RAIN_ROW = 9;
const RAIN_TAIL = 13;
const PANEL_PAD = 12;

function mixWinColor(from: string, to: string, amount: number): string {
  const channel = (color: string, offset: number) => Number.parseInt(color.slice(offset, offset + 2), 16);
  const blend = (offset: number) => Math.round(channel(from, offset) * (1 - amount) + channel(to, offset) * amount);
  return `rgb(${blend(1)}, ${blend(3)}, ${blend(5)})`;
}

function drawSkyline(
  t: number,
  ground: number,
  seed: number,
  tall: number,
  color: string,
  lit: number,
  warm = false,
): void {
  let x = -6;
  for (let i = 0; x < W; i++) {
    const wide = 18 + Math.floor(noise(i, seed) * 18);
    const high = 30 + Math.floor(noise(i, seed + 1) * tall);
    const roof = ground - high;
    const style = Math.floor(noise(i, seed + 2) * 4);
    ctx.fillStyle = color;
    ctx.fillRect(x, roof + 5, wide, high - 5);
    if (style === 0) {
      ctx.fillRect(x + 2, roof, wide - 4, 5);
      ctx.fillRect(x + 4, roof - 5, wide - 8, 5);
    } else if (style === 1) {
      ctx.fillRect(x, roof + 2, wide, 3);
      ctx.fillRect(x + 3, roof, wide - 6, 2);
      ctx.fillRect(x + Math.floor(wide / 2), roof - 12, 2, 12);
      ctx.fillRect(x + Math.floor(wide / 2) - 2, roof - 12, 6, 1);
    } else if (style === 2) {
      ctx.fillRect(x, roof, wide, 5);
      ctx.fillRect(x + 2, roof - 3, 3, 3);
      ctx.fillRect(x + wide - 5, roof - 6, 3, 6);
    } else {
      ctx.fillRect(x, roof + 2, Math.floor(wide * 0.4), 3);
      ctx.fillRect(x + Math.floor(wide * 0.4), roof + 4, 5, 1);
      ctx.fillRect(x + wide - 8, roof, 8, 5);
      ctx.fillRect(x + wide - 5, roof - 3, 3, 3);
    }
    if (warm) {
      for (let row = Math.max(roof + 5, ground - 48); row < ground; row += 2) {
        const heat = (row - (ground - 48)) / 48;
        ctx.fillStyle = mixWinColor(color, heat < 0.65 ? C.damage.deep : C.warning.base, 0.2 + heat * 0.38);
        ctx.fillRect(x, row, wide, 2);
      }
    }
    for (let wy = roof + 11; wy < ground - 4; wy += WINDOW_STEP) {
      for (let wx = x + 4; wx < x + wide - 3; wx += WINDOW_STEP) {
        const key = wx * 7 + wy * 13;
        const dies = noise(key, seed + 3) * WIN_LOOP;
        if (noise(key, seed + 4) < lit && t < dies) {
          ctx.fillStyle = noise(key, Math.floor(t * 6)) > 0.06 ? C.currency.base : C.warning.base;
          ctx.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += wide + 1;
  }
}

function drawFireHalo(t: number, x: number, base: number, size: number): void {
  const pulse = 1 + 0.08 * Math.sin(t * 7 + x);
  for (const [reach, alpha] of [
    [2.5, 0.1],
    [1.8, 0.16],
    [1.15, 0.24],
  ] as const) {
    const radius = Math.round(size * reach * pulse);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = reach > 2 ? C.damage.base : reach > 1.5 ? C.warning.base : C.currency.base;
    for (let row = -radius; row <= radius; row += 3) {
      const half = Math.round(Math.sqrt(radius * radius - row * row));
      ctx.fillRect(x - half, base - size + row, half * 2, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFire(t: number, x: number, base: number, size: number): void {
  const flameHeight = size * 2;
  const slice = 3;
  const flicker = Math.floor(t * 9);
  for (let tongue = -1; tongue <= 1; tongue++) {
    const height = Math.round(flameHeight * (tongue === 0 ? 1 : 0.57 + noise(x + tongue, flicker) * 0.22));
    const center = x + tongue * Math.round(size * 0.35);
    for (let rise = 0; rise < height; rise += slice) {
      const taper = 1 - rise / height;
      const sway = Math.round(Math.sin(t * 7 + rise * 0.25 + tongue * 2) * (1 + rise / 12));
      const width = Math.max(1, Math.round(size * (tongue === 0 ? 0.52 : 0.3) * taper));
      const px = Math.round(center + sway);
      const py = base - rise - slice;
      ctx.fillStyle = C.damage.base;
      ctx.fillRect(px - width, py, width * 2, slice);
      if (taper > 0.22 && width > 2) {
        ctx.fillStyle = C.warning.base;
        ctx.fillRect(px - width + 2, py, (width - 2) * 2, slice);
      }
      if (taper > 0.58 && width > 5) {
        ctx.fillStyle = C.warning.light;
        ctx.fillRect(px - Math.floor(width / 3), py, Math.floor(width / 3) * 2, slice);
      }
    }
  }
  for (let spark = 0; spark < 3; spark++) {
    const rise = (t * (10 + spark * 3) + noise(spark, x) * flameHeight) % flameHeight;
    ctx.fillStyle = spark === 0 ? C.warning.light : C.damage.base;
    ctx.fillRect(Math.round(x + (noise(spark, Math.floor(t * 6)) - 0.5) * size), Math.round(base - rise), 2, 2);
  }
}

function drawCodeRain(t: number): void {
  for (let col = 0; col * RAIN_COLUMN < W; col++) {
    const speed = 7 + noise(col, 11) * 11;
    const head = Math.floor(t * speed + noise(col, 12) * 60) % 54;
    for (let k = 0; k < RAIN_TAIL; k++) {
      const row = head - k;
      if (row < 0 || row * RAIN_ROW > H) continue;
      const glyph = RAIN[Math.floor(noise(col * 31 + row, Math.floor(t * 5 + col)) * RAIN.length)] ?? '0';
      drawText(ctx, glyph, col * RAIN_COLUMN, row * RAIN_ROW, k === 0 ? C['text-strong'] : k < 4 ? P.lime : P.green);
    }
  }
}

function drawWin(now: number): void {
  const t = now % WIN_LOOP;
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, W, H);
  const pulse = 0.025 * Math.sin(t * 2);
  for (let y = 48; y < H; y++) {
    const color =
      y < 150
        ? mixWinColor(P.void, C.damage.deep, Math.min(1, (y - 48) / 102 + pulse))
        : y < 270
          ? mixWinColor(C.damage.deep, C.warning.base, Math.min(1, (y - 150) / 120 + pulse))
          : mixWinColor(C.warning.base, C.currency.base, Math.min(1, (y - 270) / 70 + pulse));
    ctx.fillStyle = color;
    ctx.fillRect(0, y, W, 1);
  }
  const far = [
    [60, 210, 22],
    [150, 250, 16],
    [215, 172, 28],
    [330, 226, 20],
    [455, 186, 30],
    [540, 248, 16],
    [590, 216, 24],
  ] as const;
  drawSkyline(t, 300, 40, 150, P.dusk, 0.45, true);
  for (const [x, base, size] of far) drawFireHalo(t, x, base, size);
  for (const [x, base, size] of far) drawFire(t, x, base, size);
  const near = [
    [110, 20],
    [290, 26],
    [410, 18],
    [530, 24],
  ] as const;
  drawSkyline(t, H, 70, 95, P.void, 0.18);
  for (const [x, size] of near) drawFireHalo(t + 3, x, H - 34, size);
  for (const [x, size] of near) drawFire(t + 3, x, H - 34, size);
  for (let i = 0; i < 70; i++) {
    const life = (t * (0.05 + noise(i, 21) * 0.09) + noise(i, 22)) % 1;
    ctx.fillStyle = i % 3 ? C.warning.base : C.currency.base;
    ctx.fillRect(Math.round(noise(i, 23) * W + Math.sin(t + i) * 10), Math.round(H - life * H), 2, 2);
  }
  drawCodeRain(t);

  const plate = (y: number, tall: number, contentWidth: number) => {
    const wide = Math.min(W - 16, Math.max(400, Math.ceil(contentWidth) + PANEL_PAD * 2));
    const left = Math.floor((W - wide) / 2);
    ctx.fillStyle = P.void;
    ctx.fillRect(left, y, wide, tall);
    ctx.fillStyle = P.green;
    ctx.fillRect(left, y, 2, tall);
    ctx.fillRect(left + wide - 2, y, 2, tall);
  };
  const typed = (text: string, from: number, rate = 22) => text.slice(0, Math.max(0, Math.floor((t - from) * rate)));
  if (t > 1.5 && t < 5) {
    plate(140, 30, textWidth('SECURITY CENTER DOWN', 2));
    drawTextCentered(ctx, typed('SECURITY CENTER DOWN', 1.5), W / 2, 144, P.lime, 2);
    drawTextCentered(ctx, typed('ACCESS GRANTED', 2.8), W / 2, 158, P.green);
  }
  if (t >= 5) {
    const sour = t > 9;
    const tick = Math.floor(t * 12);
    const slip = sour && noise(tick, 31) > 0.8 ? Math.round((noise(tick, 32) - 0.5) * 12) : 0;
    plate(28, 60, textWidth('YOU WIN', 6) + 12);
    drawTextCentered(
      ctx,
      'YOU WIN',
      W / 2 + slip,
      38,
      sour ? C.damage.base : P.lime,
      6,
      sour ? C.damage.deep : P.forest,
    );
  }
  if (t >= 9) {
    plate(90, 30, textWidth('BUT AT WHAT COST?', 3));
    drawTextCentered(ctx, typed('BUT AT WHAT COST?', 9, 14), W / 2, 96, C.warning.light, 3);
  }
  if (t >= 12) {
    const costWidth = Math.max(...COST.map((line) => textWidth(line, 2)));
    const left = Math.floor((W - costWidth) / 2);
    plate(122, 14 + COST.length * 18, costWidth);
    COST.forEach((line, i) => {
      const shown = typed(line, 12 + i * 1.3, 30);
      const split = line.lastIndexOf(' ') + 1;
      drawText(ctx, shown.slice(0, split), left, 130 + i * 18, P.mist, 2);
      if (shown.length > split) {
        drawText(
          ctx,
          shown.slice(split),
          left + textWidth(line.slice(0, split), 2) + 2,
          130 + i * 18,
          C.damage.base,
          2,
        );
      }
    });
  }
  if (t >= 18.5) {
    plate(
      210,
      50,
      Math.max(textWidth('THREAT ACTORS NEVER REALLY WIN.', 2), textWidth('WAKE UP AND GO PATCH SOMETHING', 2)),
    );
    drawTextCentered(ctx, typed('THREAT ACTORS NEVER REALLY WIN.', 18.5), W / 2, 218, C['text-strong'], 2);
    if (t > 20.5 && Math.floor(t * 2) % 2 === 0) {
      drawTextCentered(ctx, 'WAKE UP AND GO PATCH SOMETHING', W / 2, 240, P.lime, 2);
    }
  }
}

const ALL_PAGES: readonly Page[] = [...PAGES, FINALE_PAGE, WIN_PAGE];

const found = document.querySelector<HTMLCanvasElement>('#sheet');
if (!found) throw new Error('#sheet canvas missing');
const canvas: HTMLCanvasElement = found;
const context = canvas.getContext('2d');
if (!context) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = context;
const pageNumber = Number(new URLSearchParams(location.search).get('page') ?? '1');
const page = ALL_PAGES[Math.min(Math.max(pageNumber, 1), ALL_PAGES.length) - 1] ?? ALL_PAGES[0];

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

// Simple animations, all made by moving the one sprite of an enemy: an idle motion for its kind, a lunge
// for its attack, and a white flash with a shake when it is hit. Add ?anim=0 to the address for a still.
type Motion = 'bob' | 'hover' | 'sway' | 'hum' | 'hop' | 'breathe';
const MOTION: Readonly<Record<string, Motion>> = {
  'MX ROUTER': 'hum',
  'EX SWITCH': 'hum',
  'JUNOS RAT': 'hop',
  'MIST AP': 'hum',
  'MIST MOTH': 'hover',
  'PTX DISH': 'hum',
  'QFX CRAWLER': 'sway',
  'SESSION SMART': 'hum',
  'THREAT LABS': 'breathe',
  FORTIGATE: 'hum',
  FORTIBAT: 'hover',
  FORTIWEB: 'hum',
  FORTIBEETLE: 'bob',
  FORTISANDBOX: 'hum',
  FORTICRAB: 'bob',
  FORTIANALYZER: 'hum',
  FORTIWORM: 'sway',
  'FORTIGUARD LABS': 'breathe',
  'SENTINEL AGENT': 'hum',
  'SENTINEL FROG': 'hop',
  RANGER: 'hum',
  'RANGER HERON': 'bob',
  STORYLINE: 'hum',
  'STORYLINE EEL': 'sway',
  'PURPLE AI': 'hover',
  'PURPLE GATOR': 'bob',
  SENTINELLABS: 'hover',
  OVERWATCH: 'hover',
};
// A face that moves: the eyes to shut for a blink, and the two rows of teeth that meet for a bite.
// Each box is x, y, width and height in pixels of the sprite.
interface Face {
  eyes: readonly (readonly [number, number, number, number])[];
  lid: string;
  slit: string;
  jaw?: {
    upper: readonly [number, number, number, number];
    lower: readonly [number, number, number, number];
    throat: readonly [number, number, number, number];
  };
  // A scan beam: its tip, then the row and the half width of its foot.
  scan?: { tip: readonly [number, number]; foot: number; half: number };
  // Parts that shake in short bursts, such as cables.
  loose?: readonly (readonly [number, number, number, number])[];
}
const FACE: Readonly<Record<string, Face>> = {
  'THREAT LABS': {
    eyes: [
      [58, 29, 24, 11],
      [110, 29, 24, 11],
    ],
    lid: P.night,
    slit: C.health.deep,
    loose: [
      [0, 62, 46, 98],
      [146, 62, 46, 98],
    ],
  },
  'FORTIGUARD LABS': {
    eyes: [
      [27, 74, 22, 12],
      [139, 74, 22, 12],
    ],
    lid: C.ink,
    slit: C.damage.deep,
    jaw: {
      upper: [68, 126, 58, 16],
      lower: [68, 160, 58, 14],
      throat: [68, 140, 58, 22],
    },
  },
  SENTINELLABS: {
    eyes: [[71, 61, 51, 39]],
    lid: P.plum,
    slit: C.ink,
    scan: { tip: [96, 126], foot: 178, half: 44 },
  },
};

function drawFace(face: Face, sheet: HTMLCanvasElement, x: number, y: number, scale: number, t: number): void {
  const oval = (bx: number, by: number, bw: number, bh: number, color: string) => {
    ctx.fillStyle = color;
    for (let row = 0; row < bh; row++) {
      const half = (bw / 2) * Math.sqrt(Math.max(0, 1 - ((row + 0.5 - bh / 2) / (bh / 2)) ** 2));
      const from = Math.round(bx + bw / 2 - half);
      ctx.fillRect(x + from * scale, y + (by + row) * scale, Math.round(half * 2) * scale, scale);
    }
  };
  const bite = t % 2.6;
  const shut = bite < 0.6 ? Math.abs(Math.sin((bite / 0.6) * Math.PI * 2)) : 0;
  if (face.jaw && shut > 0) {
    const [ux, uy, uw, uh] = face.jaw.upper;
    const [tx, ty, tw, th] = face.jaw.throat;
    oval(ux + 1, uy + 1, uw - 2, uh * 2, C.damage.deep);
    ctx.fillStyle = C.damage.deep;
    ctx.fillRect(x + tx * scale, y + ty * scale, tw * scale, th * scale);
    const down = Math.round(shut * uh * 0.35);
    ctx.drawImage(
      sheet,
      ux + 2,
      uy,
      uw - 4,
      uh,
      x + (ux + 2) * scale,
      y + (uy + down) * scale,
      (uw - 4) * scale,
      uh * scale,
    );
    const [lx, ly, lw, lh] = face.jaw.lower;
    const up = Math.round(shut * lh * 0.6);
    ctx.drawImage(sheet, lx, ly, lw, lh, x + lx * scale, y + (ly - up) * scale, lw * scale, lh * scale);
  }
  const rattle = t % 3;
  if (face.loose && rattle < 0.55) {
    const step = Math.floor(rattle / 0.06);
    const middle = sheet.width / 2;
    ctx.fillStyle = page?.field ?? WASTES.mossDark;
    for (const [bx, by, bw, bh] of face.loose) {
      ctx.fillRect(x + bx * scale, y + (by - 4) * scale, bw * scale, (bh + 8) * scale);
    }
    for (const [bx, by, bw, bh] of face.loose) {
      const root = bx < middle ? bx + bw : bx;
      for (let col = bx; col < bx + bw; col++) {
        const reach = Math.abs(col - root) / bw;
        const lift = Math.round(Math.sin(step * 2.1 + reach * 4) * 4 * reach);
        ctx.drawImage(sheet, col, by, 1, bh, x + col * scale, y + (by + lift) * scale, scale, bh * scale);
      }
    }
  }
  if (face.scan) {
    const sweep = (t % 4) / 1.4;
    if (sweep < 1) {
      const [tipX, tipY] = face.scan.tip;
      const row = Math.round(tipY + (face.scan.foot - tipY) * sweep);
      const half = Math.round(face.scan.half * sweep);
      ctx.fillStyle = C.health.light;
      ctx.globalAlpha = 0.28;
      for (let r = tipY; r < row; r++) {
        const w = Math.round((face.scan.half * (r - tipY)) / (face.scan.foot - tipY));
        ctx.fillRect(x + (tipX - w) * scale, y + r * scale, w * 2 * scale, scale);
      }
      ctx.globalAlpha = 1;
      ctx.fillRect(x + (tipX - half) * scale, y + row * scale, half * 2 * scale, 2 * scale);
      ctx.fillStyle = C['text-strong'];
      ctx.fillRect(x + (tipX - half + 2) * scale, y + row * scale, Math.max(0, half * 2 - 4) * scale, scale);
    }
  }
  if (t % 3.2 < 0.18) {
    for (const [ex, ey, ew, eh] of face.eyes) {
      oval(ex, ey, ew, eh, face.lid);
      ctx.fillStyle = face.slit;
      ctx.fillRect(x + (ex + 4) * scale, y + (ey + eh / 2) * scale, (ew - 8) * scale, scale);
    }
  }
}

const ANIMATE = typeof requestAnimationFrame === 'function' && new URLSearchParams(location.search).get('anim') !== '0';
const CYCLE = 8;
// The defeat: from this time in the loop the enemy falls, for DEFEAT_FOR seconds, then it is back.
const DEFEAT_FROM = 6;
const DEFEAT_FOR = 1.8;
type Defeat = 'power-down' | 'flee' | 'break-apart';

// Machines power down, creatures run away, and mini bosses and the mechs of level 4 break apart.
function defeatOf(entry: Entry): Defeat {
  if (entry.kind.includes('MINI BOSS') || page?.title.startsWith('LEVEL 4')) return 'break-apart';
  return entry.kind.includes('CREATURE') ? 'flee' : 'power-down';
}

function drawSparks(cx: number, cy: number, reach: number, at: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = noise(i, 41) * Math.PI * 2;
    const far = reach * at * (0.5 + noise(i, 42) * 0.5);
    ctx.globalAlpha = Math.max(0, 1 - at);
    ctx.fillStyle = i % 3 ? C.currency.base : C['text-strong'];
    ctx.fillRect(Math.round(cx + Math.cos(angle) * far), Math.round(cy + Math.sin(angle) * far), 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawDefeat(
  kind: Defeat,
  sheets: readonly HTMLCanvasElement[],
  sprite: Sprite,
  x: number,
  y: number,
  scale: number,
  at: number,
): void {
  const [normal, white, , dark] = sheets;
  if (!normal || !white || !dark) return;
  const w = sprite.w * scale;
  const h = sprite.h * scale;
  const unit = Math.max(1, Math.round(3 / scale)) * scale;
  if (kind === 'power-down') {
    if (at < 0.6) {
      const flicker = Math.floor(at / 0.05) % 2 === 0;
      ctx.drawImage(flicker ? white : normal, x + (flicker ? unit : 0), y, w, h);
      drawSparks(x + w * noise(Math.floor(at * 10), 7), y + h * 0.4, w * 0.4, (at % 0.2) / 0.2, 8);
      return;
    }
    const off = Math.min(1, (at - 0.6) / 0.8);
    ctx.drawImage(normal, x, y + Math.round(off * 2 * unit), w, h);
    ctx.globalAlpha = 0.82 * off;
    ctx.drawImage(dark, x, y + Math.round(off * 2 * unit), w, h);
    for (let puff = 0; puff < 3; puff++) {
      const rise = ((at - 0.6) * 0.8 + puff / 3) % 1;
      const size = Math.round((3 + rise * 7) * unit * 0.5);
      ctx.globalAlpha = 0.45 * (1 - rise) * off;
      ctx.fillStyle = C.line;
      ctx.fillRect(Math.round(x + w * (0.35 + puff * 0.15) - size / 2), Math.round(y - rise * h * 0.5), size, size);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (kind === 'flee') {
    if (at < 0.25) {
      ctx.drawImage(Math.floor(at / 0.06) % 2 === 0 ? white : normal, x, y, w, h);
      return;
    }
    const run = (at - 0.25) / (DEFEAT_FOR - 0.25);
    const away = noise(Math.floor(x), 3) > 0.5 ? 1 : -1;
    const hop = Math.round(Math.abs(Math.sin(run * Math.PI * 5)) * 3 * unit);
    ctx.globalAlpha = Math.max(0, 1 - run);
    ctx.drawImage(normal, Math.round(x + away * run * (w + 40)), y - hop, w, h);
    ctx.globalAlpha = 1;
    return;
  }
  if (at < 0.2) {
    ctx.drawImage(white, x, y, w, h);
    drawSparks(x + w / 2, y + h / 2, w * 0.7, at / 0.2, 24);
    return;
  }
  const fall = (at - 0.2) / (DEFEAT_FOR - 0.2);
  const band = Math.max(4, Math.round(sprite.h / 12));
  for (let top = 0, piece = 0; top < sprite.h; top += band, piece++) {
    const drift = (noise(piece, 51) - 0.5) * w * 0.5 * fall;
    const drop = fall * fall * h * (0.4 + noise(piece, 52) * 0.6);
    ctx.globalAlpha = Math.max(0, 1 - fall * 1.1);
    const rows = Math.min(band, sprite.h - top);
    ctx.drawImage(
      normal,
      0,
      top,
      sprite.w,
      rows,
      Math.round(x + drift),
      Math.round(y + top * scale + drop),
      w,
      rows * scale,
    );
  }
  ctx.globalAlpha = 1;
  drawSparks(x + w / 2, y + h / 2, w * 0.9, Math.min(1, fall * 1.5), 30);
}
const baked = new Map<Sprite, readonly [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement]>();

function bake(sprite: Sprite): readonly [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] {
  const done = baked.get(sprite);
  if (done) return done;
  const make = (tint: string | null): HTMLCanvasElement => {
    const sheet = document.createElement('canvas');
    sheet.width = sprite.w;
    sheet.height = sprite.h;
    const pen = sheet.getContext('2d');
    if (!pen) throw new Error('2D canvas unavailable');
    if (tint) {
      const all = sprite.px.map((c) => (c ? tint : null));
      drawSprite(pen, { ...sprite, px: all }, 0, 0, 1);
    } else {
      drawSprite(pen, sprite, 0, 0, 1);
    }
    return sheet;
  };
  const pair = [make(null), make(C['text-strong']), make(C.damage.base), make(C.ink)] as const;
  baked.set(sprite, pair);
  return pair;
}

// The stoop of OverWatch: it rises and charges, dives at the player with red afterimages, strikes with
// three talon slashes, then pulls back up. The numbers are seconds into the move.
const STOOP = { name: 'OVERWATCH', from: 1.4, core: [64, 94], eye: [37, 80] } as const;

function stoop(sheets: readonly HTMLCanvasElement[], x: number, y: number, scale: number, at: number): boolean {
  const [normal, white, red] = sheets;
  if (!normal || !white || !red || at < 0 || at > 2.1) return false;
  const size = normal.width * scale;
  const ease = (v: number) => v * v * (3 - 2 * v);
  const pose = (time: number): readonly [number, number] => {
    if (time < 0.9) return [1, -10 * ease(time / 0.9)];
    if (time < 1.15) return [1 + 0.42 * ((time - 0.9) / 0.25), -10 + 26 * ease((time - 0.9) / 0.25)];
    if (time < 1.5) return [1.42, 16];
    const back = ease((time - 1.5) / 0.6);
    return [1.42 - 0.42 * back, 16 - 16 * back];
  };
  const place = (sheet: HTMLCanvasElement, time: number, dx: number) => {
    const [grow, drop] = pose(time);
    const side = size * grow;
    ctx.drawImage(
      sheet,
      Math.round(x + (size - side) / 2 + dx),
      Math.round(y + (size - side) / 2 + drop * scale),
      side,
      side,
    );
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 4, CARD_TOP + 4, size + 8, CARD_H - 8);
  ctx.clip();
  if (at >= 0.9 && at < 1.5) {
    for (const [lag, fade] of [
      [0.21, 0.18],
      [0.14, 0.3],
      [0.07, 0.45],
    ] as const) {
      ctx.globalAlpha = fade;
      place(red, Math.max(0.9, Math.min(at, 1.15) - lag), 0);
    }
    ctx.globalAlpha = 1;
  }
  const striking = at >= 1.15 && at < 1.5;
  const shake = striking ? (Math.floor(at / 0.04) % 2 ? 3 : -3) * scale : 0;
  place(striking && Math.floor(at / 0.06) % 2 === 0 ? white : normal, at, shake);
  if (at < 0.9) {
    const [, drop] = pose(at);
    const pulse = 0.45 + 0.3 * Math.sin(at * 30);
    for (const [gx, gy, reach] of [
      [STOOP.core[0], STOOP.core[1], 6 + 18 * (at / 0.9)],
      [STOOP.eye[0], STOOP.eye[1], 3 + 8 * (at / 0.9)],
    ] as const) {
      for (const [part, color, glow] of [
        [1, C.damage.base, pulse * 0.6],
        [0.6, C.damage.light, pulse],
        [0.3, C['text-strong'], 0.9],
      ] as const) {
        ctx.globalAlpha = glow;
        ctx.fillStyle = color;
        const r = Math.round(reach * part);
        for (let row = -r; row <= r; row++) {
          const half = Math.round(Math.sqrt(r * r - row * row));
          ctx.fillRect(x + (gx - half) * scale, y + (gy + row + drop) * scale, half * 2 * scale, scale);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  if (striking) {
    const cut = (at - 1.15) / 0.35;
    ctx.globalAlpha = 1 - cut * 0.7;
    for (const lane of [-1, 0, 1]) {
      const long = Math.round(Math.min(1, cut * 3) * 60);
      for (let i = 0; i < long; i++) {
        const sx = x + size * 0.78 + lane * 26 * scale - i * 2 * scale;
        const sy = y + size * 0.12 + lane * 8 * scale + i * 2.4 * scale;
        const wide = (3 + Math.round(4 * Math.sin((i / 60) * Math.PI))) * scale;
        ctx.fillStyle = C.damage.base;
        ctx.fillRect(Math.round(sx) - scale, Math.round(sy), wide + 2 * scale, 3 * scale);
        ctx.fillStyle = C['text-strong'];
        ctx.fillRect(Math.round(sx), Math.round(sy), wide, 2 * scale);
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return true;
}

function drawEnemy(entry: Entry, x: number, y: number, scale: number, t: number): void {
  const { sprite } = entry;
  if (!ANIMATE) {
    drawSprite(ctx, sprite, x, y, scale);
    return;
  }
  const sheets = bake(sprite);
  const [normal, white] = sheets;
  if (entry.name === FINALE.name) {
    finalBoss(x, y, t);
    return;
  }
  const fallen = (t % CYCLE) - DEFEAT_FROM;
  if (fallen >= 0) {
    if (fallen < DEFEAT_FOR) drawDefeat(defeatOf(entry), sheets, sprite, x, y, scale, fallen);
    return;
  }
  if (entry.name === STOOP.name && stoop(sheets, x, y, scale, (t % CYCLE) - STOOP.from)) return;
  const unit = Math.max(1, Math.round(3 / scale)) * scale;
  const motion = MOTION[entry.name] ?? 'breathe';
  const phase = t % CYCLE;
  let dx = 0;
  let dy = 0;
  let wave = 0;
  let flash = false;
  if (phase > 4 && phase < 4.4) {
    dy = Math.round(Math.sin(((phase - 4) / 0.4) * Math.PI) * 4) * unit;
  } else if (phase > 5 && phase < 5.4) {
    flash = Math.floor((phase - 5) / 0.07) % 2 === 0;
    dx = (Math.floor((phase - 5) / 0.05) % 2 ? 1 : -1) * unit;
  } else if (motion === 'bob') {
    dy = Math.round(Math.sin(t * 5)) * unit * 0.5;
  } else if (motion === 'breathe') {
    dy = Math.round(Math.sin(t * 2.4) * 0.6) * unit;
  } else if (motion === 'hover') {
    dy = Math.round(Math.sin(t * 3) * 2) * unit;
  } else if (motion === 'hop') {
    const hop = (t % 1.6) / 0.5;
    dy = hop < 1 ? -Math.round(Math.sin(hop * Math.PI) * 4) * unit : 0;
  } else if (motion === 'hum') {
    dx = t % 1.8 < 0.25 && Math.floor(t / 0.06) % 2 ? unit : 0;
  } else {
    wave = unit;
  }
  const sheet = flash ? white : normal;
  if (!wave) {
    ctx.drawImage(sheet, Math.round(x + dx), Math.round(y + dy), sprite.w * scale, sprite.h * scale);
    const face = FACE[entry.name];
    if (face) drawFace(face, sheet, Math.round(x + dx), Math.round(y + dy), scale, t);
    return;
  }
  for (let row = 0; row < sprite.h; row++) {
    const lean = 1 - row / sprite.h;
    const shift = Math.round(Math.sin(t * 3 + row / (sprite.h / 6)) * 1.5 * lean) * wave;
    ctx.drawImage(sheet, 0, row, sprite.w, 1, Math.round(x + shift), y + row * scale, sprite.w * scale, scale);
  }
}

let clock = 0;
let slot = 0;

function card(entry: Entry, x: number, width: number): void {
  slot += 0.7;
  panel(x, CARD_TOP, width, CARD_H);
  const scale = entry.scale ?? 3;
  const art = entry.sprite.w * scale;
  if (width >= 400) {
    ctx.fillStyle = page?.field ?? WASTES.mossDark;
    ctx.fillRect(x + 4, CARD_TOP + 4, art + 8, CARD_H - 8);
    drawEnemy(entry, x + 8, CARD_TOP + (CARD_H - art) / 2, scale, clock + slot);
    details(entry, x + art + 12, CARD_TOP + 8, width - art - 14);
    return;
  }
  ctx.fillStyle = page?.field ?? WASTES.mossDark;
  ctx.fillRect(x + 4, CARD_TOP + 4, width - 8, ART_H);
  drawEnemy(entry, x + (width - art) / 2, CARD_TOP + 6, scale, clock + slot);
  details(entry, x, CARD_TOP + ART_H + 10, width);
}

function draw(): void {
  if (!page) return;
  slot = 0;
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  canvas.width = W * scale;
  canvas.height = H * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (page === WIN_PAGE) {
    drawWin(ANIMATE ? clock : 22);
    return;
  }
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
      if (ANIMATE && page === FINALE_PAGE) {
        const at = (clock + slot) % FINALE.loop;
        drawCritter(clock);
        if (at >= FINALE.lost && !finaleWon(clock + slot)) drawHoney(at - FINALE.lost);
      }
      return;
    }
    if (first) card(first, 10, 200);
    if (boss) card(boss, 220, 410);
  }
}

function tick(now: number): void {
  clock = now / 1000;
  draw();
  requestAnimationFrame(tick);
}

const frozen = new URLSearchParams(location.search).get('t');
if (frozen !== null) {
  clock = Number(frozen);
  draw();
} else if (ANIMATE) requestAnimationFrame(tick);
else draw();
window.addEventListener('resize', draw);
