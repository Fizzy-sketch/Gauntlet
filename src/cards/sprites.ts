// Character sprites: one per card, drawn from shaded shapes. Owner: Cameron (aqua).
// Each character is an original design based on what that adversary is known for.
// Sprites are 40x33 art pixels: the character sits on the left, a prop on the right.
import { CARD_ART, CARD_INK } from './card-pixels';
import { P } from './palette';
import { TROPHY_ART, TROPHY_INK } from './trophy-art';

export const SPRITE_W = 40;
export const SPRITE_H = 33;

export interface Sprite {
  w: number;
  h: number;
  px: readonly (string | null)[];
  /** Sprite pixels in one card pixel: 2 for the detailed art, which draws at half-pixel size. */
  res?: number;
  /** Where the foil Santa hat goes (top-left). */
  hat: { x: number; y: number };
}

/** Light, base and shade colors of one material. Light comes from the top-left. */
export type Tone = readonly [string, string, string];
export const tone = (light: string, base: string, shade: string): Tone => [light, base, shade];
export const flat = (c: string): Tone => [c, c, c];

// biome-ignore format: compact lookup table
const INK: Readonly<Record<string, string>> = {
  o: P.void, w: P.mist, p: P.pink, m: P.magenta, c: P.cyan, a: P.aqua, l: P.lilac,
  v: P.violet, n: P.navy, i: P.ice, s: P.steel, d: P.denim, g: P.grape,
  r: P.red, x: P.crimson, y: P.gold, h: P.lemon, A: P.amber, G: P.green, O: P.orange,
};

export class Pen {
  readonly px: (string | null)[];
  constructor(
    readonly w = SPRITE_W,
    readonly h = SPRITE_H,
  ) {
    this.px = new Array<string | null>(w * h).fill(null);
  }
  set(x: number, y: number, c: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px[y * this.w + x] = c;
  }
  box(x: number, y: number, w: number, h: number, c: string): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  /** Shaded ellipse. */
  ell(cx: number, cy: number, rx: number, ry: number, t: Tone): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const d = -(nx * 0.55) - ny * 0.75;
        this.set(x, y, d > 0.5 ? t[0] : d < -0.4 ? t[2] : t[1]);
      }
    }
  }
  /** Shaded triangle: lit on its left, shaded on its right. */
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, t: Tone): void {
    const edge = (x0: number, y0: number, x1: number, y1: number, x: number, y: number) =>
      (x - x0) * (y1 - y0) - (y - y0) * (x1 - x0);
    const mx = (ax + bx + cx) / 3;
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++) {
      for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
        const e1 = edge(ax, ay, bx, by, x, y);
        const e2 = edge(bx, by, cx, cy, x, y);
        const e3 = edge(cx, cy, ax, ay, x, y);
        if ((e1 >= 0 && e2 >= 0 && e3 >= 0) || (e1 <= 0 && e2 <= 0 && e3 <= 0))
          this.set(x, y, x < mx - 1 ? t[0] : x > mx + 1 ? t[2] : t[1]);
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) this.set(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, c);
  }
  /** Ellipse outline, optionally rotated, between two angles. */
  ring(cx: number, cy: number, rx: number, ry: number, c: string, rot = 0, from = 0, to = Math.PI * 2): void {
    for (let i = 0; i <= 96; i++) {
      const a = from + ((to - from) * i) / 96;
      const x = rx * Math.cos(a);
      const y = ry * Math.sin(a);
      this.set(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot), c);
    }
  }
  /** Stamps a small hand-drawn detail. Letters are looked up in INK. */
  rows(x: number, y: number, rows: readonly string[], ink: Readonly<Record<string, string>> = INK): void {
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const c = ink[row[rx] ?? '.'];
        if (c) this.set(x + rx, y + ry, c);
      }
    });
  }
  /** Dark outline around everything drawn so far. */
  outline(c: string = P.void): void {
    const src = this.px.slice();
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? null : src[y * this.w + x]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x]) continue;
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) this.px[y * this.w + x] = c;
      }
    }
  }
  done(hat = { x: 8, y: 0 }): Sprite {
    return { w: this.w, h: this.h, px: this.px, hat };
  }
}

// ---------- Props (drawn on the right side of the sprite) ----------
const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.xxxxx.', '..xxx..', '...x...'];
const KEY = ['.yyy.', 'y...y', 'y...y', '.yyy.', '..y..', '..y..', '..yy.', '..y..', '..yy.'];
const COIN = ['.yyyy.', 'yyhyyA', 'yyhyyA', 'yyhyyA', 'yyyyyA', '.AAAA.'];
const PAY_CARD = ['iiiiiiiii', 'nnnnnnnnn', 'iiiiiiiii', 'iwwwiiipi', 'iiiiiiiii'];
const STAR = ['.w.', 'www', '.w.'];
const PHONE = ['ddddd', 'dcccd', 'dcacd', 'dcccd', 'dcccd', 'dcccd', 'ddwdd'];
const PADLOCK = ['..www..', '.w...w.', '.w...w.', 'ccccccc', 'ccccccc', 'cccoccc', 'cccoccc', 'ccccccc'];
const BADGE = ['..y..', '.yyy.', 'yyyyy', '.yyy.', 'y...y'];
const BOLT = ['...yy', '..yy.', '.yy..', 'yyyyy', '..yy.', '.yy..', 'yy...', 'y....'];
const MUG = ['.wwww..', '.wwwwww', '.wwww.w', '.wwwwww', '.llll..'];
const LAPTOP = ['.ddddddd.', '.dcccccd.', '.dcaccad.', '.dcccccd.', 'lllllllll'];
const LETTER = ['wwwwwwwww', 'wlwwwwwlw', 'wwlwwwlww', 'wwwlmlwww', 'wwwwmwwww', 'wwwwwwwww'];
const PYLON = ['..c..', '.ccc.', '..c..', '.c.c.', 'ccccc', '.c.c.', 'c...c', 'ccccc', 'c...c'];
const DROP = ['.i.', 'iai', 'iai', '.i.'];
const HORN = ['r....', 'rr..w', 'rrrrw', 'rrrrw', 'rr..w', 'r....'];
const BABY = ['l.l', '.v.', 'l.l'];
const SKULL_MARK = ['wwwww', 'wowow', 'wwwww', '.www.', '.w.w.'];

const GAMEPAD = ['.ddddddd.', 'ddwdddpdd', 'dwwwdpdpd', 'ddwdddpdd', 'dd.....dd'];
const BANK = ['....w....', '..wwwww..', 'wwwwwwwww', '.w.w.w.w.', '.w.w.w.w.', '.w.w.w.w.', 'wwwwwwwww'];
const MOON = ['..www.', '.ww...', 'ww....', 'ww....', 'ww....', '.ww...', '..www.'];
const CASE = ['..ddd..', '.d...d.', 'ddddddd', 'dddwddd', 'ddddddd', 'ddddddd'];
const NOTEPAD = ['wwwwww', 'wllllw', 'wwwwww', 'wllllw', 'wwwwww', 'wllw.w', 'wwwwww'];
const SACK = ['..ll..', '.wwww.', 'wwwwww', 'wwcwww', 'wwwwww', '.wwww.'];
const CHIP = [
  '..s.s.s..',
  '.ddddddd.',
  'sdnnnnnds',
  '.dnnnnnd.',
  'sdnnynnds',
  '.dnnnnnd.',
  'sdnnnnnds',
  '.ddddddd.',
  '..s.s.s..',
];
const DUCK = ['..GGG...', '.GGoGyy.', '..GGG...', '..www...', 'A.AAAAA.', 'AAAAAAAA', '.AAAAAA.', 'cccccccc'];
const DISH = [
  'l......p.',
  'wl....s..',
  'wwl..s...',
  'wwwls....',
  'wwwwl....',
  '.wwwwll..',
  '..wwwwwl.',
  '...ss....',
  '..ssss...',
];

// ---------- Shared body parts ----------
function shoulders(p: Pen, t: Tone): void {
  p.ell(15.5, 34, 13, 8, t);
}

function bear(p: Pen, fur: Tone, muzzle: Tone): void {
  p.ell(8, 8, 3.5, 3.5, fur);
  p.ell(23, 8, 3.5, 3.5, fur);
  p.ell(8, 8, 1.5, 1.5, muzzle);
  p.ell(23, 8, 1.5, 1.5, muzzle);
  p.ell(15.5, 17, 10, 9, fur);
  p.ell(15.5, 21, 4.5, 3.5, muzzle);
  p.box(14, 19, 4, 2, P.void);
  p.box(15, 21, 2, 1, P.void);
  p.box(14, 22, 4, 1, P.void);
}

