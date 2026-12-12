import { describe, expect, it } from 'vitest';
import rules from '../cards/card-rules.json';
import { cardById, enemyById } from './fight';
import { clearRate } from './simulate';

// The entry fight should be cleared about 95% of the time (docs/COMBAT.md, Difficulty targets).
const ENTRY_CLEAR_RATE = 0.9;
const FIGHTS = 500;
const STARTER = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('clear rates', () => {
  it('lets the starter deck clear the entry stand-in fight at the target rate', () => {
    const result = clearRate(STARTER.map(cardById), enemyById('stand-in-packet-filter'), FIGHTS, seeded(7));
    expect(result.winRate).toBeGreaterThanOrEqual(ENTRY_CLEAR_RATE);
  });

  it('gives the same answer for the same seed', () => {
    const deck = STARTER.map(cardById);
    const enemy = enemyById('stand-in-waf');
    expect(clearRate(deck, enemy, 50, seeded(3))).toEqual(clearRate(deck, enemy, 50, seeded(3)));
  });
});
