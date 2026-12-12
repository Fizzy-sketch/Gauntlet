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
      expect(s.px.length, id).toBe(SPRITE_W * SPRITE_H);
      expect(s.px.filter(Boolean).length, `${id} is nearly empty`).toBeGreaterThan(150);
      for (const c of s.px) if (c) expect(allowed.has(c), `${id}: ${c}`).toBe(true);
    }
  });
});
