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

  it('gives the enemy of an easy run smaller moves, never below 1, and more health for a longer fight', () => {
    const stop = { kind: 'battle', level: 4 } as const;
    const easy = tuneEnemy(enemy, 'easy', stop);
    expect(easy.hp).toBeGreaterThan(enemy.hp);
    easy.moves.forEach((move, i) => {
      const was = enemy.moves[i]?.amount ?? 0;
      expect(move.amount).toBeLessThanOrEqual(was);
      if (was > 0) expect(move.amount).toBeGreaterThanOrEqual(1);
    });
    expect(easy.moves.some((move, i) => move.amount < (enemy.moves[i]?.amount ?? 0))).toBe(true);
  });

  it('gives a mini boss and the world boss numbers of their own, by level', () => {
    const tuning = difficultyOf('easy');
    const boss = enemyById('hsiawen-hull');
    const health = (scale: number | readonly number[] | undefined, level: number) =>
      typeof scale === 'number' ? scale : (scale?.[level - 1] ?? 1);
    expect(tuneEnemy(boss, 'easy', { kind: 'boss', level: 4 }).hp).toBe(
      Math.round(boss.hp * health(tuning?.boss?.health, 4)),
    );
    const mini = enemyById('sentinellabs');
    expect(tuneEnemy(mini, 'easy', { kind: 'mini-boss', level: 3 }).hp).toBe(
      Math.round(mini.hp * health(tuning?.miniBoss?.health, 3)),
    );
    expect(tuneEnemy(mini, 'easy', { kind: 'battle', level: 3 }).hp).toBe(
      Math.round(mini.hp * health(tuning?.enemyHealth, 3)),
    );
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
