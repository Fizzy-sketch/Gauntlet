// Plays a song in a sound style, scheduled a little ahead on the audio clock. Owner: unassigned (DESIGN.md O-8).
import { gameBoyKit } from './game-boy';
import type { Kit, KitMaker } from './kit';
import { type DrumEvent, type NoteEvent, parseDrums, parseNotes, STEPS_PER_BAR, tokens } from './notation';
import { snesKit } from './snes';
import type { Section, Song } from './songs';

const LOOKAHEAD_SEC = 0.12;
const TICK_MS = 25;

export const SOUND_STYLES = ['snes', 'game-boy'] as const;
export type SoundStyle = (typeof SOUND_STYLES)[number];
const KITS: Record<SoundStyle, KitMaker> = { snes: snesKit, 'game-boy': gameBoyKit };

type Steps = { lead: NoteEvent[][]; harmony: NoteEvent[][]; bass: NoteEvent[][]; drums: DrumEvent[][]; length: number };

export type MusicPlayer = {
  play(song: Song, battle?: string): void;
  stop(): void;
  setVolume(volume: number): void;
  setStyle(style: SoundStyle): void;
  readonly style: SoundStyle;
  readonly playing: Song | undefined;
  readonly battle: string | undefined;
  readonly bar: number;
};

function bucket<T extends { step: number }>(events: T[], length: number): T[][] {
  const steps: T[][] = Array.from({ length }, () => []);
  for (const event of events) steps[event.step]?.push(event);
  return steps;
}

function compile(section: Section): Steps {
  const length = tokens(section.lead.join(' ')).length;
  return {
    lead: bucket(parseNotes(section.lead), length),
    harmony: bucket(parseNotes(section.harmony), length),
    bass: bucket(parseNotes(section.bass), length),
    drums: bucket(parseDrums(section.drums), length),
    length,
  };
}

export function createMusicPlayer(initialStyle: SoundStyle = 'snes'): MusicPlayer {
  let ctx: AudioContext | undefined;
  let master: GainNode | undefined;
  let timer: number | undefined;
  let current: Song | undefined;
  let currentBattle: string | undefined;
  let style = initialStyle;
  let volume = 0.5;
  let position = 0;

  function audio(): { ctx: AudioContext; out: GainNode } {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (!master) {
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    return { ctx, out: master };
  }

  function start(song: Song, battle: string | undefined): void {
    const { ctx: c, out } = audio();
    const introSection = (battle ? song.battleIntros?.[battle] : undefined) ?? song.intro;
    const intro = introSection ? compile(introSection) : undefined;
    const loop = compile(song.loop);
    const stepSec = 60 / song.bpm / 4;
    const kit: Kit = KITS[style](c, out, song, stepSec);
    position = 0;
    let nextTime = c.currentTime + 0.05;
    const tick = () => {
      while (nextTime < c.currentTime + LOOKAHEAD_SEC) {
        const inIntro = intro !== undefined && position < intro.length;
        const steps = inIntro ? intro : loop;
        const at = inIntro ? position : (position - (intro?.length ?? 0)) % loop.length;
        for (const e of steps.lead[at] ?? []) kit.lead(e, nextTime);
        for (const e of steps.harmony[at] ?? []) kit.harmony(e, nextTime);
        for (const e of steps.bass[at] ?? []) kit.bass(e, nextTime);
        for (const e of steps.drums[at] ?? []) kit.drum(e, nextTime);
        position += 1;
        nextTime += stepSec;
      }
    };
    tick();
    timer = window.setInterval(tick, TICK_MS);
  }

  function stop(): void {
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
    current = undefined;
    currentBattle = undefined;
    if (ctx && master) {
      const old = master;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      window.setTimeout(() => old.disconnect(), 400);
      master = undefined;
    }
  }

  function play(song: Song, battle?: string): void {
    stop();
    current = song;
    currentBattle = battle;
    if (!ctx && navigator.userActivation?.hasBeenActive === false) {
      const begin = () => {
        window.removeEventListener('pointerdown', begin);
        window.removeEventListener('keydown', begin);
        if (current === song && currentBattle === battle && timer === undefined) start(song, battle);
      };
      window.addEventListener('pointerdown', begin);
      window.addEventListener('keydown', begin);
      return;
    }
    start(song, battle);
  }

  return {
    play,
    stop,
    setVolume(next) {
      volume = Math.min(1, Math.max(0, next));
      if (master) master.gain.value = volume;
    },
    setStyle(next) {
      style = next;
      if (current) play(current, currentBattle);
    },
    get style() {
      return style;
    },
    get playing() {
      return current;
    },
    get battle() {
      return currentBattle;
    },
    get bar() {
      return Math.floor(position / STEPS_PER_BAR);
    },
  };
}
