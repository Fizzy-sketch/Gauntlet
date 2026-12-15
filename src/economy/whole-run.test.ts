// Whole-run checks with fights. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import { wholeRun } from './whole-run';

describe('whole-run simulation', () => {
  it('gives the same answer for the same seeds', () => {
    expect(wholeRun('market', 5, 9)).toEqual(wholeRun('market', 5, 9));
  });

  it('wins the first battle and grows the deck from the shop', () => {
    const rates = wholeRun('market', 40);
    expect(rates[0]?.winRate).toBeGreaterThanOrEqual(0.9);
    expect(rates.at(-1)?.deck ?? 0).toBeGreaterThan(rates[0]?.deck ?? 0);
    expect(wholeRun('none', 10).every((rate) => rate.deck === rates[0]?.deck)).toBe(true);
  });
});
