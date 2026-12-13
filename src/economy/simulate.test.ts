// Economy checks over whole simulated runs. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import shop from '../shop/shop.json';
import economy from './economy.json';
import { type Habit, simulateRun, summarize } from './simulate';

const RUNS = 600;
const NO_BONUS = { cardsLeftInHand: 0, unspentBandwidth: 0 };
const TYPICAL = { cardsLeftInHand: 2, unspentBandwidth: 1 };
const CRATES_CHEAP_TO_DEAR: readonly Habit[] = [
  'stocking-stuffer',
  'holiday-haul',
  'krampus-crate',
  'nightmare-eclipse',
];

function incomeRange(): { low: number; high: number } {
  const { battleWin, miniBossWin, waveDrop } = economy.rewards;
  const { battlesPerLevel, wavesPerBattle } = economy.run;
  let low = 0;
  let high = 0;
  battleWin.forEach((win, i) => {
    const regular = battlesPerLevel - 1;
    low += regular * (wavesPerBattle * (waveDrop.min[i] ?? 0) + win) + (waveDrop.min[i] ?? 0) + (miniBossWin[i] ?? 0);
    high += regular * (wavesPerBattle * (waveDrop.max[i] ?? 0) + win) + (waveDrop.max[i] ?? 0) + (miniBossWin[i] ?? 0);
  });
  return { low, high };
}

describe('economy simulation', () => {
  it('pays every run an amount inside the range the reward tables allow', () => {
    const { low, high } = incomeRange();
    for (let seed = 1; seed <= 200; seed++) {
      const run = simulateRun(seed, { habit: 'market', ...NO_BONUS });
      expect(run.earned, `seed ${seed}`).toBeGreaterThanOrEqual(low);
      expect(run.earned, `seed ${seed}`).toBeLessThanOrEqual(high);
    }
  });

  it('never lets a player spend Cookies they do not have', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const run = simulateRun(seed, { habit: 'mixed', ...TYPICAL });
      expect(run.left, `seed ${seed}`).toBeGreaterThanOrEqual(0);
      expect(run.spent + run.left, `seed ${seed}`).toBe(run.earned + economy.startingAmount);
    }
  });

  it('gives a typical player about twenty new cards in a run', () => {
    const typical = summarize({ habit: 'mixed', ...TYPICAL }, RUNS);
    expect(typical.newCards).toBeGreaterThan(15);
    expect(typical.newCards).toBeLessThan(25);
    expect(typical.crates).toBeGreaterThan(6);
  });

  it('keeps crate-only cards a real chance but not a sure thing for a typical player', () => {
    const typical = summarize({ habit: 'mixed', ...TYPICAL }, RUNS);
    expect(typical.shareWithCrateOnly).toBeGreaterThan(0.15);
    expect(typical.shareWithCrateOnly).toBeLessThan(0.6);
  });

  it('rewards saving for a dearer crate with a better chance of a crate-only card', () => {
    const shares = CRATES_CHEAP_TO_DEAR.map((habit) => summarize({ habit, ...TYPICAL }, RUNS).shareWithCrateOnly);
    shares.forEach((share, i) => {
      if (i > 0) expect(share, CRATES_CHEAP_TO_DEAR[i]).toBeGreaterThan(shares[i - 1] ?? 0);
    });
  });

  it('lets a saver afford the dearest crate at least three times in a run', () => {
    const dearest = Math.max(...shop.crates.map((crate) => crate.price));
    const saver = summarize({ habit: 'nightmare-eclipse', ...NO_BONUS }, RUNS);
    expect(saver.crates).toBeGreaterThanOrEqual(3);
    expect(saver.earned + economy.startingAmount).toBeGreaterThan(dearest * 3);
  });

  it('never sells a crate-only card to a player who only uses the market', () => {
    const buyer = summarize({ habit: 'market', ...TYPICAL }, RUNS);
    expect(buyer.shareWithCrateOnly).toBe(0);
    expect(buyer.crates).toBe(0);
  });
});
