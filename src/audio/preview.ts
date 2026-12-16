// Dev preview of the music. Owner: unassigned (DESIGN.md O-8). Number keys pick a song, Space stops, S switches the style.
import {
  type CratePull,
  type CrateReelPlan,
  createMusicPlayer,
  playCrateReveal,
  playSfx,
  SONGS,
  SOUND_STYLES,
  type Song,
} from './index';

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} missing`);
  return found;
}

const list = element<HTMLDivElement>('#songs');
const status = element<HTMLParagraphElement>('#status');
const volume = element<HTMLInputElement>('#volume');
const player = createMusicPlayer();
const buttons = new Map<Song, HTMLButtonElement>();
const styleButton = element<HTMLButtonElement>('#style');
const STYLE_NAMES = { snes: 'SNES', 'game-boy': 'Game Boy' } as const;

function switchStyle(): void {
  const next = SOUND_STYLES[(SOUND_STYLES.indexOf(player.style) + 1) % SOUND_STYLES.length] ?? 'snes';
  player.setStyle(next);
  styleButton.textContent = `Sound: ${STYLE_NAMES[next]} (S to switch)`;
}
styleButton.addEventListener('click', switchStyle);

function show(): void {
  for (const [song, button] of buttons) button.setAttribute('aria-pressed', String(player.playing === song));
}

function play(song: Song): void {
  player.setVolume(Number(volume.value));
  player.play(song);
  show();
}

SONGS.forEach((song, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${i + 1}. ${song.title} (${song.id}, ${song.bpm} bpm)`;
  button.addEventListener('click', () => play(song));
  buttons.set(song, button);
  list.append(button);
});

const REEL_MS = 4200;
const CRATE_PLAN: CrateReelPlan = {
  shakeMs: 400,
  landMs: 500,
  jackpotHoldMs: 700,
  cards: 34,
  travel: (ms) => 1 - (1 - Math.min(1, Math.max(0, ms / REEL_MS))) ** 3,
  endsAt: () => REEL_MS,
};
const crateRow = element<HTMLDivElement>('#crate');
const PULLS: readonly [string, CratePull][] = [
  ['Commodity', { tier: 1 }],
  ['Opportunistic', { tier: 2 }],
  ['Targeted', { tier: 3 }],
  ['Advanced', { tier: 4 }],
  ['Persistent (crate only)', { tier: 5 }],
  ['Zero-Day (crate only)', { tier: 6 }],
  ['Targeted, festive foil', { tier: 3, foil: true }],
  ['Jackpot: foil Zero-Day', { tier: 6, foil: true, jackpot: true }],
];
for (const [label, pull] of PULLS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `Open crate: ${label}`;
  button.addEventListener('click', () => playCrateReveal(CRATE_PLAN, pull));
  crateRow.append(button);
}

const typeButton = document.createElement('button');
typeButton.type = 'button';
typeButton.textContent = 'Win screen typing';
typeButton.addEventListener('click', () => {
  for (let i = 0; i < 12; i++) playSfx('type-key', { delaySec: i * 0.07 });
});
crateRow.append(typeButton);

element<HTMLButtonElement>('#stop').addEventListener('click', () => {
  player.stop();
  show();
});
volume.addEventListener('input', () => player.setVolume(Number(volume.value)));
window.addEventListener('keydown', (event) => {
  const song = SONGS[Number(event.key) - 1];
  if (song) play(song);
  if (event.key === 's') switchStyle();
  if (event.key === ' ') {
    event.preventDefault();
    player.stop();
    show();
  }
});

window.setInterval(() => {
  const song = player.playing;
  status.textContent = song ? `${song.title}, bar ${player.bar + 1}` : 'Stopped.';
}, 100);