function dotEyes(p: Pen, y: number): void {
  p.box(11, y, 2, 2, P.void);
  p.box(19, y, 2, 2, P.void);
  p.set(11, y, P.mist);
  p.set(19, y, P.mist);
}

function panda(p: Pen): void {
  const white = tone(P.mist, P.mist, P.lilac);
  const black = tone(P.iris, P.navy, P.deep);
  p.ell(7.5, 8, 3.5, 3.5, black);
  p.ell(23.5, 8, 3.5, 3.5, black);
  p.ell(15.5, 17, 10.5, 9, white);
  p.ell(11.5, 16, 2.6, 3, black);
  p.ell(19.5, 16, 2.6, 3, black);
  p.box(11, 15, 2, 2, P.mist);
  p.box(19, 15, 2, 2, P.mist);
  p.set(12, 16, P.void);
  p.set(19, 16, P.void);
  p.box(14, 20, 4, 2, P.navy);
  p.box(15, 22, 2, 1, P.navy);
}

function kitten(p: Pen, fur: Tone, eye: string): void {
  const inner = flat(P.lilac);
  p.tri(5, 3, 6, 14, 13, 9, fur);
  p.tri(26, 3, 25, 14, 18, 9, fur);
  p.tri(7, 6, 8, 11, 11, 9, inner);
  p.tri(24, 6, 23, 11, 20, 9, inner);
  p.ell(15.5, 18, 10.5, 8.5, fur);
  p.box(10, 16, 3, 3, eye);
  p.box(19, 16, 3, 3, eye);
  p.box(11, 16, 1, 3, P.void);
  p.box(20, 16, 1, 3, P.void);
  p.box(15, 20, 2, 1, P.mist);
  p.box(15, 21, 2, 1, P.void);
  p.set(14, 22, P.void);
  p.set(17, 22, P.void);
}

function whiskers(p: Pen): void {
  p.line(3, 19, 8, 20, P.mist);
  p.line(3, 23, 8, 22, P.mist);
  p.line(28, 19, 23, 20, P.mist);
  p.line(28, 23, 23, 22, P.mist);
}

function jackal(p: Pen, fur: Tone): void {
  const inner = flat(P.orchid);
  p.tri(6, 0, 5, 13, 12, 9, fur);
  p.tri(25, 0, 26, 13, 19, 9, fur);
  p.tri(7, 4, 7, 10, 10, 8, inner);
  p.tri(24, 4, 24, 10, 21, 8, inner);
  p.ell(15.5, 15, 8.5, 7, fur);
  p.ell(15.5, 21, 4.5, 5.5, tone(P.mist, P.ice, P.steel));
  p.box(14, 24, 4, 2, P.void);
  p.box(10, 13, 3, 2, P.pink);
  p.box(19, 13, 3, 2, P.pink);
  p.set(12, 14, P.void);
  p.set(19, 14, P.void);
}

/** Winged horse, head in profile facing left. */
function chollima(p: Pen, coat: Tone, mane: Tone): void {
  p.ell(26, 20, 5, 9, tone(P.mist, P.ice, P.steel)); // wing
  p.ell(19, 27, 6.5, 10, coat); // neck
  for (let i = 0; i < 5; i++) p.ell(21.5 + i * 0.8, 8 + i * 4, 2.5, 3, mane);
  p.ell(14, 12, 6.5, 5.5, coat); // head
  p.ell(8, 16, 4.5, 3.5, coat); // muzzle
  p.tri(15, 2, 14, 9, 19, 8, coat); // ear
  p.box(13, 11, 2, 2, P.void);
  p.set(13, 11, P.mist);
  p.set(5, 15, P.void);
  p.box(5, 18, 4, 1, P.void);
}

function feathers(p: Pen): void {
  p.line(24, 15, 28, 22, P.steel);
  p.line(26, 14, 30, 21, P.steel);
  p.line(24, 21, 28, 27, P.steel);
}

const LEGS: readonly (readonly number[])[] = [
  [11, 12, 6, 5, 3, 9],
  [10, 15, 3, 12, 1, 18],
  [9, 19, 2, 20, 1, 27],
  [10, 24, 4, 27, 3, 32],
];

function spider(p: Pen, head: Tone, abdomen: Tone, leg: string, eye: string = P.pink): void {
  for (const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] of LEGS) {
    p.line(a, b, c, d, leg);
    p.line(c, d, e, f, leg);
    p.line(31 - a, b, 31 - c, d, leg);
    p.line(31 - c, d, 31 - e, f, leg);
  }
  p.ell(15.5, 23, 8, 7.5, abdomen);
  p.ell(15.5, 12, 6.5, 5.5, head);
  p.box(12, 11, 2, 2, eye);
  p.box(18, 11, 2, 2, eye);
  p.set(11, 9, eye);
  p.set(20, 9, eye);
  p.set(14, 9, eye);
  p.set(17, 9, eye);
  p.box(14, 16, 1, 2, P.mist);
  p.box(17, 16, 1, 2, P.mist);
}

function skull(p: Pen, bone: Tone, glow: string): void {
  p.ell(15.5, 16, 9, 8, bone);
  p.box(11, 22, 10, 5, bone[1]);
  p.box(11, 26, 10, 1, bone[2]);
  for (const x of [13, 15, 17, 19]) p.box(x, 24, 1, 3, P.navy);
  p.ell(11.5, 16, 2.5, 2.5, flat(P.void));
  p.ell(19.5, 16, 2.5, 2.5, flat(P.void));
  p.box(11, 16, 2, 2, glow);
  p.box(19, 16, 2, 2, glow);
  p.box(15, 20, 2, 1, P.void);
  p.set(15, 19, P.void);
}

/** The robot of the AI family: a rounded head on a plated body, with a visor for eyes. */
function bot(p: Pen, shell: Tone, visor: string): void {
  shoulders(p, tone(P.steel, P.denim, P.cobalt));
  p.box(10, 27, 12, 6, P.sapphire);
  p.box(14, 28, 4, 3, visor);
  p.line(15.5, 1, 15.5, 6, P.steel);
  p.box(14, 0, 3, 2, visor);
  p.ell(5, 16, 2.5, 4, tone(P.silver, P.steel, P.denim));
  p.ell(26, 16, 2.5, 4, tone(P.silver, P.steel, P.denim));
  p.ell(15.5, 16, 10, 9.5, shell);
  p.box(8, 12, 16, 7, P.void);
  p.box(9, 13, 14, 5, P.navy);
  p.box(10, 14, 4, 3, visor);
  p.box(18, 14, 4, 3, visor);
  p.set(10, 14, P.mist);
  p.set(18, 14, P.mist);
  for (const x of [12, 14, 16, 18]) p.box(x, 21, 1, 2, P.navy);
}

const BOT_SHELL = tone(P.ice, P.silver, P.steel);
const CLOUD = tone(P.mist, P.ice, P.steel);

function hooded(p: Pen, hood: Tone, eye: string): void {
  shoulders(p, hood);
  p.ell(15.5, 15, 9.5, 10, hood);
  p.ell(15.5, 16, 6, 7, tone(P.deep, P.night, P.void));
  p.box(12, 15, 2, 2, eye);
  p.box(18, 15, 2, 2, eye);
}

// ---------- One builder per card ----------
const PURPLE_FUR = tone(P.lavender, P.amethyst, P.plum);
const CREAM = tone(P.mist, P.lilac, P.lavender);
const PINK_T = tone(P.pink, P.orchid, P.mauve);
const RED = tone(P.rose, P.red, P.crimson);
const EMBER = tone(P.peach, P.orange, P.rust);
const SAND = tone(P.lemon, P.gold, P.amber);
const LEAF = tone(P.lime, P.green, P.forest);
const FIRE = tone(P.gold, P.orange, P.red);

