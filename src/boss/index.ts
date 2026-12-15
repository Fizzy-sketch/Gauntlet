// Public parts of the boss area. Owner: Tony.
import bossFile from './boss.json';

export type Boss = typeof bossFile.boss;

export const BOSS: Boss = bossFile.boss;

export { createWinScreen } from './ending';
export {
  createFinalBossView,
  drawGameOver,
  FINAL_BOSS_ID,
  FINAL_BOSS_SIZE,
  type FinalBossView,
  gameOverDone,
} from './final-boss';
