// Public parts of the boss area. Owner: Tony.
import bossFile from './boss.json';

export type Boss = typeof bossFile.boss;

export const BOSS: Boss = bossFile.boss;
