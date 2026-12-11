// Shop and economy checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import shop from './shop.json';
import economy from '../economy/economy.json';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';

const rarities = new Set(rules.rarities.map((r) => r.id));
const { cards } = cardsFile;

describe('shop.json', () => {
  it('gives every crate odds for every rarity that add up to 100', () => {
    for (const crate of shop.crates) {
      expect(new Set(Object.keys(crate.odds)), crate.id).toEqual(rarities);
      const total = Object.values(crate.odds).reduce((a, b) => a + b, 0);
      expect(total, crate.id).toBeCloseTo(100, 6);
    }
  });

  it('has a card for every rarity a crate can roll', () => {
    for (const crate of shop.crates) {
      for (const [rarity, chance] of Object.entries(crate.odds)) {
        if (chance === 0) continue;
        expect(cards.some((c) => c.rarity === rarity), `${crate.id} can roll ${rarity}, but no card has it`).toBe(true);
      }
    }
  });

  it('has positive crate prices and lets a new player afford the cheapest crate', () => {
    const prices = shop.crates.map((c) => c.price);
    for (const p of prices) expect(p).toBeGreaterThan(0);
    expect(economy.startingAmount).toBeGreaterThanOrEqual(Math.min(...prices));
  });

  it('has valid pity, foil and duplicate rules', () => {
    const { pity, foil, duplicates } = shop.unboxing;
    expect(rarities.has(pity.guarantee)).toBe(true);
    expect(pity.opensWithoutHit).toBeGreaterThan(0);
    expect(foil.chance).toBeGreaterThan(0);
    expect(foil.chance).toBeLessThan(1);
    const shards = duplicates.levels.map((l) => l.totalShardsNeeded);
    expect(shards).toEqual([...shards].sort((a, b) => a - b));
  });
});