const BUILDERS: Readonly<Record<string, (p: Pen) => Sprite>> = {
  // BEARs
  'fancy-bear': (p) => {
    // Top hat, monocle and bow tie; carries a sealed spearphishing letter.
    shoulders(p, tone(P.iris, P.navy, P.deep));
    bear(p, EMBER, CREAM);
    dotEyes(p, 15);
    p.box(9, 0, 14, 7, P.navy);
    p.box(9, 0, 2, 7, P.iris);
    p.box(9, 5, 14, 1, P.red);
    p.box(6, 7, 20, 2, P.navy);
    p.box(6, 7, 20, 1, P.iris);
    p.tri(11, 26, 11, 31, 15, 28, RED);
    p.tri(20, 26, 20, 31, 16, 28, RED);
    p.box(15, 28, 2, 2, P.rose);
    p.rows(30, 20, LETTER);
    p.outline();
    p.ring(19.5, 15.5, 2.8, 2.8, P.cyan);
    p.line(22, 18, 24, 25, P.cyan);
    return p.done({ x: 8, y: -1 });
  },
  'cozy-bear': (p) => {
    // Beanie, scarf, sleepy eyes and a warm mug: quiet and patient.
    shoulders(p, tone(P.cornflower, P.azure, P.cobalt));
    bear(p, SAND, CREAM);
    p.box(11, 16, 2, 1, P.void);
    p.box(19, 16, 2, 1, P.void);
    p.ell(15.5, 9, 9.5, 5, LEAF);
    p.box(6, 11, 20, 2, P.mist);
    p.ell(15.5, 3, 2, 2, flat(P.mist));
    p.box(8, 26, 16, 3, P.red);
    for (let x = 9; x < 24; x += 3) p.box(x, 26, 1, 3, P.mist);
    p.box(19, 28, 4, 5, P.red);
    p.rows(31, 22, MUG);
    p.outline();
    p.set(33, 19, P.ice);
    p.set(35, 18, P.ice);
    p.set(34, 16, P.ice);
    return p.done({ x: 8, y: 1 });
  },
  'voodoo-bear': (p) => {
    // Skull face paint, bone necklace, pins and a power-grid lightning bolt.
    shoulders(p, tone(P.grape, P.plum, P.deep));
    bear(p, tone(P.amethyst, P.grape, P.plum), tone(P.mist, P.mist, P.lilac));
    p.ell(11.5, 15.5, 2.6, 2.6, flat(P.void));
    p.ell(19.5, 15.5, 2.6, 2.6, flat(P.void));
    p.box(11, 15, 2, 2, P.red);
    p.box(19, 15, 2, 2, P.red);
    for (let x = 13; x <= 18; x += 2) p.set(x, 10, P.mist);
    for (let x = 8; x <= 22; x += 3) p.box(x, 28, 2, 1, P.mist);
    p.rows(33, 10, BOLT);
    p.outline();
    p.line(25, 2, 21, 9, P.mist);
    p.set(25, 2, P.pink);
    p.line(4, 4, 9, 11, P.mist);
    p.set(4, 4, P.cyan);
    return p.done();
  },
  // PANDAs
  'vanguard-panda': (p) => {
    // Utility hard hat with a headlamp, beside a power pylon: critical infrastructure.
    shoulders(p, EMBER);
    panda(p);
    p.ell(15.5, 8, 10, 5, SAND);
    p.box(4, 12, 23, 1, P.amber);
    p.box(14, 6, 4, 3, P.mist);
    p.rows(33, 14, PYLON);
    p.outline();
    return p.done({ x: 8, y: -1 });
  },
  'operator-panda': (p) => {
    // Telephone operator headset: telecom intrusions.
    shoulders(p, LEAF);
    panda(p);
    p.ring(15.5, 14, 11, 11, P.magenta, 0, Math.PI, Math.PI * 2);
    p.ring(15.5, 14, 12, 12, P.magenta, 0, Math.PI, Math.PI * 2);
    p.box(3, 13, 3, 6, P.magenta);
    p.box(26, 13, 3, 6, P.magenta);
    p.outline();
    p.line(5, 19, 10, 24, P.pink);
    p.box(10, 23, 3, 2, P.pink);
    p.ring(31, 16, 3, 4, P.cyan, 0, -1, 1);
    p.ring(31, 16, 6, 7, P.cyan, 0, -1, 1);
    return p.done();
  },
  // KITTENs
  'charming-kitten': (p) => {
    // Heart eyes and a bow: charm as the lure.
    shoulders(p, tone(P.lilac, P.lavender, P.amethyst));
    kitten(p, PINK_T, P.orchid);
    p.box(10, 16, 3, 3, P.orchid);
    p.box(19, 16, 3, 3, P.orchid);
    p.rows(10, 16, ['r.r', 'rrr', '.r.']);
    p.rows(19, 16, ['r.r', 'rrr', '.r.']);
    p.tri(2, 2, 2, 8, 6, 5, RED);
    p.tri(10, 2, 10, 8, 6, 5, RED);
    p.box(5, 4, 2, 2, P.mist);
    p.rows(32, 12, HEART);
    p.outline();
    whiskers(p);
    return p.done();
  },
  'pioneer-kitten': (p) => {
    // Explorer hat and a key: breaks trail, then sells the access.
    shoulders(p, LEAF);
    kitten(p, SAND, P.green);
    p.ell(15.5, 6, 9, 4.5, tone(P.ice, P.steel, P.denim));
    p.box(4, 9, 24, 2, P.steel);
    p.box(8, 8, 16, 1, P.red);
    p.rows(33, 13, KEY);
    p.outline();
    whiskers(p);
    return p.done({ x: 8, y: -1 });
  },
  // CHOLLIMAs
  'famous-chollima': (p) => {
    // Sunglasses, collar and a laptop: the remote hire who is not who they say.
    chollima(p, tone(P.aqua, P.cyan, P.cobalt), SAND);
    p.box(10, 10, 7, 3, P.void);
    p.box(15, 29, 9, 2, P.mist);
    p.tri(18, 30, 21, 30, 19, 33, RED);
    p.rows(31, 26, LAPTOP);
    p.outline();
    p.set(11, 10, P.mist);
    p.set(12, 11, P.mist);
    feathers(p);
    return p.done({ x: 6, y: -2 });
  },
  'pressure-chollima': (p) => {
    // Coin chain and a stack of coins: the record-setting crypto thief.
    chollima(p, tone(P.mist, P.lilac, P.lavender), RED);
    p.rows(33, 9, COIN);
    p.rows(31, 17, COIN);
    p.rows(34, 24, COIN);
    p.outline();
    for (let i = 0; i < 6; i++) p.set(14 + i * 2, 28 + (i % 2), P.gold);
    feathers(p);
    return p.done({ x: 6, y: -2 });
  },
  // JACKALs
  'renegade-jackal': (p) => {
    // Bandana mask, scar and a megaphone.
    shoulders(p, tone(P.iris, P.navy, P.deep));
    jackal(p, SAND);
    p.box(11, 19, 10, 6, P.red);
    p.box(11, 23, 10, 2, P.crimson);
    p.set(13, 21, P.mist);
    p.set(17, 20, P.mist);
    p.set(19, 22, P.mist);
    p.rows(32, 14, HORN);
    p.outline();
    p.line(9, 10, 12, 17, P.mist);
    return p.done();
  },
  'bounty-jackal': (p) => {
    // Bounty-hunter hat and badge.
    shoulders(p, PURPLE_FUR);
    jackal(p, EMBER);
    p.box(10, 1, 12, 6, P.amethyst);
    p.box(10, 1, 2, 5, P.lavender);
    p.box(10, 5, 12, 1, P.gold);
    p.ell(15.5, 7.5, 12.5, 2.2, PURPLE_FUR);
    p.rows(33, 16, BADGE);
    p.outline();
    return p.done({ x: 8, y: -2 });
  },
  // SPIDERs
  'mummy-spider': (p) => {
    // Wrapped in bandages, one eye showing.
    spider(p, tone(P.mist, P.lilac, P.lavender), tone(P.mist, P.lilac, P.lavender), P.lilac);
    for (const y of [20, 23, 26]) p.line(8, y, 23, y - 1, P.amethyst);
    p.line(10, 14, 21, 13, P.amethyst);
    p.box(11, 9, 4, 4, P.lilac);
    p.line(10, 10, 15, 12, P.amethyst);
    p.outline();
    return p.done({ x: 8, y: 3 });
  },
  'slippy-spider': (p) => {
    // Backwards cap and drips: young, slick and hard to hold.
    spider(p, tone(P.aqua, P.turquoise, P.sky), tone(P.turquoise, P.cyan, P.azure), P.aqua, P.void);
    p.box(10, 5, 12, 3, P.red);
    p.box(10, 5, 12, 1, P.rose);
    p.box(20, 8, 5, 1, P.red);
    p.rows(33, 10, DROP);
    p.rows(36, 18, DROP);
    p.rows(32, 25, DROP);
    p.outline();
    return p.done({ x: 8, y: 2 });
  },
  'carbon-spider': (p) => {
    // Carbon-black with a stolen payment card.
    spider(p, tone(P.slate, P.indigo, P.navy), tone(P.indigo, P.navy, P.deep), P.slate, P.cyan);
    p.rows(30, 19, PAY_CARD);
    p.outline();
    p.rows(12, 21, ['c.c.c.c', '.c.c.c.', 'c.c.c.c'], { c: P.indigo });
    return p.done({ x: 8, y: 3 });
  },
  'wizard-spider': (p) => {
    // Wizard hat and wand.
    spider(p, tone(P.lavender, P.violet, P.iris), tone(P.violet, P.iris, P.slate), P.periwinkle);
    p.tri(9, 8, 22, 8, 16, -2, tone(P.blue, P.iris, P.indigo));
    p.box(6, 8, 20, 2, P.iris);
    p.line(33, 30, 37, 15, P.lilac);
    p.rows(36, 11, STAR);
    p.outline();
    p.set(14, 5, P.gold);
    p.set(17, 3, P.mist);
    p.set(16, 6, P.cyan);
    p.set(33, 12, P.gold);
    p.set(39, 16, P.cyan);
    return p.done({ x: 8, y: -1 });
  },
  'graceful-spider': (p) => {
    // Tiara and tutu.
    spider(p, PINK_T, tone(P.lilac, P.lavender, P.amethyst), P.pink, P.void);
    p.ell(15.5, 19, 11, 2.5, tone(P.mist, P.pink, P.orchid));
    p.rows(12, 4, ['w.w.w.w', 'wwwwwww']);
    p.rows(34, 10, STAR);
    p.rows(35, 22, STAR);
    p.outline();
    p.set(15, 3, P.cyan);
    return p.done({ x: 8, y: 2 });
  },
  'bitwise-spider': (p) => {
    // Binary markings and a padlock: your files, locked.
    spider(p, tone(P.cornflower, P.azure, P.cobalt), tone(P.azure, P.cobalt, P.sapphire), P.steel);
    p.rows(32, 17, PADLOCK);
    p.outline();
    p.rows(11, 20, ['a.aa.a..a', '.a..a.aa.', 'aa.a..a.a', '.a.aa.a..']);
    return p.done({ x: 8, y: 3 });
  },
  'scattered-spider': (p) => {
    // Call-centre headset and phone, with smaller spiders scattered around.
    spider(p, EMBER, tone(P.orange, P.rust, P.plum), P.peach, P.void);
    p.ring(15.5, 12, 7.5, 7.5, P.magenta, 0, Math.PI, Math.PI * 2);
    p.box(7, 10, 2, 4, P.magenta);
    p.box(23, 10, 2, 4, P.magenta);
    p.rows(33, 8, PHONE);
    p.rows(32, 21, BABY);
    p.rows(36, 27, BABY);
    p.outline();
    p.line(8, 14, 12, 17, P.pink);
    return p.done({ x: 8, y: 2 });
  },
  // Insider
  'rogue-insider': (p) => {
    // Hooded employee with a staff badge on a lanyard.
    const hood = tone(P.periwinkle, P.iris, P.indigo);
    shoulders(p, hood);
    p.ell(15.5, 15, 9.5, 10, hood);
    p.ell(15.5, 16, 6, 7, tone(P.deep, P.night, P.void));
    p.box(12, 15, 2, 1, P.cyan);
    p.box(18, 15, 2, 1, P.cyan);
    p.outline();
    p.line(11, 25, 15, 29, P.pink);
    p.line(20, 25, 16, 29, P.pink);
    p.box(13, 29, 6, 4, P.mist);
    p.box(14, 30, 2, 2, P.cobalt);
    p.box(17, 30, 1, 1, P.steel);
    return p.done({ x: 8, y: 3 });
  },
  // Tools
  'exploit-kit': (p) => {
    // Toolbox with a skull sticker.
    p.box(12, 7, 8, 2, P.steel);
    p.box(12, 7, 2, 5, P.steel);
    p.box(18, 7, 2, 5, P.steel);
    p.box(4, 12, 24, 15, P.orange);
    p.box(4, 12, 24, 4, P.peach);
    p.box(4, 24, 24, 3, P.rust);
    p.box(4, 16, 24, 1, P.rust);
    p.box(15, 14, 2, 4, P.mist);
    p.rows(13, 19, SKULL_MARK);
    p.outline();
    return p.done({ x: 8, y: 4 });
  },
  'port-scanner': (p) => {
    // Radar sweep with two blips.
    p.ell(15.5, 17, 12, 12, tone(P.indigo, P.navy, P.deep));
    p.outline();
    p.ring(15.5, 17, 8, 8, P.forest);
    p.ring(15.5, 17, 4, 4, P.forest);
    p.line(4, 17, 27, 17, P.forest);
    p.line(15.5, 6, 15.5, 28, P.forest);
    p.line(15.5, 17, 23, 8, P.green);
    p.line(15.5, 17, 25, 10, P.lime);
    p.box(9, 12, 2, 2, P.red);
    p.box(20, 22, 2, 2, P.red);
    return p.done({ x: 8, y: 2 });
  },
  'mirai-botnet': (p) => {
    // Angry home router leading smaller infected devices.
    p.box(7, 5, 2, 13, P.steel);
    p.box(23, 5, 2, 13, P.steel);
    p.box(6, 3, 4, 3, P.red);
    p.box(22, 3, 4, 3, P.red);
    p.box(4, 18, 24, 9, P.denim);
    p.box(4, 18, 24, 2, P.cornflower);
    p.box(4, 25, 24, 2, P.sapphire);
    p.box(9, 21, 4, 2, P.red);
    p.box(19, 21, 4, 2, P.red);
    p.box(14, 24, 4, 1, P.void);
    for (const [x, y] of [
      [32, 12],
      [33, 22],
    ] as const) {
      p.box(x + 2, y - 3, 1, 3, P.steel);
      p.box(x, y, 6, 4, P.denim);
      p.set(x + 1, y + 1, P.red);
      p.set(x + 4, y + 1, P.red);
    }
    p.outline();
    p.line(9, 20, 12, 21, P.void);
    p.line(22, 20, 19, 21, P.void);
    return p.done({ x: 8, y: 9 });
  },
  'booter-service': (p) => {
    // A boot mid-kick with a lightning bolt.
    p.box(10, 6, 9, 15, P.orange);
    p.box(10, 6, 2, 15, P.peach);
    p.box(9, 5, 11, 3, P.lemon);
    p.ell(18, 24, 10, 5, EMBER);
    p.box(8, 27, 21, 2, P.rust);
    for (const y of [11, 14, 17]) p.box(14, y, 4, 1, P.mist);
    p.rows(33, 9, BOLT);
    p.outline();
    p.line(1, 11, 6, 11, P.cyan);
    p.line(0, 17, 6, 17, P.cyan);
    p.line(2, 23, 5, 23, P.cyan);
    return p.done({ x: 7, y: -1 });
  },
  // Zero-days
  log4shell: (p) => {
    // A burning coffee cup: the Java logging bug.
    p.tri(8, 13, 15, 13, 11, 4, FIRE);
    p.tri(13, 13, 22, 13, 17, 1, FIRE);
    p.tri(15, 13, 19, 13, 17, 7, flat(P.lemon));
    p.box(8, 14, 14, 14, P.mist);
    p.box(19, 14, 3, 14, P.lilac);
    p.box(9, 14, 12, 2, P.plum);
    p.box(22, 17, 4, 2, P.mist);
    p.box(25, 17, 2, 7, P.mist);
    p.box(22, 22, 4, 2, P.mist);
    p.rows(11, 19, SKULL_MARK, { w: P.navy, o: P.mist });
    p.outline();
    return p.done({ x: 7, y: 6 });
  },
  eternalblue: (p) => {
    // A skull burning with blue fire.
    const fire = tone(P.aqua, P.cyan, P.azure);
    p.tri(5, 15, 13, 10, 7, 1, fire);
    p.tri(10, 10, 21, 10, 15.5, -1, fire);
    p.tri(18, 10, 26, 15, 24, 3, fire);
    skull(p, tone(P.mist, P.ice, P.steel), P.cyan);
    p.outline();
    return p.done({ x: 8, y: 1 });
  },
  stuxnet: (p) => {
    // An atom: the worm that broke centrifuges.
    p.ell(15.5, 17, 4, 4, LEAF);
    p.outline();
    for (const rot of [0, Math.PI / 3, (Math.PI * 2) / 3]) p.ring(15.5, 17, 13, 5, P.cyan, rot);
    p.box(28, 16, 2, 2, P.mist);
    p.box(8, 5, 2, 2, P.mist);
    p.box(8, 27, 2, 2, P.mist);
    return p.done({ x: 8, y: 6 });
  },
  shinyhunters: (p) => {
    const hood = tone(P.lilac, P.lavender, P.amethyst);
    shoulders(p, hood);
    p.ell(15.5, 15, 9.5, 10, hood);
    p.ell(15.5, 16, 6, 7, tone(P.deep, P.night, P.void));
    p.box(12, 15, 2, 2, P.gold);
    p.box(18, 15, 2, 2, P.gold);
    p.rows(32, 22, SACK);
    p.rows(33, 9, STAR);
    p.rows(36, 15, STAR);
    p.outline();
    p.set(7, 6, P.mist);
    p.set(25, 9, P.mist);
    return p.done({ x: 8, y: 3 });
  },
  'prophet-spider': (p) => {
    spider(p, LEAF, tone(P.green, P.forest, P.navy), P.lime, P.gold);
    p.box(31, 27, 8, 2, P.amethyst);
    p.ell(35, 21, 4.5, 4.5, tone(P.ice, P.cyan, P.azure));
    p.outline();
    p.set(33, 19, P.mist);
    p.set(36, 22, P.pink);
    return p.done({ x: 8, y: 3 });
  },
  'gekko-jackal': (p) => {
    shoulders(p, tone(P.iris, P.navy, P.deep));
    jackal(p, LEAF);
    p.box(9, 12, 14, 1, P.void);
    p.rows(30, 18, GAMEPAD);
    p.outline();
    p.line(31, 12, 37, 16, P.pink);
    p.line(37, 12, 31, 16, P.pink);
    return p.done();
  },
  'lunar-spider': (p) => {
    spider(p, tone(P.lilac, P.periwinkle, P.iris), tone(P.periwinkle, P.iris, P.indigo), P.lilac, P.mist);
    p.rows(33, 7, MOON);
    p.outline();
    p.set(31, 18, P.mist);
    p.set(37, 20, P.lilac);
    p.set(34, 25, P.mist);
    return p.done({ x: 8, y: 3 });
  },
  'indrik-spider': (p) => {
    spider(p, RED, tone(P.red, P.crimson, P.plum), P.rose, P.gold);
    p.tri(14, 7, 17, 7, 15.5, -1, tone(P.mist, P.ice, P.steel));
    p.box(15, 17, 2, 6, P.mist);
    p.rows(32, 20, CASE);
    p.outline();
    return p.done({ x: 8, y: 0 });
  },
  'alpha-spider': (p) => {
    const fur = tone(P.indigo, P.navy, P.deep);
    spider(p, fur, fur, P.iris, P.cyan);
    p.tri(10, 9, 11, 2, 14, 7, fur);
    p.tri(21, 9, 20, 2, 17, 7, fur);
    p.box(12, 11, 2, 2, P.gold);
    p.box(18, 11, 2, 2, P.gold);
    p.outline(P.iris);
    p.line(8, 13, 11, 14, P.mist);
    p.line(23, 13, 20, 14, P.mist);
    p.rows(33, 12, BOLT);
    return p.done({ x: 8, y: 1 });
  },
  'pinchy-spider': (p) => {
    const shell = RED;
    spider(p, shell, tone(P.red, P.crimson, P.plum), P.rose, P.void);
    p.ell(3, 7, 3.5, 3, shell);
    p.ell(28, 7, 3.5, 3, shell);
    p.outline();
    p.line(1, 6, 4, 8, P.void);
    p.line(30, 6, 27, 8, P.void);
    return p.done({ x: 8, y: 3 });
  },
  'fraternal-jackal': (p) => {
    shoulders(p, tone(P.grape, P.plum, P.deep));
    jackal(p, tone(P.lavender, P.violet, P.iris));
    p.rows(30, 18, BANK);
    p.outline();
    p.rows(33, 7, BOLT);
    return p.done();
  },
  'wicked-panda': (p) => {
    shoulders(p, RED);
    panda(p);
    p.tri(9, 6, 6, -1, 13, 5, RED);
    p.tri(22, 6, 25, -1, 18, 5, RED);
    p.box(10, 13, 4, 1, P.void);
    p.box(18, 13, 4, 1, P.void);
    p.rows(33, 10, COIN);
    p.rows(32, 20, COIN);
    p.outline();
    return p.done({ x: 8, y: -1 });
  },
  'velvet-chollima': (p) => {
    chollima(p, tone(P.lavender, P.amethyst, P.plum), tone(P.pink, P.orchid, P.mauve));
    p.box(13, 28, 12, 2, P.mist);
    p.rows(32, 18, NOTEPAD);
    p.outline();
    feathers(p);
    p.line(37, 12, 39, 17, P.cyan);
    return p.done({ x: 6, y: -2 });
  },
  // More tools
  sqlmap: (p) => {
    // A database with a needle in it.
    const drum = tone(P.cornflower, P.azure, P.cobalt);
    p.box(5, 9, 21, 17, P.azure);
    p.ell(15.5, 26, 10.5, 4, drum);
    p.ell(15.5, 9, 10.5, 4, tone(P.ice, P.cornflower, P.azure));
    p.box(5, 14, 21, 1, P.cobalt);
    p.box(5, 20, 21, 1, P.cobalt);
    p.box(31, 6, 3, 12, P.mist);
    p.box(31, 10, 3, 6, P.green);
    p.box(30, 5, 5, 1, P.steel);
    p.box(32, 2, 1, 3, P.steel);
    p.outline();
    p.line(32, 18, 26, 24, P.steel);
    p.set(26, 25, P.lime);
    return p.done({ x: 8, y: 2 });
  },
  mimikatz: (p) => {
    // A cute cat with a ring of keys: the name means "cute cats".
    shoulders(p, tone(P.steel, P.denim, P.cobalt));
    kitten(p, SAND, P.cobalt);
    p.rows(32, 8, KEY);
    p.rows(34, 19, KEY);
    p.outline();
    whiskers(p);
    return p.done();
  },
  metasploit: (p) => {
    // A shield with a big M.
    const plate = tone(P.cornflower, P.cobalt, P.sapphire);
    p.box(5, 4, 22, 13, P.cobalt);
    p.box(5, 4, 22, 2, P.cornflower);
    p.tri(5, 17, 27, 17, 16, 30, plate);
    p.outline();
    p.rows(9, 8, [
      'ww.....ww',
      'www...www',
      'wwww.wwww',
      'ww.www.ww',
      'ww..w..ww',
      'ww.....ww',
      'ww.....ww',
      'ww.....ww',
    ]);
    p.rows(33, 12, BOLT);
    return p.done({ x: 8, y: 0 });
  },
  evilginx: (p) => {
    // A login page caught on a hook.
    p.box(4, 12, 23, 16, P.mist);
    p.box(4, 12, 23, 4, P.denim);
    p.box(7, 19, 17, 2, P.lilac);
    p.box(7, 23, 17, 2, P.lilac);
    p.box(6, 13, 2, 2, P.red);
    p.outline();
    p.line(15, 0, 15, 8, P.steel);
    p.ring(18, 8, 3, 4, P.gold, 0, 0, Math.PI);
    p.set(21, 7, P.gold);
    p.rows(31, 14, PADLOCK);
    return p.done({ x: 8, y: 6 });
  },
  'cobalt-strike': (p) => {
    // A beacon mast calling home.
    p.ell(15.5, 27, 11, 4, tone(P.denim, P.cobalt, P.sapphire));
    p.box(14, 9, 3, 18, P.steel);
    p.tri(9, 27, 14, 14, 14, 27, tone(P.steel, P.denim, P.cobalt));
    p.tri(22, 27, 17, 14, 17, 27, tone(P.denim, P.cobalt, P.sapphire));
    p.ell(15.5, 7, 3.5, 3.5, tone(P.ice, P.cyan, P.azure));
    p.outline();
    for (const r of [7, 11]) {
      p.ring(15.5, 7, r, r, P.cyan, 0, -0.7, 0.7);
      p.ring(15.5, 7, r, r, P.cyan, 0, Math.PI - 0.7, Math.PI + 0.7);
    }
    p.rows(33, 14, BOLT);
    return p.done({ x: 8, y: 0 });
  },
  // AI
  wormgpt: (p) => {
    // A worm with a robot eye, typing out letters.
    const skin = LEAF;
    for (let i = 0; i < 6; i++) p.ell(6 + i * 4, 24 - Math.sin(i * 0.9) * 4, 4, 4, skin);
    p.ell(26, 13, 6, 6, skin);
    p.box(23, 11, 7, 4, P.void);
    p.box(25, 12, 3, 2, P.red);
    p.box(26, 5, 1, 3, P.steel);
    p.box(25, 4, 3, 1, P.red);
    p.outline();
    p.rows(31, 20, LETTER);
    return p.done({ x: 18, y: 1 });
  },
  'deepfake-voice': (p) => {
    // A face that is half a person and half a wire mesh, with sound coming out.
    shoulders(p, tone(P.iris, P.navy, P.deep));
    p.ell(15.5, 15, 9.5, 11, CREAM);
    p.outline();
    for (let y = 5; y < 26; y++)
      for (let x = 16; x < 26; x++)
        if (p.px[y * p.w + x] === CREAM[0] || p.px[y * p.w + x] === CREAM[1] || p.px[y * p.w + x] === CREAM[2])
          p.set(x, y, P.navy);
    for (let y = 6; y < 26; y += 4) p.line(16, y, 25, y, P.cyan);
    for (let x = 17; x < 26; x += 4) p.line(x, 5, x, 25, P.cyan);
    p.box(10, 13, 3, 2, P.void);
    p.box(19, 13, 3, 2, P.cyan);
    p.box(12, 21, 8, 1, P.void);
    for (const r of [3, 6]) p.ring(30, 21, r, r + 1, P.pink, 0, -1, 1);
    return p.done({ x: 8, y: 0 });
  },
  'prompt-injection': (p) => {
    // A robot whose eyes went red: a needle put new orders in its chat.
    bot(p, BOT_SHELL, P.red);
    p.box(29, 4, 11, 9, P.mist);
    p.tri(31, 13, 34, 13, 30, 17, flat(P.mist));
    p.box(31, 6, 7, 1, P.lilac);
    p.box(31, 8, 4, 1, P.red);
    p.box(31, 10, 6, 1, P.lilac);
    p.outline();
    p.line(39, 15, 34, 21, P.steel);
    p.box(37, 14, 3, 3, P.magenta);
    return p.done({ x: 8, y: -2 });
  },

  'data-poisoning': (p) => {
    // A robot fed bad data: green drips run down its visor, and it holds the poison.
    bot(p, tone(P.lime, P.green, P.forest), P.lime);
    p.box(32, 10, 4, 3, P.ice);
    p.tri(29, 25, 39, 25, 34, 12, tone(P.ice, P.steel, P.denim));
    p.tri(31, 24, 37, 24, 34, 17, LEAF);
    p.box(31, 9, 6, 1, P.steel);
    p.outline();
    p.rows(32, 19, ['w.w', '.w.', 'w.w']);
    p.set(11, 17, P.lime);
    p.set(11, 19, P.green);
    p.set(20, 17, P.lime);
    p.set(20, 20, P.green);
    return p.done({ x: 8, y: -2 });
  },

  'agent-swarm': (p) => {
    // Three little robots working as one.
    for (const [x, y, eye] of [
      [2, 12, P.cyan],
      [14, 4, P.red],
      [26, 13, P.cyan],
    ] as const) {
      p.box(x + 4, y - 3, 1, 3, P.steel);
      p.box(x + 3, y - 4, 3, 1, eye);
      p.box(x, y, 10, 8, P.denim);
      p.box(x, y, 10, 2, P.cornflower);
      p.box(x + 1, y + 9, 8, 6, P.cobalt);
      p.box(x + 2, y + 3, 2, 2, eye);
      p.box(x + 6, y + 3, 2, 2, eye);
      p.box(x + 3, y + 6, 4, 1, P.void);
    }
    p.outline();
    p.line(12, 16, 14, 12, P.lime);
    p.line(24, 12, 26, 17, P.lime);
    return p.done({ x: 12, y: -3 });
  },
  // More adversaries
  'imperial-kitten': (p) => {
    // A crown and a ship's wheel: it goes after shipping.
    shoulders(p, tone(P.orchid, P.mauve, P.grape));
    kitten(p, CREAM, P.gold);
    p.box(8, 5, 16, 3, P.gold);
    p.tri(8, 5, 8, 0, 12, 5, SAND);
    p.tri(13, 5, 16, -1, 19, 5, SAND);
    p.tri(20, 5, 24, 0, 24, 5, SAND);
    p.box(15, 6, 2, 1, P.red);
    p.outline();
    whiskers(p);
    p.ring(34, 18, 4, 4, P.gold);
    p.line(30, 18, 38, 18, P.amber);
    p.line(34, 14, 34, 22, P.amber);
    return p.done({ x: 8, y: -2 });
  },
  'mustang-panda': (p) => {
    // A wild mane and a USB stick.
    shoulders(p, EMBER);
    panda(p);
    p.tri(12, 6, 15, -1, 18, 6, FIRE);
    p.tri(16, 6, 20, 0, 22, 7, FIRE);
    p.tri(9, 7, 11, 1, 14, 6, FIRE);
    p.box(32, 14, 5, 9, P.silver);
    p.box(33, 10, 3, 4, P.steel);
    p.box(33, 17, 3, 3, P.cyan);
    p.outline();
    p.set(34, 11, P.void);
    return p.done({ x: 8, y: 0 });
  },
  'gossamer-bear': (p) => {
    // A pale bear behind a thin veil, holding a key.
    shoulders(p, tone(P.lilac, P.lavender, P.amethyst));
    bear(p, tone(P.mist, P.lilac, P.lavender), CREAM);
    dotEyes(p, 15);
    p.rows(33, 10, KEY);
    p.outline();
    p.line(3, 6, 9, 27, P.ice);
    p.line(28, 6, 22, 27, P.ice);
    p.ring(15.5, 8, 13, 5, P.ice, 0, Math.PI, Math.PI * 2);
    return p.done({ x: 8, y: 1 });
  },
  'labyrinth-chollima': (p) => {
    // A winged horse with a maze and a pile of coins.
    chollima(p, tone(P.peach, P.orange, P.rust), SAND);
    p.rows(31, 5, ['ccccccc', 'c.....c', 'c.ccc.c', 'c.c.c.c', 'c.c...c', 'c.ccccc', 'c......']);
    p.rows(32, 17, COIN);
    p.rows(33, 24, COIN);
    p.outline();
    feathers(p);
    return p.done({ x: 6, y: -2 });
  },
  // AI agents and Conti
  'claude-code': (p) => {
    // A warm orange robot with a terminal open, working through its list.
    bot(p, tone(P.peach, P.orange, P.rust), P.gold);
    p.box(29, 6, 11, 10, P.deep);
    p.box(29, 6, 11, 2, P.orange);
    p.outline();
    p.rows(30, 9, ['O..', '.O.', 'O..'], { O: P.orange });
    p.box(34, 11, 3, 1, P.peach);
    p.box(30, 13, 6, 1, P.steel);
    p.box(37, 13, 2, 1, P.green);
    p.rows(33, 19, ['....G', '...GG', 'G.GG.', 'GGG..', '.G...'], { G: P.green });
    return p.done({ x: 8, y: -2 });
  },

  codex: (p) => {
    // A robot reading a book whose pages are code, a spark of an idea above it.
    bot(p, BOT_SHELL, P.green);
    const cover = tone(P.green, P.forest, P.navy);
    p.tri(28, 14, 34, 16, 34, 27, cover);
    p.tri(28, 14, 28, 25, 34, 27, cover);
    p.tri(40, 14, 34, 16, 34, 27, cover);
    p.tri(40, 14, 40, 25, 34, 27, cover);
    p.tri(29, 14, 33, 16, 33, 25, flat(P.mist));
    p.tri(29, 14, 29, 23, 33, 25, flat(P.mist));
    p.tri(39, 14, 35, 16, 35, 25, flat(P.ice));
    p.tri(39, 14, 39, 23, 35, 25, flat(P.ice));
    p.outline();
    for (const y of [17, 19, 21]) {
      p.box(30, y, 2, 1, P.forest);
      p.box(36, y, 2, 1, P.green);
    }
    p.rows(33, 6, ['.w.', 'www', '.w.']);
    p.rows(37, 9, ['.w.', 'www', '.w.']);
    return p.done({ x: 8, y: -2 });
  },

  conti: (p) => {
    // A skull in a suit and tie, with a padlock: ransomware as a business.
    shoulders(p, tone(P.iris, P.navy, P.deep));
    skull(p, tone(P.mist, P.lilac, P.lavender), P.red);
    p.tri(13, 27, 18, 27, 15.5, 33, RED);
    p.box(14, 25, 3, 2, P.crimson);
    p.outline();
    p.rows(31, 12, PADLOCK);
    p.rows(32, 23, COIN);
    return p.done({ x: 8, y: 0 });
  },
  artex: (p) => {
    // A red-eyed robot running six agents from the core in its chest, aiming at a target.
    bot(p, tone(P.silver, P.steel, P.denim), P.red);
    p.ell(15.5, 29.5, 3, 3, tone(P.rose, P.red, P.crimson));
    p.outline();
    for (const [x, y] of [
      [2, 4],
      [8, 1],
      [23, 1],
      [29, 4],
      [1, 25],
      [30, 25],
    ] as const) {
      p.box(x, y, 2, 2, P.cyan);
    }
    p.ring(35, 16, 4, 4, P.red);
    p.line(35, 10, 35, 22, P.red);
    p.line(29, 16, 39, 16, P.red);
    return p.done({ x: 8, y: -2 });
  },
  'residential-proxy': (p) => {
    p.box(20, 5, 3, 6, P.rust);
    p.tri(2, 15, 29, 15, 15.5, 3, RED);
    p.box(5, 15, 21, 13, P.mist);
    p.box(23, 15, 3, 13, P.lilac);
    p.box(14, 20, 4, 8, P.rust);
    p.box(7, 18, 4, 4, P.cyan);
    p.box(20, 18, 4, 4, P.cyan);
    p.box(35, 20, 1, 4, P.steel);
    p.box(31, 24, 8, 4, P.denim);
    p.box(31, 24, 8, 1, P.cornflower);
    p.outline();
    p.set(16, 24, P.gold);
    p.set(33, 26, P.lime);
    p.set(35, 26, P.lime);
    p.set(37, 26, P.red);
    for (const r of [3, 6]) p.ring(35, 19, r, r, P.cyan, 0, Math.PI + 0.6, Math.PI * 2 - 0.6);
    return p.done({ x: 8, y: 1 });
  },
  'edr-killer': (p) => {
    p.box(5, 5, 22, 12, P.green);
    p.box(5, 5, 22, 2, P.lime);
    p.tri(5, 17, 27, 17, 16, 30, LEAF);
    p.rows(30, 12, CHIP);
    p.outline();
    for (const d of [0, 1]) {
      p.line(8 + d, 8, 22 + d, 24, P.red);
      p.line(22 + d, 8, 8 + d, 24, P.red);
    }
    return p.done({ x: 8, y: 0 });
  },
  amplifier: (p) => {
    p.box(4, 7, 22, 21, P.denim);
    p.box(4, 7, 22, 4, P.cornflower);
    p.box(4, 26, 22, 2, P.sapphire);
    p.ell(15, 19, 6.5, 6.5, tone(P.indigo, P.navy, P.deep));
    p.ell(15, 19, 2.5, 2.5, tone(P.mist, P.silver, P.grey));
    for (const x of [7, 11, 19, 23]) p.set(x, 9, P.gold);
    p.outline();
    p.line(0, 19, 2, 19, P.cyan);
    for (const [x, h, c] of [
      [29, 2, P.cyan],
      [32, 4, P.pink],
      [35, 6, P.red],
    ] as const) {
      p.line(x, 19 - h, x + h / 2, 19, c);
      p.line(x, 19 + h, x + h / 2, 19, c);
    }
    return p.done({ x: 8, y: 2 });
  },
  'credential-stuffing': (p) => {
    p.box(5, 4, 21, 25, P.mist);
    p.box(5, 4, 21, 3, P.denim);
    p.box(23, 7, 3, 22, P.lilac);
    p.rows(33, 4, KEY);
    for (const y of [17, 22, 27]) p.box(31, y, 8, 3, P.navy);
    p.outline();
    for (const y of [9, 13, 17, 21, 25]) {
      p.box(7, y, 2, 2, P.gold);
      for (let x = 11; x < 22; x += 2) p.set(x, y + 1, P.navy);
    }
    for (const y of [18, 23, 28]) for (const x of [32, 34, 36]) p.set(x, y, P.mist);
    return p.done({ x: 8, y: 0 });
  },
  'thunderbolt-jackal': (p) => {
    shoulders(p, SAND);
    jackal(p, tone(P.cornflower, P.azure, P.cobalt));
    p.rows(32, 5, BOLT);
    p.rows(34, 17, BOLT);
    p.outline();
    p.rows(14, 8, ['.hh', 'hh.', 'hhh', '.h.']);
    return p.done();
  },
  teamtnt: (p) => {
    hooded(p, RED, P.lemon);
    p.ell(33, 11, 3, 3, CLOUD);
    p.ell(36.5, 12, 2.5, 2.5, CLOUD);
    p.box(30, 12, 9, 3, P.ice);
    p.rows(32, 21, COIN);
    p.outline();
    p.set(33, 17, P.gold);
    p.set(36, 18, P.gold);
    p.set(34, 19, P.lemon);
    return p.done({ x: 8, y: 3 });
  },
  'mallard-spider': (p) => {
    spider(p, LEAF, tone(P.peach, P.rust, P.plum), P.amber, P.void);
    p.box(9, 16, 13, 1, P.mist);
    p.box(13, 14, 6, 2, P.gold);
    p.rows(32, 8, DUCK);
    p.outline();
    return p.done({ x: 8, y: 3 });
  },
  'radiant-spider': (p) => {
    spider(p, SAND, tone(P.gold, P.orange, P.rust), P.lemon, P.void);
    p.rows(30, 18, PAY_CARD);
    p.outline();
    for (const [x, dx] of [
      [31, -2],
      [34, 0],
      [37, 2],
    ] as const) {
      p.line(x, 15, x + dx, 11, P.lemon);
      p.line(x, 25, x + dx, 29, P.lemon);
    }
    return p.done({ x: 8, y: 3 });
  },
  'punk-spider': (p) => {
    spider(p, tone(P.slate, P.indigo, P.navy), tone(P.indigo, P.navy, P.deep), P.lavender, P.lime);
    for (const x of [10, 14, 18]) p.tri(x, 8, x + 4, 8, x + 2, 0, tone(P.pink, P.magenta, P.mauve));
    p.rows(33, 12, KEY);
    p.outline();
    for (const x of [11, 14, 17, 20]) p.set(x, 22, P.silver);
    return p.done({ x: 8, y: -1 });
  },
  'anonymous-sudan': (p) => {
    hooded(p, tone(P.slate, P.indigo, P.navy), P.void);
    p.ell(15.5, 16, 4.5, 6, tone(P.mist, P.mist, P.lilac));
    p.box(13, 14, 2, 1, P.void);
    p.box(17, 14, 2, 1, P.void);
    p.rows(13, 18, ['o....o', '.oooo.']);
    for (const y of [9, 16, 23])
      for (let i = 0; i < 4; i++) p.box(30 + i * 3, y + Math.round(Math.sin(i * 1.6) * 2), 2, 2, P.cyan);
    p.outline();
    return p.done({ x: 8, y: 3 });
  },
  'hydro-kitten': (p) => {
    const water = tone(P.ice, P.cyan, P.azure);
    shoulders(p, tone(P.denim, P.cobalt, P.sapphire));
    kitten(p, tone(P.ice, P.cornflower, P.azure), P.lemon);
    p.tri(34.5, 6, 31, 14, 38, 14, water);
    p.ell(34.5, 15, 3.5, 3.5, water);
    p.box(30, 30, 10, 2, P.steel);
    p.box(34, 27, 2, 3, P.grey);
    p.outline();
    whiskers(p);
    p.ring(34.5, 24, 3.5, 3.5, P.red);
    p.line(31, 24, 38, 24, P.red);
    p.line(34.5, 21, 34.5, 27, P.red);
    p.box(34, 24, 2, 1, P.mist);
    return p.done();
  },
  'silent-chollima': (p) => {
    chollima(p, tone(P.silver, P.grey, P.graphite), tone(P.iris, P.navy, P.deep));
    p.rows(32, 8, ['...s', '..ss', 'ssss', 'ssss', 'ssss', '..ss', '...s']);
    p.box(32, 21, 7, 7, P.denim);
    p.box(33, 21, 4, 2, P.silver);
    p.box(33, 25, 5, 3, P.mist);
    p.outline();
    feathers(p);
    p.line(37, 10, 39, 12, P.red);
    p.line(39, 10, 37, 12, P.red);
    return p.done({ x: 6, y: -2 });
  },
  'refined-kitten': (p) => {
    shoulders(p, tone(P.grey, P.graphite, P.deep));
    kitten(p, EMBER, P.cyan);
    p.box(6, 12, 20, 1, P.rust);
    p.box(9, 11, 5, 3, P.navy);
    p.box(18, 11, 5, 3, P.navy);
    p.box(10, 12, 3, 1, P.cyan);
    p.box(19, 12, 3, 1, P.cyan);
    p.box(33, 15, 6, 12, P.red);
    p.box(33, 15, 2, 12, P.rose);
    p.box(34, 12, 4, 3, P.silver);
    p.box(33, 11, 2, 1, P.grey);
    p.outline();
    whiskers(p);
    p.rows(35, 19, ['.n.', 'nnn', 'nnn']);
    p.set(31, 9, P.mist);
    p.set(29, 8, P.mist);
    p.set(30, 6, P.mist);
    p.set(28, 5, P.mist);
    return p.done();
  },
  'aquatic-panda': (p) => {
    shoulders(p, tone(P.aqua, P.cyan, P.azure));
    panda(p);
    p.rows(30, 17, ['..OOOO..O', '.OOOOOOOO', 'OOoOOOOO.', '.OOOOOOOO', '..OOOO..O']);
    p.outline();
    for (let x = 3; x < 29; x++) p.set(x, 29 + (x % 4 < 2 ? 0 : 1), P.ice);
    p.ring(32, 11, 1.5, 1.5, P.ice);
    p.set(35, 8, P.ice);
    p.set(31, 5, P.ice);
    return p.done();
  },
  'venomous-bear': (p) => {
    shoulders(p, tone(P.grape, P.plum, P.deep));
    bear(p, LEAF, CREAM);
    p.box(11, 14, 2, 3, P.lemon);
    p.box(19, 14, 2, 3, P.lemon);
    p.box(12, 14, 1, 3, P.void);
    p.box(19, 14, 1, 3, P.void);
    p.box(13, 23, 1, 3, P.mist);
    p.box(18, 23, 1, 3, P.mist);
    p.rows(30, 13, DISH);
    p.outline();
    p.set(13, 26, P.lime);
    p.set(18, 26, P.lime);
    p.ring(36, 14, 3, 3, P.cyan, 0, -1.4, -0.2);
    p.ring(36, 14, 6, 6, P.cyan, 0, -1.2, -0.6);
    return p.done({ x: 8, y: 1 });
  },
  'comment-panda': (p) => {
    shoulders(p, tone(P.cornflower, P.azure, P.cobalt));
    panda(p);
    p.box(29, 5, 11, 9, P.mist);
    p.tri(31, 14, 34, 14, 30, 18, flat(P.mist));
    p.box(32, 22, 7, 5, P.lilac);
    p.outline();
    p.line(31, 11, 33, 7, P.navy);
    p.line(34, 11, 36, 7, P.navy);
    for (const x of [33, 35, 37]) p.set(x, 24, P.navy);
    return p.done();
  },
  'rapid-reset': (p) => {
    p.ell(15.5, 17, 12, 12, tone(P.indigo, P.navy, P.deep));
    p.outline();
    for (const r of [7, 8]) p.ring(15.5, 17, r, r, P.red, 0, 0.9, Math.PI * 2 - 0.4);
    p.tri(20, 14, 26, 14, 23, 18, flat(P.red));
    p.box(15, 16, 2, 2, P.lemon);
    for (const [x, y, w] of [
      [31, 10, 7],
      [33, 17, 6],
      [31, 24, 5],
    ] as const) {
      p.box(x, y, w, 1, P.cyan);
      p.box(x + w, y - 1, 2, 3, P.mist);
    }
    return p.done({ x: 8, y: 2 });
  },
  heartbleed: (p) => {
    const drip = ['.r.', '.r.', 'rrr', 'rxr', '.x.'];
    p.ell(10.5, 11, 6, 5.5, RED);
    p.ell(20.5, 11, 6, 5.5, RED);
    p.tri(4.5, 13, 26.5, 13, 15.5, 26, tone(P.red, P.red, P.crimson));
    p.rows(33, 8, drip);
    p.rows(35, 17, drip);
    p.rows(32, 25, drip);
    p.outline();
    p.rows(14, 28, drip);
    p.line(6, 14, 11, 14, P.mist);
    p.line(11, 14, 13, 9, P.mist);
    p.line(13, 9, 16, 19, P.mist);
    p.line(16, 19, 18, 14, P.mist);
    p.line(18, 14, 25, 14, P.mist);
    return p.done({ x: 8, y: 0 });
  },
};

