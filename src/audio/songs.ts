// The music of the shop, written as original chiptune. Owner: unassigned (DESIGN.md O-8).
export type Section = { lead: string[]; harmony: string[]; bass: string[]; drums: string[] };
export type SongKind = 'shop' | 'crate';
export type Song = {
  id: string;
  kind: SongKind;
  title: string;
  bpm: number;
  echo?: number;
  intro?: Section;
  loop: Section;
};

const bounce = (low: string, high: string, fifth: string) =>
  `${low} - ${high} - ${fifth} - ${high} - ${low} - ${high} - ${fifth} - ${high} -`;
const bars = (bar: string) => Array.from({ length: 8 }, () => bar);

const comp = (chord: string) => `${chord} - - . . . ${chord} - . . . . ${chord} - . .`;
const walk = (a: string, b: string, c: string, d: string) => `${a} - - . ${b} - - . ${c} - - . ${d} - - .`;
const FMAJ7 = 'F3+A3+C4+E4';
const DM7 = 'D3+F3+A3+C4';
const GM7 = 'G3+Bb3+D4+F4';
const C7 = 'G3+Bb3+C4+E4';
const AM7 = 'A3+C4+E4+G4';
const D7 = 'A3+C4+D4+F#4';

export const SHOP: Song = {
  id: 'shop',
  kind: 'shop',
  title: 'Cookie Exchange',
  bpm: 112,
  loop: {
    lead: [
      'A5 - - G5 - - F5 - C5 - - - D5 - F5 -',
      'E5 - - D5 - - C5 - A4 - - - . . . .',
      'Bb4 - - D5 - - F5 - A5 - - - G5 - F5 -',
      'E5 - - - - - G5 - C5 - - - . . E5 F5',
      'G5 - - E5 - - C5 - E5 - G5 - B5 - A5 -',
      'F#5 - - A5 - - C6 - A5 - - - F#5 - D5 -',
      'F5 - - D5 - - Bb4 - D5 - F5 - A5 - G5 -',
      'F5 - - - E5 - - - . . . . C5 - - -',
    ],
    harmony: [FMAJ7, DM7, GM7, C7, AM7, D7, GM7, C7].map(comp),
    bass: [
      walk('F2', 'A2', 'C3', 'E3'),
      walk('D2', 'F2', 'A2', 'C3'),
      walk('G2', 'Bb2', 'D3', 'F3'),
      walk('C3', 'Bb2', 'G2', 'E2'),
      walk('A2', 'C3', 'E3', 'G3'),
      walk('D3', 'C3', 'A2', 'F#2'),
      walk('G2', 'Bb2', 'D3', 'Db3'),
      walk('C3', 'G2', 'E2', 'C2'),
    ],
    drums: bars('k . h . . h s . h . k h . . s h'),
  },
};

const sparkle = (a: string, b: string, c: string, d: string) =>
  `${a} ${b} ${c} ${d} ${c} ${b} ${a} ${b} ${c} ${d} ${c} ${b} ${a} ${b} ${c} ${d}`;

export const CRATES: Song = {
  id: 'crates',
  kind: 'crate',
  title: 'Lucky Pull',
  bpm: 132,
  loop: {
    lead: [
      'G5 - E5 - G5 - C6 - . . E6 - D6 - C6 -',
      'A5 - - - E5 - - - A5 - C6 - E6 - - -',
      'F5 - A5 - C6 - A5 - F6 - - - E6 - D6 -',
      'D6 - - - B5 - G5 - D5 - - - . . . .',
      'E6 - - - G6 - - - E6 - C6 - G5 - - -',
      'C6 - - - A5 - - - E5 - A5 - C6 - E6 -',
      'F6 - E6 - D6 - A5 - D6 - - - F6 - - -',
      'G5 G5 G5 G5 A5 A5 A5 A5 B5 B5 B5 B5 D6 - - -',
    ],
    harmony: [
      sparkle('C4', 'E4', 'G4', 'C5'),
      sparkle('A3', 'C4', 'E4', 'A4'),
      sparkle('F3', 'A3', 'C4', 'F4'),
      sparkle('G3', 'B3', 'D4', 'G4'),
      sparkle('C4', 'E4', 'G4', 'C5'),
      sparkle('A3', 'C4', 'E4', 'A4'),
      sparkle('D4', 'F4', 'A4', 'D5'),
      sparkle('G3', 'B3', 'D4', 'G4'),
    ],
    bass: [
      bounce('C3', 'C4', 'G3'),
      bounce('A2', 'A3', 'E3'),
      bounce('F2', 'F3', 'C3'),
      bounce('G2', 'G3', 'D3'),
      bounce('C3', 'C4', 'G3'),
      bounce('A2', 'A3', 'E3'),
      bounce('D3', 'D4', 'A3'),
      bounce('G2', 'G3', 'D3'),
    ],
    drums: bars('k . h h s . h h k . h h s . h s'),
  },
};

export const SONGS: readonly Song[] = [SHOP, CRATES];
