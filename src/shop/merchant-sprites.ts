// The merchant as sprites: a small figure for the ship deck and a bust for the shop screen. Owner: Cameron (aqua).
import type { Sprite } from '../cards/sprites';
import { ART, ART_INK } from './merchant-art';

function fromArt(name: string): Sprite {
  const rows = ART[name];
  if (!rows) throw new Error(`merchant art missing: ${name}`);
  let top = rows.length;
  let bottom = -1;
  let left = Infinity;
  let right = -1;
  rows.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c === '.') return;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    });
  });
  const w = right - left + 1;
  const h = bottom - top + 1;
  const px: (string | null)[] = [];
  for (const row of rows.slice(top, bottom + 1)) {
    for (const c of [...row].slice(left, right + 1)) px.push(c === '.' ? null : (ART_INK[c] ?? null));
  }
  return { w, h, px, hat: { x: 0, y: 0 } };
}

export const MERCHANT_FIGURE: Sprite = fromArt('figure');
export const MERCHANT_PORTRAIT: Sprite = { ...fromArt('portrait'), res: 2 };