const cache = new Map<string, Sprite>();

function fromArt(rows: readonly string[], ink: Readonly<Record<string, string>>): Sprite {
  const w = rows[0]?.length ?? 0;
  const px = rows.flatMap((row) => [...row].map((ch) => ink[ch] ?? null));
  const top = rows.findIndex((row) => /[^.o]/.test(row));
  const head = rows.slice(top, top + 6).join('');
  const left = Math.min(...[...head].map((ch, i) => (/[^.o]/.test(ch) ? i % w : w)));
  return { w, h: rows.length, px, res: 2, hat: { x: Math.round(left / 2), y: Math.round(top / 2) - 3 } };
}

/** The character sprite for a card id. Unknown ids get a plain chip. */
export function spriteFor(cardId: string): Sprite {
  let s = cache.get(cardId);
  if (!s) {
    const p = new Pen();
    const build = BUILDERS[cardId];
    const art = CARD_ART[cardId];
    if (art) s = fromArt(art, CARD_INK);
    else if (cardId === 'hsiawen-hull') s = fromArt(TROPHY_ART, TROPHY_INK);
    else if (build) s = build(p);
    else {
      p.box(8, 9, 16, 16, P.denim);
      p.box(11, 12, 10, 10, P.cyan);
      p.outline();
      s = p.done();
    }
    cache.set(cardId, s);
  }
  return s;
}

