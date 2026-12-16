import { describe, expect, it } from 'vitest';
import { BOSS_STOP, runRates } from './run-rates';

// The world boss is tuned for a player with a plan to win 33% to 40% of the time (docs/COMBAT.md, The world boss). The
// test plays few runs, so its range is wider than the target.
const BOSS_RATE = { least: 0.2, most: 0.55 };
const RUNS = 60;

describe('whole runs with a deck of twenty cards', () => {
  it('gives the same answer for the same seeds', () => {
    const plan = { habit: 'market', player: 'answers', deck: 'strongest' } as const;
    expect(runRates(plan, 3, 9)).toEqual(runRates(plan, 3, 9));
  });

  it('plays the twenty stops and the world boss, and the shop adds cards', () => {
    const rates = runRates({ habit: 'mixed', player: 'answers', deck: 'strongest' }, 20);
    expect(rates).toHaveLength(21);
    expect(rates[0]?.winRate).toBeGreaterThanOrEqual(0.9);
    expect(rates.at(-1)?.stop).toBe(BOSS_STOP);
    expect(rates.at(-1)?.owned ?? 0).toBeGreaterThan(rates[0]?.owned ?? 0);
  });

  it('keeps the world boss inside its range for a player with a plan, and out of reach for one without', () => {
    const boss = (rates: ReturnType<typeof runRates>) => rates.at(-1)?.winRate ?? -1;
    const planned = boss(runRates({ habit: 'mixed', player: 'plans', deck: 'against' }, RUNS, 1000));
    const blind = boss(runRates({ habit: 'mixed', player: 'answers', deck: 'strongest' }, RUNS, 1000));
    expect(planned).toBeGreaterThanOrEqual(BOSS_RATE.least);
    expect(planned).toBeLessThanOrEqual(BOSS_RATE.most);
    expect(blind).toBeLessThan(BOSS_RATE.least);
  }, 60_000);
});
