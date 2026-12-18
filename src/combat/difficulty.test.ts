import { describe, expect, it } from 'vitest';
import { difficultyOf } from '../economy/difficulty';
import { tuneEnemy } from './difficulty';
import { cardById, createFight, enemyById, PLAYER } from './fight';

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

  it('starts a fight with the Bandwidth of the difficulty: the most on easy, half on medium, the normal start on hard', () => {
    const start = (id: 'easy' | 'medium' | 'hard') =>
      createFight({
        deck: [cardById('sqlmap')],
        enemy,
        bandwidthStart: difficultyOf(id)?.bandwidthStart ?? 0,
      }).bandwidth;
    expect(start('easy')).toBe(PLAYER.bandwidthMax);
    expect(start('medium')).toBe(PLAYER.bandwidthMax / 2);
    expect(start('hard')).toBe(PLAYER.bandwidthStart);
    expect(createFight({ deck: [cardById('sqlmap')], enemy }).bandwidth).toBe(PLAYER.bandwidthStart);
  });
});