/** Card ids that have their own character (for tests). */
export const SPRITE_IDS: readonly string[] = Object.keys(BUILDERS);

function small(rows: readonly string[], ink: Readonly<Record<string, string>>): Sprite {
  const p = new Pen(rows[0]?.length ?? 0, rows.length);
  p.rows(0, 0, rows, ink);
  return p.done({ x: 0, y: 0 });
}

/** Cyber Santa hat drawn over the character on festive foil cards. */
export const SANTA_HAT: Sprite = small(
  [
    '............omo.',
    '..........oohmo.',
    '........oohhho..',
    '......oohhhhHo..',
    '....oohhhhhhHo..',
    '...ommmmmmmmmmo.',
    '...ommmmmmmmmmo.',
    '....oooooooooo..',
  ],
  { o: P.void, h: P.red, H: P.crimson, m: P.mist },
);

/** The Cookie currency icon (8x8). */
export const COOKIE: Sprite = small(
  ['..oooo..', '.oaacao.', 'oakaaaao', 'oaaaakao', 'oakaaaao', 'oaaakaao', '.oaaaao.', '..oooo..'],
  { o: P.void, a: P.orange, c: P.peach, k: P.rust },
);

/** Draws a sprite with its top-left at (x, y), each sprite pixel `scale` units wide. */
export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, scale = 1): void {
  const size = scale / (s.res ?? 1);
  for (let i = 0; i < s.px.length; i++) {
    const c = s.px[i];
    if (!c) continue;
    ctx.fillStyle = c;
    ctx.fillRect(x + (i % s.w) * size, y + Math.floor(i / s.w) * size, size, size);
  }
}

