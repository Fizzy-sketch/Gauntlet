// Plays the music and fight sounds of the game and adds the Sound part of the Menu. Owner: unassigned (DESIGN.md O-8).
import { playGameOver, setCrateSoundsMuted, setCrateSoundsVolume } from './crate-sfx';
import { createMusicPlayer } from './player';
import { type FightSfxEvent, playFightSfx, playSfx, setSfxMuted, setSfxVolume } from './sfx';
import { CRATES, FINAL_APPROACH, FINAL_BOSS, SHOP, SONGS, type Song, type SongKind, WIN } from './songs';

const VOLUME = 0.4;
const LOWERED = 0.25;
const SETTINGS_KEY = 'gauntlet-sound';
const CAN_PLAY = typeof window !== 'undefined' && 'AudioContext' in window;
const player = createMusicPlayer();
let muted = false;
let ducked = false;
let lowered = false;
let musicLevel = 0.8;
let effectsLevel = 1;
let gameOverTimer: ReturnType<typeof setTimeout> | undefined;
let lostSong: { song: Song; battle: string | undefined } | undefined;

const HONEY_DONE_MS = 5000;

function cancelGameOver(): void {
  clearTimeout(gameOverTimer);
  gameOverTimer = undefined;
}

function applyVolume(): void {
  if (CAN_PLAY) player.setVolume(muted || ducked ? 0 : VOLUME * musicLevel * (lowered ? LOWERED : 1));
}

// The music steps back while a win plays, until the next song or the next round. A new round after a loss brings back the song the game over sound stopped.
export function lowerMusic(on: boolean): void {
  lowered = on;
  applyVolume();
  if (on || !lostSong) return;
  const { song, battle } = lostSong;
  lostSong = undefined;
  play(song, battle);
}

function play(song: Song, battle?: string): void {
  lostSong = undefined;
  if (!CAN_PLAY || (player.playing === song && player.battle === battle)) return;
  cancelGameOver();
  if (lowered) lowerMusic(false);
  player.play(song, battle);
}

const songOf = (kind: SongKind, level: number | null): Song | undefined =>
  SONGS.find((s) => s.kind === kind && s.level === `level-${level}`);

// The stretch of the map before the world boss has no level, and plays its own song.
export function playMapMusic(level: number | null): void {
  const song = level === null ? FINAL_APPROACH : songOf('map', level);
  if (song) play(song);
  else stopMusic();
}

export function playFightMusic(stop: { id: string; kind: string; level: number | null }): void {
  if (stop.kind === 'boss') {
    play(FINAL_BOSS);
    return;
  }
  const song = stop.kind === 'battle' || stop.kind === 'mini-boss' ? songOf(stop.kind, stop.level) : undefined;
  if (song) play(song, stop.kind === 'battle' ? stop.id : undefined);
  else stopMusic();
}

export function playShopMusic(tab?: string): void {
  play(tab === 'crates' ? CRATES : SHOP);
}

export function playWinMusic(): void {
  play(WIN);
}

export function duckMusic(on: boolean): void {
  ducked = on;
  applyVolume();
}

export function stopMusic(): void {
  cancelGameOver();
  lostSong = undefined;
  if (CAN_PLAY) player.stop();
}

export function playGameOverSound(): void {
  if (!CAN_PLAY) return;
  if (player.playing) lostSong = { song: player.playing, battle: player.battle };
  player.stop();
  playGameOver();
}

// Every fight event's sound. A loss to the final boss plays the honey drip, then the game over sound once the honey has covered the screen, and his win screen has its own fanfare.
export function playFightSounds(event: FightSfxEvent, boss: boolean): void {
  if (event.kind === 'lost') {
    if (boss) {
      stopMusic();
      playSfx('honey-drip');
      gameOverTimer = setTimeout(playGameOverSound, HONEY_DONE_MS);
    } else playGameOverSound();
  } else if (event.kind === 'won') {
    lowerMusic(true);
    if (boss) stopMusic();
    playFightSfx(event);
  } else {
    playFightSfx(event, boss);
    if (boss && event.kind === 'hit') grunt();
  }
}

