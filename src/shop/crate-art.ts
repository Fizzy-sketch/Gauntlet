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
  box(p, P.denim, P.cornflower, P.sapphire);
  p.box(17, 19, 1, 23, P.sapphire);
  p.box(29, 19, 1, 23, P.sapphire);
  p.box(20, 24, 8, 6, P.mist);
  p.box(22, 26, 4, 1, P.pink);
  p.outline();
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
  p.tri(7, 13, 3, 0, 15, 13, horn);
  p.tri(41, 13, 45, 0, 33, 13, horn);
  box(p, P.grape, P.amethyst, P.plum);
  for (let i = 0; i < 9; i++) {
    p.box(7 + i * 4, 20 + i * 2, 2, 2, P.mist);
    p.box(39 - i * 4, 20 + i * 2, 2, 2, P.mist);
  }
  p.ring(24, 25, 3, 3, P.pink, 0, Math.PI, Math.PI * 2);
  p.box(20, 25, 9, 8, P.magenta);
  p.box(24, 27, 1, 3, P.void);
  p.outline();
  return p.done();
}

function nightmareEclipse(): Sprite {
  const p = new Pen(SIZE, SIZE);
  box(p, P.deep, P.dusk, P.night);
  for (const [x, y] of [
    [8, 21],
    [38, 21],
    [8, 38],
    [38, 38],
  ] as const) {
    p.box(x, y, 2, 2, P.lilac);
  }
  p.ell(24, 29, 8, 8, flat(P.void));
  p.outline(P.plum);
  p.ring(24, 29, 9, 9, P.pink);
  p.ring(24, 29, 10, 10, P.magenta);
  p.ring(24, 29, 11, 11, P.grape);
  p.box(31, 22, 2, 2, P.mist);
  p.set(12, 8, P.lilac);
  p.set(36, 6, P.pink);
  p.set(22, 4, P.mist);
  return p.done();
}

export const CRATE_SPRITES: Readonly<Record<string, Sprite>> = {
  'stocking-stuffer': stockingStuffer(),
  'holiday-haul': holidayHaul(),
  'krampus-crate': krampusCrate(),
  'nightmare-eclipse': nightmareEclipse(),
};
