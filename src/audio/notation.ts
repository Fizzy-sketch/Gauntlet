// Song notation: one token per sixteenth step. Owner: unassigned (DESIGN.md O-8).
export const STEPS_PER_BAR = 16;
export const HOLD = '-';
export const REST = '.';
export const DRUMS = ['k', 's', 'h'] as const;

export type Drum = (typeof DRUMS)[number];
export type NoteEvent = { step: number; length: number; midi: number[] };
export type DrumEvent = { step: number; drum: Drum };

const NOTE = /^([A-G])(#|b)?(\d)$/;
const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function tokens(bar: string): string[] {
  return bar.trim().split(/\s+/);
}

export function toMidi(name: string): number {
  const match = NOTE.exec(name);
  if (!match) throw new Error(`not a note: ${name}`);
  const [, letter = '', accidental, octave = ''] = match;
  const base = SEMITONES[letter];
  if (base === undefined) throw new Error(`not a note letter: ${letter}`);
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return 12 * (Number(octave) + 1) + base + shift;
}

export function toHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function parseNotes(bars: readonly string[]): NoteEvent[] {
  const events: NoteEvent[] = [];
  let open: NoteEvent | undefined;
  tokens(bars.join(' ')).forEach((token, step) => {
    if (token === HOLD) {
      if (!open) throw new Error(`hold with no note before it at step ${step}`);
      open.length += 1;
      return;
    }
    if (token === REST) {
      open = undefined;
      return;
    }
    open = { step, length: 1, midi: token.split('+').map(toMidi) };
    events.push(open);
  });
  return events;
}

export function parseDrums(bars: readonly string[]): DrumEvent[] {
  const events: DrumEvent[] = [];
  tokens(bars.join(' ')).forEach((token, step) => {
    if (token === REST) return;
    const drum = DRUMS.find((d) => d === token);
    if (!drum) throw new Error(`not a drum: ${token} at step ${step}`);
    events.push({ step, drum });
  });
  return events;
}
