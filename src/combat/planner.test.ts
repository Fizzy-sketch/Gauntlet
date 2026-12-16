import { describe, expect, it } from 'vitest';
import rules from '../cards/card-rules.json';
import { mulberry32 } from '../shop';
import { cardById, createFight, enemiesAt, enemyById } from './fight';
import { planTurn } from './planner';
import { clearRate } from './simulate';

const STARTER = rules.starterDeckProposal.cards
  .flatMap((entry) => Array<string>(entry.count).fill(entry.id))
  .map(cardById);

describe('the player with a plan', () => {
  it('places only cards it can pay for and leaves the turn to be ended', () => {
    const fight = createFight({ deck: STARTER, enemy: enemyById('stand-in-waf'), rng: mulberry32(4) });
    planTurn(fight);
    expect(fight.bandwidth).toBeGreaterThanOrEqual(0);
    expect(fight.turn).toBe(1);
    expect(fight.stage.length).toBeGreaterThan(0);
  });

  it('wins a mini boss at least as often as the player who answers the moves, with the same deck', () => {
    const [enemy] = enemiesAt('level-1-mini-boss');
    if (!enemy) throw new Error('Level 1 has no mini boss');
    const plans = clearRate(STARTER, enemy, 60, mulberry32(11), [], 'plans');
    const answers = clearRate(STARTER, enemy, 60, mulberry32(11), [], 'answers');
    expect(plans.winRate).toBeGreaterThanOrEqual(answers.winRate);
  });

  it('gives the same answer for the same seed', () => {
    const enemy = enemyById('stand-in-waf');
    expect(clearRate(STARTER, enemy, 10, mulberry32(3), [], 'plans')).toEqual(
      clearRate(STARTER, enemy, 10, mulberry32(3), [], 'plans'),
    );
  });
});
