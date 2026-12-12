// Keeps card code and the design contract (DESIGN.md tokens) in step. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import cyberHex from '../../design/palette/gauntlet-cyber.hex?raw';
import tokens from '../../design/tokens.json';
import { CARD_H, CARD_W } from './card-art';
import rules from './card-rules.json';
import { ACCENTS, P, SWATCHES, TYPE_COLORS } from './palette';

describe('design tokens', () => {
  it('uses the same rarity colors as DESIGN.md', () => {
    const want: Record<string, string> = tokens.colors.rarity;
    for (const r of rules.rarities) expect(r.color, r.id).toBe(want[r.id]);
  });

  it('uses the same damage type colors as DESIGN.md', () => {
    const want: Record<string, string> = tokens.colors.type;
    for (const [type, c] of Object.entries(TYPE_COLORS)) expect(c.fill, type).toBe(want[type]);
  });

  it('uses the same Cookie gold as DESIGN.md', () => {
    expect([P.amber, P.gold, P.lemon]).toEqual([
      tokens.colors.currency.deep,
      tokens.colors.currency.base,
      tokens.colors.currency.light,
    ]);
  });

  it('uses the card size from DESIGN.md', () => {
    expect([CARD_W, CARD_H]).toEqual([tokens.card.width, tokens.card.height]);
  });

  it('matches the card palette file', () => {
    const file = cyberHex
      .split('\n')
      .filter(Boolean)
      .map((h) => `#${h.trim()}`);
    expect(file).toEqual([...SWATCHES, P.void, P.night, P.deep, P.dusk, ...ACCENTS]);
  });
});
