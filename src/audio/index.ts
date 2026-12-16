// Public parts of the sound. Owner: unassigned (DESIGN.md O-8).
export {
  type CratePull,
  type CrateReelPlan,
  type CrateReveal,
  playCrateReveal,
  playGameOver,
  reelTickTimesMs,
  setCrateSoundsMuted,
  setCrateSoundsVolume,
} from './crate-sfx';
export {
  duckMusic,
  effectsVolume,
  lowerMusic,
  musicVolume,
  playFightMusic,
  playFightSounds,
  playGameOverSound,
  playMapMusic,
  playShopMusic,
  playWinMusic,
  setEffectsVolume,
  setMusicVolume,
  stopMusic,
} from './game-music';
export type { MusicPlayer, SoundStyle } from './player';
export { createMusicPlayer, SOUND_STYLES } from './player';
export {
  CREATURE_IDS,
  type FightSfxEvent,
  type LaserCue,
  playCoverWarning,
  playEnemySfx,
  playFightSfx,
  playLaserCues,
  playSfx,
  SFX_IDS,
  type SfxId,
  type SfxOptions,
  setSfxMuted,
  setSfxVolume,
} from './sfx';
export type { Section, Song, SongKind } from './songs';
export {
  CRATES,
  FINAL_APPROACH,
  FINAL_BOSS,
  FIREWALL_RIDGE,
  FIREWALL_RIDGE_BATTLE,
  FIREWALL_RIDGE_MINI_BOSS,
  NULL_ROUTE_BATTLE,
  NULL_ROUTE_MINI_BOSS,
  NULL_ROUTE_WASTES,
  PROXY_MARSH,
  PROXY_MARSH_BATTLE,
  PROXY_MARSH_MINI_BOSS,
  SHOP,
  SONGS,
  SUBNET_SPRAWL,
  SUBNET_SPRAWL_BATTLE,
  SUBNET_SPRAWL_MINI_BOSS,
  WIN,
} from './songs';