const GRUNT_GAP_MS = 1300;
let gruntAt = Number.NEGATIVE_INFINITY;

// Several hits can land at once, so the boss grunts at most once in a short while.
function grunt(): void {
  const now = performance.now();
  if (now - gruntAt < GRUNT_GAP_MS) return;
  gruntAt = now;
  playSfx('boss-hurt');
}

type Settings = { music?: number; effects?: number; muted?: boolean };

function loadSettings(): Settings {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Settings;
  } catch (error) {
    console.warn('The sound settings could not be read, so the defaults are used.', error);
    return {};
  }
}

function saveSettings(): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ music: musicLevel, effects: effectsLevel, muted }));
  } catch (error) {
    console.warn('The sound settings could not be saved.', error);
  }
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function musicVolume(): number {
  return musicLevel;
}

export function effectsVolume(): number {
  return effectsLevel;
}

// The sliders of the pause menu and of the dev Menu set the same two levels, and the choice is kept in the browser.
export function setMusicVolume(level: number): void {
  musicLevel = clamp01(level);
  applyVolume();
  saveSettings();
}

export function setEffectsVolume(level: number): void {
  effectsLevel = clamp01(level);
  setCrateSoundsVolume(effectsLevel);
  setSfxVolume(effectsLevel);
  saveSettings();
}

function slider(parent: HTMLElement, id: string, text: string, value: number, change: (v: number) => void): void {
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = text;
  const input = document.createElement('input');
  input.id = id;
  input.type = 'range';
  input.min = '0';
  input.max = '100';
  input.step = '5';
  input.value = String(Math.round(value * 100));
  input.addEventListener('input', () => change(Number(input.value) / 100));
  parent.append(label, input);
}

function addSoundMenu(): void {
  const saved = loadSettings();
  const style = document.createElement('style');
  style.textContent = `
    #menu .sound-sliders { display: grid; grid-template-columns: max-content 160px; align-items: center; gap: 4px 12px; }
    #menu .sound-sliders input { accent-color: var(--g-color-primary); }
  `;
  document.head.append(style);
  const title = document.createElement('h2');
  title.textContent = 'Sound';
  const sliders = document.createElement('div');
  sliders.className = 'sound-sliders';
  slider(sliders, 'sound-music', 'Music', musicLevel, setMusicVolume);
  slider(sliders, 'sound-effects', 'Sound effects', effectsLevel, setEffectsVolume);
  const row = document.createElement('div');
  row.className = 'row';
  row.style.marginTop = '6px';
  const mute = document.createElement('button');
  mute.type = 'button';
  row.append(mute);
  const setMuted = (on: boolean): void => {
    muted = on;
    applyVolume();
    setCrateSoundsMuted(on);
    setSfxMuted(on);
    mute.textContent = on ? 'Sound off (M)' : 'Mute all (M)';
    mute.setAttribute('aria-pressed', String(on));
    saveSettings();
  };
  mute.addEventListener('click', () => setMuted(!muted));
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'm' || event.key === 'M') setMuted(!muted);
    },
    { capture: true },
  );
  setCrateSoundsVolume(effectsLevel);
  setSfxVolume(effectsLevel);
  setMuted(saved.muted === true);
  const screens = document.querySelector('#menu-screens');
  if (screens) screens.after(title, sliders, row);
  else document.querySelector('#menu nav')?.append(title, sliders, row);
}

// Browsers keep audio silent until the first click or key, so the song that was asked for starts again then.
function unlock(): void {
  const song = player.playing;
  if (song) player.play(song, player.battle);
}

{
  const saved = loadSettings();
  if (typeof saved.music === 'number') musicLevel = clamp01(saved.music);
  if (typeof saved.effects === 'number') effectsLevel = clamp01(saved.effects);
  setCrateSoundsVolume(effectsLevel);
  setSfxVolume(effectsLevel);
  muted = saved.muted === true;
  setCrateSoundsMuted(muted);
  setSfxMuted(muted);
}

if (CAN_PLAY) {
  player.setVolume(muted ? 0 : VOLUME * musicLevel);
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });
  if (document.querySelector('#menu')) addSoundMenu();
}
