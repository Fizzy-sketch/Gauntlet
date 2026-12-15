// The music of the shop and the mini bosses, written as original chiptune. Owner: unassigned (DESIGN.md O-8).
export type Section = { lead: string[]; harmony: string[]; bass: string[]; drums: string[] };
export type SongKind = 'shop' | 'crate' | 'mini-boss';
export type Song = {
  id: string;
  kind: SongKind;
  title: string;
  bpm: number;
  level?: string;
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

const drive = (low: string, high: string) => Array.from({ length: 8 }, () => `${low} ${high}`).join(' ');
const stab = (chord: string) => `${chord} - . ${chord} - . ${chord} - . ${chord} - . ${chord} - ${chord} -`;
const hum = (root: string) => `${root} - - - - - - - - - - - - - - -`;
const sparseBox = (low: string, mid: string, high: string) => `${low} . . . . . ${mid} . . . . . ${high} . . .`;
const pulse = (chord: string) => `${chord} - . . . . ${chord} - . . . . ${chord} - ${chord} -`;
const alarm = (chord: string) => `${chord} - . . ${chord} - . . ${chord} . ${chord} . ${chord} - . .`;

const DMIN = 'D4+F4+A4';
const EBMAJ = 'Bb3+Eb4+G4';
const AMAJ = 'A3+C#4+E4';
const BB = 'Bb3+D4+F4';
const GMIN = 'G3+Bb3+D4';
const GSDIM = 'G#3+B3+D4';
const CM = 'C4+Eb4+G4';
const DMAJ = 'A3+D4+F#4';
const F = 'A3+C4+F4';
const AM = 'A3+C4+E4';
const G = 'B3+D4+G4';
const E = 'B3+E4+G#4';

export const NULL_ROUTE_MINI_BOSS: Song = {
  id: 'null-route-mini-boss',
  kind: 'mini-boss',
  title: 'Watchtower Wail',
  bpm: 164,
  level: 'level-1',
  echo: 0.15,
  intro: {
    lead: [
      'D6 - - - - - - - Ab5 - - - - - - -',
      'D6 - - - - - - - Ab5 - - - - - - -',
      'D5 - - - - - - - Eb5 - - - - - - -',
      'C#5 - - - - - - - . . . . . . . .',
      'D6 - - - Ab5 - - - D6 - - - Ab5 - - -',
      'D6 - Ab5 - D6 - Ab5 - D5 Eb5 E5 F5 F#5 G5 G#5 A5',
    ],
    harmony: [
      '. . . . . . . . . . . . . . . .',
      sparseBox('D6', 'F6', 'A6'),
      sparseBox('Eb6', 'G6', 'Bb6'),
      sparseBox('A5', 'C#6', 'E6'),
      '. . . . . . . . . . . . . . . .',
      `. . . . . . . . . . . . ${AMAJ} - - -`,
    ],
    bass: [hum('D2'), hum('D2'), hum('Eb2'), hum('A1'), 'D2 - - - D2 - - - D2 - - - D2 - - -', drive('D2', 'D3')],
    drums: [
      'k . . k . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . h .',
      'k . . k . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . h .',
      'k . . . k . . . k . . . k . . .',
      's . s . s . s . s s s s s s s s',
    ],
  },
  loop: {
    lead: [
      'D5 - - - F5 - A5 - D6 - - - C6 - A5 -',
      'Bb5 - - - G5 - Eb5 - G5 - Bb5 - Eb6 - - -',
      'D6 - - - A5 - F5 - D5 - - - E5 - F5 -',
      'E5 - - - C#5 - - - A4 - - - . . . .',
      'F5 - - - Bb5 - - - D6 - - - Bb5 - F5 -',
      'G5 - - - Bb5 - A5 - G5 - - - D5 - - -',
      'Eb5 - G5 - Bb5 - Eb6 - D6 - - - Bb5 - G5 -',
      'A5 - - - G#5 - - - A5 - C#6 - E6 - - -',
    ],
    harmony: [DMIN, EBMAJ, DMIN, AMAJ, BB, GMIN, EBMAJ, AMAJ].map(alarm),
    bass: [
      drive('D2', 'D3'),
      drive('Eb2', 'Eb3'),
      drive('D2', 'D3'),
      drive('A1', 'A2'),
      drive('Bb1', 'Bb2'),
      drive('G1', 'G2'),
      drive('Eb2', 'Eb3'),
      drive('A1', 'A2'),
    ],
    drums: bars('k . h k s . h . k . h k s . h s'),
  },
};

export const FIREWALL_RIDGE_MINI_BOSS: Song = {
  id: 'firewall-ridge-mini-boss',
  kind: 'mini-boss',
  title: 'Gatekeeper',
  bpm: 170,
  level: 'level-2',
  intro: {
    lead: ['A5 - D#5 - A5 - D#5 - A5 - D#5 - A5 - D#5 -', 'D5 - . D5 - . F5 - . G#5 - . A5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', stab(DMIN)],
    bass: ['D2 - - - - - - - - - - - - - - -', 'D2 - . D2 - . D2 - . D2 - . A1 - - -'],
    drums: ['. . . . . . . . s . . . s . s s', 'k . . k . . k . . k . . s s s s'],
  },
  loop: {
    lead: [
      'D5 - A4 - D5 - F5 - A5 - - - G5 - F5 -',
      'E5 - F5 - E5 - D5 - C#5 - - - A4 - - -',
      'Bb4 - D5 - F5 - Bb5 - - - A5 - G5 - F5 -',
      'E5 - - - C#5 - - - A4 - C#5 - E5 - G5 -',
      'A5 - - - G5 - F5 - E5 - F5 - D5 - - -',
      'F5 - E5 - D5 - C#5 - D5 - - - . . . .',
      'G#5 - - - F5 - - - D5 - - - B4 - - -',
      'A4 - C#5 - E5 - A5 - G5 - E5 - C#5 - A4 -',
    ],
    harmony: [DMIN, DMIN, BB, AMAJ, DMIN, DMIN, GSDIM, AMAJ].map(stab),
    bass: [
      drive('D2', 'D3'),
      drive('D2', 'D3'),
      drive('Bb1', 'Bb2'),
      drive('A1', 'A2'),
      drive('D2', 'D3'),
      drive('D2', 'D3'),
      drive('G#1', 'G#2'),
      drive('A1', 'A2'),
    ],
    drums: bars('k . h k s . h k k . h k s . s s'),
  },
};

export const PROXY_MARSH_MINI_BOSS: Song = {
  id: 'proxy-marsh-mini-boss',
  kind: 'mini-boss',
  title: 'Eye of the Storm',
  bpm: 168,
  level: 'level-3',
  echo: 0.2,
  intro: {
    lead: [
      'G6 . . . . . . . G5 . . . . . . .',
      'G6 . . . . . . . G5 . . . . . . .',
      'D6 - C#6 - C6 - B5 - Bb5 - A5 - Ab5 - G5 -',
      'F#5 - F5 - E5 - Eb5 - D5 - - - - - - -',
    ],
    harmony: [
      '. . . . . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . . .',
      `. . . . . . . . ${DMAJ} - - - - - - -`,
    ],
    bass: [hum('G1'), hum('G1'), 'G1 - . G1 - . G1 - . G1 - . G1 - - -', 'G1 - . G1 - . G1 - . D2 - - - - - -'],
    drums: [
      'k . . . . . . . . . . . . . . .',
      'k . . . . . . . . . . . . . . .',
      's . . . s . . . s . s . s . s .',
      's s s s s s s s k . . . s s s s',
    ],
  },

  loop: {
    lead: [
      'G5 - - - D5 - G5 - Bb5 - - - A5 - G5 -',
      'D6 - - - - - - - . . G6 - D6 - Bb5 -',
      'Eb5 - G5 - Bb5 - Eb6 - D6 - Bb5 - G5 - - -',
      'F5 - - - A5 - - - C6 - - - . . . .',
      'G5 - Bb5 - D6 - G6 - F6 - D6 - Bb5 - A5 -',
      'G5 - - - Eb5 - - - C5 - Eb5 - G5 - C6 -',
      'A5 - - - F#5 - - - D5 - - - F#5 - A5 -',
      'D6 C#6 C6 B5 Bb5 A5 Ab5 G5 F#5 - - - D5 - - -',
    ],
    harmony: [GMIN, GMIN, EBMAJ, F, GMIN, CM, DMAJ, DMAJ].map(pulse),
    bass: [
      drive('G1', 'G2'),
      drive('G1', 'G2'),
      drive('Eb2', 'Eb3'),
      drive('F1', 'F2'),
      drive('G1', 'G2'),
      drive('C2', 'C3'),
      drive('D2', 'D3'),
      drive('D2', 'D3'),
    ],
    drums: bars('k . . h s . k . k . h . s . s h'),
  },
};

export const SUBNET_SPRAWL_MINI_BOSS: Song = {
  id: 'subnet-sprawl-mini-boss',
  kind: 'mini-boss',
  title: 'Talon Dive',
  bpm: 176,
  level: 'level-4',
  intro: {
    lead: ['A6 G6 F6 E6 D6 C6 B5 A5 G5 F5 E5 D5 C5 B4 A4 -', 'A4 - . A4 - . C5 - . E5 - . A5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', stab(AM)],
    bass: ['A1 - - - - - - - - - - - - - - -', 'A1 - . A1 - . A1 - . A1 - . E1 - - -'],
    drums: ['s . . . s . . . s . s . s s s s', 'k . . k . . k . . k . . s s s s'],
  },
  loop: {
    lead: [
      'A5 - - - E5 - A5 - C6 - - - B5 - A5 -',
      'C6 - - - A5 - F5 - A5 - C6 - F6 - - -',
      'D6 - - - B5 - G5 - D6 - E6 - F6 - D6 -',
      'E6 - - - - - - - E6 D6 C6 B5 A5 G#5 F5 E5',
      'A5 - - - C6 - - - E6 - - - A6 - - -',
      'F6 - E6 - C6 - A5 - F5 - - - A5 - C6 -',
      'D6 - - - F6 - - - A5 - - - D6 - F6 -',
      'E6 - - - G#5 - - - B5 - - - E5 - - -',
    ],
    harmony: [AM, F, G, E, AM, F, DMIN, E].map(stab),
    bass: [
      drive('A1', 'A2'),
      drive('F1', 'F2'),
      drive('G1', 'G2'),
      drive('E1', 'E2'),
      drive('A1', 'A2'),
      drive('F1', 'F2'),
      drive('D2', 'D3'),
      drive('E1', 'E2'),
    ],
    drums: bars('k k h k s . h k k k h k s . s s'),
  },
};

export const SONGS: readonly Song[] = [
  SHOP,
  CRATES,
  NULL_ROUTE_MINI_BOSS,
  FIREWALL_RIDGE_MINI_BOSS,
  PROXY_MARSH_MINI_BOSS,
  SUBNET_SPRAWL_MINI_BOSS,
];
