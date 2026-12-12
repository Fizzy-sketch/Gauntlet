// The four crate sprites (48x48), drawn from shaded shapes. Owner: Cameron (aqua).
import { P } from '../cards/palette';
import { flat, Pen, type Sprite, tone } from '../cards/sprites';

const SIZE = 48;

function box(p: Pen, body: string, lid: string, shade: string): void {
  p.box(6, 18, 36, 24, body);
  p.box(6, 38, 36, 4, shade);
  p.box(38, 18, 4, 24, shade);
  p.box(4, 13, 40, 6, lid);
  p.box(4, 18, 40, 1, shade);
}

function stockingStuffer(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const knit = tone(P.pink, P.magenta, P.mauve);
  const trim = tone(P.mist, P.lilac, P.lavender);
  p.box(15, 2, 2, 10, P.mist);
  p.box(15, 1, 6, 2, P.mist);
  p.box(20, 2, 2, 4, P.mist);
  for (const y of [4, 7, 10]) p.box(15, y, 2, 1, P.magenta);
  p.box(18, 1, 1, 2, P.magenta);
  p.box(23, 5, 8, 8, P.cyan);
  p.box(26, 5, 2, 8, P.mist);
  p.box(23, 8, 8, 2, P.mist);
  p.ell(27, 38, 13, 7, knit);
  p.box(13, 16, 17, 22, P.magenta);
  p.box(13, 16, 3, 22, P.pink);
  p.box(26, 16, 4, 18, P.mauve);
  p.ell(37, 39, 4, 5, trim);
  p.ell(15, 40, 3, 4, trim);
  p.box(13, 24, 17, 2, P.mist);
  p.box(13, 28, 17, 1, P.lilac);
  p.box(11, 11, 21, 6, P.mist);
  p.box(11, 16, 21, 1, P.lilac);
  p.outline();
  p.set(19, 20, P.mist);
  p.set(23, 21, P.mist);
  p.set(18, 32, P.mist);
  p.set(24, 33, P.mist);
  return p.done();
}

function holidayHaul(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const bow = tone(P.pink, P.magenta, P.mauve);
  box(p, P.violet, P.lavender, P.iris);
  p.box(21, 13, 6, 29, P.pink);
  p.box(6, 27, 36, 4, P.pink);
  p.tri(24, 13, 11, 4, 14, 13, bow);
  p.tri(24, 13, 37, 4, 34, 13, bow);
  p.box(22, 10, 4, 4, P.mist);
  p.outline();
  return p.done();
}

function krampusCrate(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const horn = tone(P.mist, P.lilac, P.lavender);
  p.tri(7, 14, 1, 9, 13, 13, horn);
  p.tri(2, 10, 6, 0, 8, 11, horn);
  p.tri(41, 14, 47, 9, 35, 13, horn);
  p.tri(46, 10, 42, 0, 40, 11, horn);
  p.box(5, 12, 38, 10, P.grape);
  p.box(5, 12, 38, 2, P.amethyst);
  p.box(5, 22, 38, 6, P.void);
  p.box(6, 28, 36, 15, P.plum);
  p.box(6, 40, 36, 3, P.deep);
  p.box(38, 28, 4, 15, P.deep);
  for (let x = 7; x < 40; x += 6) {
    p.tri(x, 22, x + 4, 22, x + 2, 25, flat(P.mist));
    p.tri(x + 3, 28, x + 7, 28, x + 5, 25, flat(P.lilac));
  }
  p.box(21, 24, 7, 9, P.magenta);
  p.ell(24, 33, 3.5, 2.5, tone(P.pink, P.magenta, P.mauve));
  p.box(12, 15, 7, 4, P.pink);
  p.box(29, 15, 7, 4, P.pink);
  p.box(15, 15, 2, 4, P.void);
  p.box(32, 15, 2, 4, P.void);
  p.outline();
  p.line(10, 14, 19, 16, P.void);
  p.line(38, 14, 29, 16, P.void);
  for (let x = 8; x < 20; x += 4) p.box(x, 36, 3, 2, P.mist);
  for (let x = 30; x < 41; x += 4) p.box(x, 36, 3, 2, P.mist);
  p.box(23, 37, 2, 1, P.pink);
  return p.done();
}

// Fan art of Reze's bomb form from Chainsaw Man (Tatsuki Fujimoto), asked for by Cameron (aqua).
function nightmareEclipse(): Sprite {
  const p = new Pen(SIZE, SIZE);
  const dark = tone(P.indigo, P.navy, P.deep);
  p.ring(24, 20, 19, 19, P.grape);
  p.ring(24, 20, 18, 18, P.magenta);
  p.ring(24, 20, 17, 17, P.pink);
  p.ell(24, 45, 15, 10, dark);
  for (let x = 12; x <= 33; x += 5) {
    p.box(x, 39, 4, 9, P.magenta);
    p.box(x, 39, 1, 9, P.pink);
    p.box(x + 1, 36, 1, 3, P.mist);
  }
  p.box(21, 28, 6, 4, P.lilac);
  p.box(20, 30, 8, 2, P.void);
  p.ell(24, 18, 11, 10, dark);
  p.ell(19, 12, 3, 2, flat(P.iris));
  p.box(17, 21, 14, 3, P.void);
  for (let x = 18; x < 30; x += 3) p.box(x, 21, 2, 3, P.mist);
  p.box(22, 6, 4, 3, P.slate);
  p.outline(P.plum);
  p.line(25, 6, 29, 3, P.lilac);
  p.rows(28, 0, ['.p.p.', '..w..', 'pwwwp', '..w..', '.p.p.']);
  p.box(24, 32, 1, 2, P.cyan);
  p.ring(24, 36, 2, 2, P.cyan);
  p.set(6, 40, P.pink);
  p.set(42, 38, P.mist);
  return p.done();
}

export const CRATE_SPRITES: Readonly<Record<string, Sprite>> = {
  'stocking-stuffer': stockingStuffer(),
  'holiday-haul': holidayHaul(),
  'krampus-crate': krampusCrate(),
  'nightmare-eclipse': nightmareEclipse(),
};
