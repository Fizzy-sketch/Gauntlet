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
export { duckMusic, playFightMusic, playMapMusic, playShopMusic, stopMusic } from './game-music';
export type { MusicPlayer, SoundStyle } from './player';
export { createMusicPlayer, SOUND_STYLES } from './player';
export type { Section, Song, SongKind } from './songs';
export {
  CRATES,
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
  SUBNET_SPRAWL_MINI_BOSS,
} from './songs';
