import { describe, expect, it } from 'vitest';
import { BOSS_STOP, runRates } from './run-rates';

// The world boss is tuned for a player with a plan to win about one time in three on Hard (docs/COMBAT.md, The world
// boss). The test plays few runs, so its range is wider than the target.
const BOSS_RATE = { least: 0.17, most: 0.5 };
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

  it('keeps the world boss of Hard inside its range for a player with a plan, and out of reach for one without', () => {
    const boss = (rates: ReturnType<typeof runRates>) => rates.at(-1)?.winRate ?? -1;
    const planned = boss(
      runRates({ habit: 'mixed', player: 'plans', deck: 'against', difficulty: 'hard' }, RUNS, 1000),
    );
    const blind = boss(
      runRates({ habit: 'mixed', player: 'answers', deck: 'strongest', difficulty: 'hard' }, RUNS, 1000),
    );
    expect(planned).toBeGreaterThanOrEqual(BOSS_RATE.least);
    expect(planned).toBeLessThanOrEqual(BOSS_RATE.most);
    expect(blind).toBeLessThan(BOSS_RATE.least);
  }, 60_000);
});
