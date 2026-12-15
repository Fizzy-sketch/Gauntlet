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

  it('buys back every rarity for less than it costs, so buying to sell never pays', () => {
    const sell: Record<string, number> = shop.sell.prices;
    const market: Record<string, number> = shop.market.prices;
    for (const r of rarities) {
      expect(sell[r], `${r} needs a sell price`).toBeGreaterThan(0);
      if (market[r] !== undefined) expect(sell[r], r).toBeLessThan(market[r] ?? 0);
    }
    for (const crate of shop.crates) {
      const odds: Record<string, number> = crate.odds;
      const back = Object.entries(odds).reduce((sum, [r, chance]) => sum + (chance / 100) * (sell[r] ?? 0), 0);
      expect(back, crate.id).toBeLessThan(crate.price / 2);
    }
  });

  it('lets every crate drop every crate-only rarity', () => {
    for (const crate of shop.crates) {
      const odds: Record<string, number> = crate.odds;
      for (const r of shop.crateOnlyRarities) expect(odds[r], `${crate.id}: ${r}`).toBeGreaterThan(0);
    }
  });

  it('pays per level, more each level, and more for a mini boss and the boss', () => {
    const { battleWin, miniBossWin, bossWin, waveDrop } = economy.rewards;
    const { levels, wavesPerBattle } = economy.run;
    for (const table of [battleWin, miniBossWin, waveDrop.min, waveDrop.max]) expect(table.length).toBe(levels);
    battleWin.forEach((win, i) => {
      const low = waveDrop.min[i] ?? 0;
      const high = waveDrop.max[i] ?? 0;
      expect(high, `level ${i + 1} wave range`).toBeGreaterThanOrEqual(low);
      const best = wavesPerBattle * high + win;
      expect(miniBossWin[i] ?? 0, `level ${i + 1} mini boss`).toBeGreaterThan(best);
      if (i > 0) expect(win).toBeGreaterThan(battleWin[i - 1] ?? 0);
    });
    expect(bossWin).toBeGreaterThan(Math.max(...miniBossWin));
    const worstFirstBattle = wavesPerBattle * (waveDrop.min[0] ?? 0) + (battleWin[0] ?? 0);
    const cheapestCard = Math.min(...Object.values(shop.market.prices));
    expect(worstFirstBattle, 'the first battle should buy the cheapest card').toBeGreaterThanOrEqual(cheapestCard);
    const { share } = economy.rewards.repeatShare;
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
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