/** Draws the outline of a sprite in one color, `reach` sprite pixels wide, to set it off from a busy background. */
export function drawSpriteOutline(
  ctx: CanvasRenderingContext2D,
  s: Sprite,
  x: number,
  y: number,
  color: string,
  reach = 2,
): void {
  const size = 1 / (s.res ?? 1);
  ctx.fillStyle = color;
  for (let i = 0; i < s.px.length; i++) {
    if (!s.px[i]) continue;
    ctx.fillRect(
      x + ((i % s.w) - reach) * size,
      y + (Math.floor(i / s.w) - reach) * size,
      size * (reach * 2 + 1),
      size * (reach * 2 + 1),
    );
  }
}

/** Draws a sprite at half size, keeping the most visible pixel of each 2x2 block. */
export function drawSpriteHalf(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number): void {
  if ((s.res ?? 1) > 1) {
    drawSprite(ctx, s, x, y, 0.5);
    return;
  }
  for (let sy = 0; sy < s.h; sy += 2) {
    for (let sx = 0; sx < s.w; sx += 2) {
      let pick: string | null = null;
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        const c = sx + dx < s.w && sy + dy < s.h ? s.px[(sy + dy) * s.w + sx + dx] : null;
        if (c && (!pick || pick === P.void)) pick = c;
      }
      if (!pick) continue;
      ctx.fillStyle = pick;
      ctx.fillRect(x + sx / 2, y + sy / 2, 1, 1);
    }
  }
}
