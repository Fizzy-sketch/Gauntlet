// Shop rule checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import economy from '../economy/economy.json';
import shop from './shop.json';
import {
  buyFromShelf,
  crateById,
  deckOf,
  jackpotOneIn,
  mulberry32,
  newState,
  openCrate,
  payWin,
  pickRarity,
  REEL_LENGTH,
  REEL_MS,
  REEL_SKIP_MS,
  REEL_WIN,
  reelEndsAt,
  reelTravel,
  repeatPay,
  reroll,
  rollWaveDrop,
  sellCard,
  sellPrice,
  starsFor,
  turnBonus,
  winReward,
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

  it('rolls the card of a crate when it is paid for, before the reel moves', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const state = newState(mulberry32(seed));
      state.cookies = 60;
      const pull = openCrate(state, 'stocking-stuffer', mulberry32(seed));
      if (!pull) throw new Error('crate did not open');
      expect(state.owned[pull.card.id]?.count, `seed ${seed}`).toBeGreaterThanOrEqual(1);
      expect(pull.reel[REEL_WIN]?.id).toBe(pull.card.id);
      expect(Math.abs(pull.offset), `seed ${seed}`).toBeLessThan(0.5);
    }
  });

  it('keeps the winning card off the marker until late in the reel', () => {
    const underMarker = (ms: number) => Math.round(reelTravel(ms) * REEL_WIN);
    expect(underMarker(REEL_MS * 0.7)).toBeLessThan(REEL_WIN);
    expect(underMarker(REEL_MS)).toBe(REEL_WIN);
  });

  it('runs the rest of the reel fast on a skip, and ends on the same card', () => {
    for (const skippedAt of [0, 300, 900, 1500]) {
      let last = 0;
      for (let ms = 0; ms <= REEL_MS; ms += 20) {
        const travel = reelTravel(ms, skippedAt);
        expect(travel, `skip ${skippedAt} at ${ms}`).toBeGreaterThanOrEqual(last);
        last = travel;
      }
      expect(reelTravel(skippedAt, skippedAt)).toBeCloseTo(reelTravel(skippedAt));
      expect(reelEndsAt(skippedAt)).toBe(Math.min(REEL_MS, skippedAt + REEL_SKIP_MS));
      expect(reelTravel(reelEndsAt(skippedAt), skippedAt)).toBeCloseTo(1);
    }
    expect(reelEndsAt()).toBe(REEL_MS);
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
      state.cookies = crateById('nightmare-eclipse').price;
      const pull = openCrate(state, 'nightmare-eclipse', rng);
      if (!pull) throw new Error('crate did not open');
      const expected = pull.foil && pull.card.rarity === 'zero-day';
      expect(pull.jackpot, `seed ${seed}`).toBe(expected);
      expect(state.cookies, `seed ${seed}`).toBe(expected ? shop.unboxing.jackpot.bonusCookies : 0);
      if (pull.jackpot) jackpots += 1;
    }
    expect(jackpots).toBeGreaterThan(0);
    expect(jackpotOneIn(crateById('nightmare-eclipse'))).toBe(143);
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

  it('pays a battle, a mini boss and the boss by level, plus the turn bonus', () => {
    expect(winReward('battle', 1)).toBe(36);
    expect(winReward('battle', 4)).toBe(63);
    expect(winReward('mini-boss', 1)).toBe(110);
    expect(winReward('mini-boss', 4)).toBe(195);
    expect(winReward('boss', 4)).toBe(400);
    expect(winReward('battle', 2, 5)).toBe(45 + 31);
  });

  it('pays the turn bonus of the first ring the winning turn fits', () => {
    expect(turnBonus(1, 1)).toBe(40);
    expect(turnBonus(1, 3)).toBe(40);
    expect(turnBonus(1, 4)).toBe(25);
    expect(turnBonus(1, 5)).toBe(25);
    expect(turnBonus(1, 6)).toBe(10);
    expect(turnBonus(1, 7)).toBe(10);
    expect(turnBonus(1, 8)).toBe(0);
    expect(turnBonus(4, 3)).toBe(70);
  });

  it('never pays a slower win more than a faster one', () => {
    for (const level of [1, 2, 3, 4]) {
      for (let turns = 1; turns < 12; turns++) {
        expect(turnBonus(level, turns + 1), `level ${level}, turn ${turns}`).toBeLessThanOrEqual(
          turnBonus(level, turns),
        );
      }
    }
  });

  it('pays a won fight into the state and lists where the Cookies came from', () => {
    const rng = mulberry32(3);
    const state = newState(rng);
    const before = state.cookies;
    const pay = payWin(state, 'battle', 2, { turns: 5, cookiesFromCards: 7 }, rng);
    expect(pay).toMatchObject({ win: 45, speed: 31, cards: 7, share: 1 });
    expect(pay.drop).toBeGreaterThanOrEqual(economy.rewards.waveDrop.min[1] ?? 0);
    expect(pay.drop).toBeLessThanOrEqual(economy.rewards.waveDrop.max[1] ?? 0);
    expect(pay.total).toBe(45 + 31 + 7 + pay.drop);
    expect(state.cookies).toBe(before + pay.total);
    expect(pay.bank).toBe(state.cookies);
  });

  it('pays one drop for each wave of a battle, and gives the rings of the turn bonus more turns', () => {
    const rng = mulberry32(3);
    const state = newState(rng);
    const pay = payWin(state, 'battle', 2, { turns: 9, cookiesFromCards: 0, waves: 4 }, rng);
    expect(pay.drop).toBeGreaterThanOrEqual(4 * (economy.rewards.waveDrop.min[1] ?? 0));
    expect(pay.drop).toBeLessThanOrEqual(4 * (economy.rewards.waveDrop.max[1] ?? 0));
    const grown = 3 * economy.rewards.turnBonus.perWave;
    expect(turnBonus(1, 3 + grown, 4)).toBe(turnBonus(1, 3));
    expect(turnBonus(1, 7 + grown, 4)).toBe(turnBonus(1, 7));
    expect(turnBonus(1, 8 + grown, 4)).toBe(0);
    expect(pay.speed).toBe(turnBonus(2, 9, 4));
  });

  it('pays the repeat share, rounded down, for a fight that was already paid for', () => {
    const rng = mulberry32(3);
    const state = newState(rng);
    const before = state.cookies;
    const pay = payWin(state, 'mini-boss', 1, { turns: 3, cookiesFromCards: 25 }, rng, true);
    const full = 110 + 40 + 25 + pay.drop;
    expect(pay.share).toBe(economy.rewards.repeatShare.share);
    expect(pay.total).toBe(Math.floor(full * economy.rewards.repeatShare.share));
    expect(state.cookies).toBe(before + pay.total);
  });

  it('rolls every wave drop inside the range of its level and reaches both ends', () => {
    const rng = mulberry32(5);
    for (const level of [1, 2, 3, 4]) {
      const seen = new Set<number>();
      for (let i = 0; i < 400; i++) seen.add(rollWaveDrop(level, rng));
      const low = economy.rewards.waveDrop.min[level - 1] ?? 0;
      const high = economy.rewards.waveDrop.max[level - 1] ?? 0;
      expect(Math.min(...seen), `level ${level}`).toBe(low);
      expect(Math.max(...seen), `level ${level}`).toBe(high);
    }
  });

  it('pays a quarter for a wave or a win that was already paid', () => {
    expect(repeatPay(40)).toBe(10);
    expect(repeatPay(7)).toBe(1);
  });

  it('sells one copy for its price, and takes the card out of the deck after the last one', () => {
    const state = newState(mulberry32(5));
    const card = cardsFile.cards.find((c) => c.rarity === 'targeted');
    if (!card) throw new Error('no Targeted card');
    state.owned[card.id] = { count: 2, foil: true };
    state.cookies = 0;
    expect(sellCard(state, card)).toBe(sellPrice(card));
    expect(state.owned[card.id]).toEqual({ count: 1, foil: true });
    expect(deckOf(state, ['exploit-kit'])).toEqual(['exploit-kit', card.id]);
    sellCard(state, card);
    expect(state.owned[card.id]).toBeUndefined();
    expect(deckOf(state, ['exploit-kit'])).toEqual(['exploit-kit']);
    expect(state.cookies).toBe(2 * sellPrice(card));
    expect(sellCard(state, card)).toBe(0);
    expect(state.cookies).toBe(2 * sellPrice(card));
  });
});
