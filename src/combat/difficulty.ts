// An enemy at the difficulty of the run: less health, and smaller moves, on easier runs (DESIGN.md, D-102). A mode can give the mini bosses and the world boss numbers of their own, and one number for each level (D-106). The numbers are Cameron (aqua)'s, in src/economy/difficulty.json. Owner: Cameron (lead).
import { type DifficultyId, difficultyOf, type Scale } from '../economy/difficulty';
import type { EnemyDef } from './fight';

const SCALED_MOVES = new Set(['detect', 'trace', 'shield', 'heal', 'throttle']);

// Where the enemy fights: the kind of the stop and its level, from 1. Without it the enemy is one of a regular battle of level 1.
export interface StopOf {
  readonly kind: 'battle' | 'mini-boss' | 'boss';
  readonly level: number;
}

function at(scale: Scale, level: number): number {
  if (typeof scale === 'number') return scale;
  return scale[Math.max(0, Math.min(scale.length, level) - 1)] ?? 1;
}

export function tuneEnemy(enemy: EnemyDef, difficulty?: DifficultyId, stop?: StopOf): EnemyDef {
  const tuning = difficultyOf(difficulty);
  if (!tuning) return enemy;
  const own = stop?.kind === 'boss' ? tuning.boss : stop?.kind === 'mini-boss' ? tuning.miniBoss : undefined;
  const level = stop?.level ?? 1;
  const health = at(own?.health ?? tuning.enemyHealth, level);
  const moves = at(own?.moves ?? tuning.enemyMoves, level);
  const scaled = (amount: number, by: number) => (amount > 0 ? Math.max(1, Math.round(amount * by)) : amount);
  return {
    ...enemy,
    hp: scaled(enemy.hp, health),
    moves: enemy.moves.map((move) =>
      SCALED_MOVES.has(move.kind) ? { ...move, amount: scaled(move.amount, moves) } : move,
    ),
  };
}
