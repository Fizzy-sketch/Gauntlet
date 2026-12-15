// Plays the shop music in the game and adds the Sound part of the Menu. Owner: unassigned (DESIGN.md O-8).
import { setCrateSoundsMuted, setCrateSoundsVolume } from './crate-sfx';
import { createMusicPlayer } from './player';
import { CRATES, SHOP, SONGS, type Song } from './songs';

const VOLUME = 0.4;
const SETTINGS_KEY = 'gauntlet-sound';
const CAN_PLAY = typeof window !== 'undefined' && 'AudioContext' in window;
const player = createMusicPlayer();
let muted = false;
let ducked = false;
let musicLevel = 0.8;
let effectsLevel = 1;

function applyVolume(): void {
  if (CAN_PLAY) player.setVolume(muted || ducked ? 0 : VOLUME * musicLevel);
}

function play(song: Song): void {
  if (!CAN_PLAY || player.playing === song) return;
  player.play(song);
}

export function playShopMusic(tab?: string): void {
  play(tab === 'crates' ? CRATES : SHOP);
}

export function playMiniBossMusic(level: number | null): void {
  const song = SONGS.find((s) => s.kind === 'mini-boss' && s.level === `level-${level}`);
  if (song) play(song);
  else stopMusic();
}

export function duckMusic(on: boolean): void {
  ducked = on;
  applyVolume();
}

export function stopMusic(): void {
  if (CAN_PLAY) player.stop();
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
  if (typeof saved.music === 'number') musicLevel = saved.music;
  if (typeof saved.effects === 'number') effectsLevel = saved.effects;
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
  slider(sliders, 'sound-music', 'Music', musicLevel, (v) => {
    musicLevel = v;
    applyVolume();
    saveSettings();
  });
  slider(sliders, 'sound-effects', 'Sound effects', effectsLevel, (v) => {
    effectsLevel = v;
    setCrateSoundsVolume(v);
    saveSettings();
  });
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
  setMuted(saved.muted === true);
  const screens = document.querySelector('#menu-screens');
  if (screens) screens.after(title, sliders, row);
  else document.querySelector('#menu nav')?.append(title, sliders, row);
}

// Browsers keep audio silent until the first click or key, so the song that was asked for starts again then.
function unlock(): void {
  const song = player.playing;
  if (song) player.play(song);
}

if (CAN_PLAY) {
  player.setVolume(VOLUME * musicLevel);
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });
  if (document.querySelector('#menu')) addSoundMenu();
}
