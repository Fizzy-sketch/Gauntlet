// An enemy at the difficulty of the run: less health, and smaller moves, on easier runs (DESIGN.md, D-102). The numbers are Cameron (aqua)'s, in src/economy/difficulty.json. Owner: Cameron (lead).
import { type DifficultyId, difficultyOf } from '../economy/difficulty';
import type { EnemyDef } from './fight';

const SCALED_MOVES = new Set(['detect', 'trace', 'shield', 'heal', 'throttle']);

export function tuneEnemy(enemy: EnemyDef, difficulty?: DifficultyId): EnemyDef {
  const tuning = difficultyOf(difficulty);
  if (!tuning) return enemy;
  const scaled = (amount: number, by: number) => (amount > 0 ? Math.max(1, Math.round(amount * by)) : amount);
  return {
    ...enemy,
    hp: scaled(enemy.hp, tuning.enemyHealth),
    moves: enemy.moves.map((move) =>
      SCALED_MOVES.has(move.kind) ? { ...move, amount: scaled(move.amount, tuning.enemyMoves) } : move,
    ),
  };
}
