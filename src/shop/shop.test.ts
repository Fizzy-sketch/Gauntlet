// Shop and economy checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import economy from '../economy/economy.json';
import shop from './shop.json';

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
        expect(
          cards.some((c) => c.rarity === rarity),
          `${crate.id} can roll ${rarity}, but no card has it`,
        ).toBe(true);
      }
    }
  });

  it('has positive crate prices and lets a new player afford the cheapest crate', () => {
    const prices = shop.crates.map((c) => c.price);
    for (const p of prices) expect(p).toBeGreaterThan(0);
    expect(economy.startingAmount).toBeGreaterThanOrEqual(Math.min(...prices));
  });

  it('never sells crate-only rarities in the market, and prices every rarity it does sell', () => {
    const crateOnly = new Set(shop.crateOnlyRarities);
    const prices: Record<string, number> = shop.market.prices;
    const odds: Record<string, number> = shop.market.shelfOdds;
    expect(Object.values(odds).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6);
    for (const r of rarities) {
      if (crateOnly.has(r)) {
        expect(prices[r], `${r} must not have a market price`).toBeUndefined();
        expect(odds[r], `${r} must not appear on the shelf`).toBe(0);
      } else {
        expect(prices[r], `${r} needs a market price`).toBeGreaterThan(0);
        expect(odds[r], `${r} needs a shelf chance`).toBeGreaterThan(0);
      }
    }
  });

  it('lets every crate drop every crate-only rarity', () => {
    for (const crate of shop.crates) {
      const odds: Record<string, number> = crate.odds;
      for (const r of shop.crateOnlyRarities) expect(odds[r], `${crate.id}: ${r}`).toBeGreaterThan(0);
    }
  });

  it('pays per round, more each round, and more for a boss than a level', () => {
    const { levelWin, bossWin } = economy.rewards;
    expect(levelWin.length).toBe(economy.run.rounds);
    expect(bossWin.length).toBe(economy.run.rounds);
    levelWin.forEach((pay, i) => {
      expect(bossWin[i] ?? 0, `round ${i + 1}`).toBeGreaterThan(pay);
      if (i > 0) expect(pay).toBeGreaterThan(levelWin[i - 1] ?? 0);
    });
    const cheapestCard = Math.min(...Object.values(shop.market.prices));
    expect(levelWin[0] ?? 0, 'a round 1 win should buy the cheapest card').toBeGreaterThanOrEqual(cheapestCard);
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
