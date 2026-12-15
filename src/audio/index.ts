// Public parts of the sound. Owner: unassigned (DESIGN.md O-8).
export {
  type CratePull,
  type CrateReelPlan,
  type CrateReveal,
  playCrateReveal,
  reelTickTimesMs,
  setCrateSoundsMuted,
  setCrateSoundsVolume,
} from './crate-sfx';
export { duckMusic, playShopMusic, stopMusic } from './game-music';
export type { MusicPlayer, SoundStyle } from './player';
export { createMusicPlayer, SOUND_STYLES } from './player';
export type { Section, Song, SongKind } from './songs';
export { CRATES, SHOP, SONGS } from './songs';
