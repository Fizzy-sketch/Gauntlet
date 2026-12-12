// Shop rule checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import shop from './shop.json';
import {
  buyFromShelf,
  crateById,
  deckOf,
  jackpotOneIn,
  levelReward,
  mulberry32,
  newState,
  openCrate,
  pickRarity,
  REEL_LENGTH,
  REEL_WIN,
  reroll,
  starsFor,
} from './shop-logic';

describe('shop logic', () => {
  it('rolls rarities close to the posted odds', () => {
    const rng = mulberry32(7);
    const odds: Record<string, number> = crateById('holiday-haul').odds;
    const seen: Record<string, number> = {};
    const N = 400000;
    for (let i = 0; i < N; i++) {
      const r = pickRarity(odds, rng);
      seen[r] = (seen[r] ?? 0) + 1;
    }
    for (const [rarity, pct] of Object.entries(odds)) {
      expect(Math.abs(((seen[rarity] ?? 0) / N) * 100 - pct), rarity).toBeLessThan(0.3);
    }
  });

  it('never puts a crate-only card on the market shelf', () => {
    const rng = mulberry32(11);
    const state = newState(rng);
    for (let i = 0; i < 500; i++) {
      state.cookies = 1000;
      reroll(state, rng);
      for (const card of state.shelf) expect(shop.crateOnlyRarities, card?.id).not.toContain(card?.rarity);
    }
  });

  it('charges for purchases and refuses them when Cookies run short', () => {
    const rng = mulberry32(3);
    const state = newState(rng);
    state.cookies = 0;
    expect(buyFromShelf(state, 0)).toBeNull();
    expect(openCrate(state, 'stocking-stuffer', rng)).toBeNull();
    expect(reroll(state, rng)).toBe(false);

    state.cookies = 60;
    const pull = openCrate(state, 'stocking-stuffer', rng);
    expect(pull).not.toBeNull();
    expect(state.cookies).toBe(0);
    expect(pull?.reel.length).toBe(REEL_LENGTH);
    expect(pull?.reel[REEL_WIN]?.id).toBe(pull?.card.id);
  });

  it('guarantees Targeted or better once the pity timer is full', () => {
    const good = new Set(['targeted', 'advanced', 'persistent', 'zero-day']);
    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      const state = newState(rng);
      state.cookies = 1000;
      state.pity = shop.unboxing.pity.opensWithoutHit;
      const pull = openCrate(state, 'stocking-stuffer', rng);
      expect(good.has(pull?.card.rarity ?? ''), `seed ${seed}: ${pull?.card.rarity}`).toBe(true);
      expect(state.pity).toBe(0);
    }
  });

  it('pays the jackpot bonus only for a foil Zero-Day', () => {
    let jackpots = 0;
    for (let seed = 1; seed <= 3000; seed++) {
      const rng = mulberry32(seed);
      const state = newState(rng);
      state.cookies = 500;
      const pull = openCrate(state, 'nightmare-eclipse', rng);
      if (!pull) throw new Error('crate did not open');
      const expected = pull.foil && pull.card.rarity === 'zero-day';
      expect(pull.jackpot, `seed ${seed}`).toBe(expected);
      expect(state.cookies, `seed ${seed}`).toBe(expected ? shop.unboxing.jackpot.bonusCookies : 0);
      if (pull.jackpot) jackpots += 1;
    }
    expect(jackpots).toBeGreaterThan(0);
    expect(jackpotOneIn(crateById('nightmare-eclipse'))).toBe(286);
  });

  it('adds every card bought or pulled to the starter deck', () => {
    const rng = mulberry32(21);
    const state = newState(rng);
    state.cookies = 1000;
    const bought = buyFromShelf(state, 0);
    const pulled = openCrate(state, 'stocking-stuffer', rng);
    const deck = deckOf(state, ['exploit-kit', 'port-scanner']);
    expect(deck.slice(0, 2)).toEqual(['exploit-kit', 'port-scanner']);
    expect(deck.length).toBe(4);
    expect(deck).toContain(bought?.card.id);
    expect(deck).toContain(pulled?.card.id);
  });

  it('turns duplicates into stars', () => {
    expect([1, 2, 3, 4, 5, 9].map(starsFor)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('pays more for a boss and adds the efficiency bonuses', () => {
    expect(levelReward(1, 1)).toBe(40);
    expect(levelReward(1, 5)).toBe(120);
    expect(levelReward(4, 5)).toBe(210);
    expect(levelReward(2, 3, 2, 1)).toBe(50 + 10 + 5);
  });
});
