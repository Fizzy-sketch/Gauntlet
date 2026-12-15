// Song notation checks. Owner: unassigned (DESIGN.md O-8).
import { describe, expect, it } from 'vitest';
import { parseDrums, parseNotes, toHz, toMidi } from './notation';

describe('notation', () => {
  it('puts A4 at midi 69 and 440 Hz', () => {
    expect(toMidi('A4')).toBe(69);
    expect(toHz(69)).toBe(440);
  });

  it('reads sharps and flats', () => {
    expect(toMidi('C#4')).toBe(61);
    expect(toMidi('Db4')).toBe(61);
  });

  it('extends a note with each hold and ends it at a rest', () => {
    expect(parseNotes(['C4 - - . E4 -'])).toEqual([
      { step: 0, length: 3, midi: [60] },
      { step: 4, length: 2, midi: [64] },
    ]);
  });

  it('reads a chord as one event with every pitch', () => {
    expect(parseNotes(['C4+E4+G4 -'])).toEqual([{ step: 0, length: 2, midi: [60, 64, 67] }]);
  });

  it('counts steps across bars', () => {
    expect(parseNotes(['C4 .', 'D4'])[1]?.step).toBe(2);
  });

  it('rejects a hold with no note and an unknown token', () => {
    expect(() => parseNotes(['- C4'])).toThrow();
    expect(() => parseNotes(['H4'])).toThrow();
    expect(() => parseDrums(['k x'])).toThrow();
  });

  it('reads drums and skips rests', () => {
    expect(parseDrums(['k . s h'])).toEqual([
      { step: 0, drum: 'k' },
      { step: 2, drum: 's' },
      { step: 3, drum: 'h' },
    ]);
  });
});
