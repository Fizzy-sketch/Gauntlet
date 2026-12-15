// Sprite checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import cardsFile from './cards.json';
import { P, SWATCHES } from './palette';
import { SPRITE_H, SPRITE_IDS, SPRITE_W, spriteFor } from './sprites';

const allowed = new Set<string>([...SWATCHES, ...Object.values(P)]);

describe('card sprites', () => {
  it('gives every card its own character', () => {
    for (const c of cardsFile.cards) expect(SPRITE_IDS, c.id).toContain(c.id);
  });

  it('draws every character at 40x33 using only palette colors', () => {
    for (const id of SPRITE_IDS) {
      const s = spriteFor(id);
      const res = s.res ?? 1;
      expect([s.w / res, s.h / res, s.px.length], id).toEqual([SPRITE_W, SPRITE_H, s.w * s.h]);
      expect(s.px.filter(Boolean).length / (res * res), `${id} is nearly empty`).toBeGreaterThan(150);
      for (const c of s.px) if (c) expect(allowed.has(c), `${id}: ${c}`).toBe(true);
    }
  });
});
