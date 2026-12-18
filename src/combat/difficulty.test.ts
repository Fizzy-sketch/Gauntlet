import { describe, expect, it } from 'vitest';
import { tuneEnemy } from './difficulty';
import { enemyById } from './fight';

describe('tuneEnemy', () => {
  const enemy = enemyById('fortigate');

  it('leaves the enemy as it is without a difficulty, and on hard', () => {
    expect(tuneEnemy(enemy)).toBe(enemy);
    expect(tuneEnemy(enemy, 'hard')).toEqual(enemy);
  });

  it('gives an easier enemy less health and smaller moves, never below 1', () => {
    const easy = tuneEnemy(enemy, 'easy');
    expect(easy.hp).toBeLessThan(enemy.hp);
    easy.moves.forEach((move, i) => {
      const was = enemy.moves[i]?.amount ?? 0;
      expect(move.amount).toBeLessThanOrEqual(was);
      if (was > 0) expect(move.amount).toBeGreaterThanOrEqual(1);
    });
  });
});
