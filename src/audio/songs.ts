// The music of the maps, fights and shop, written as original chiptune. Owner: unassigned (DESIGN.md O-8).
export type Section = { lead: string[]; harmony: string[]; bass: string[]; drums: string[] };
export type SongKind = 'map' | 'battle' | 'mini-boss' | 'boss' | 'shop' | 'crate' | 'win';
export type Song = {
  id: string;
  kind: SongKind;
  title: string;
  bpm: number;
  level?: string;
  echo?: number;
  kickPitch?: number;
  intro?: Section;
  battleIntros?: Record<string, Section>;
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

const C = 'C4+E4+G4';
const EM = 'E4+G4+B4';
const B = 'B3+D#4+F#4';
const offbeat = (chord: string) => `. . ${chord} - . . ${chord} - . . ${chord} - . . ${chord} -`;
const wade = (root: string, fifth: string, high: string) =>
  `${root} - - ${fifth} ${high} - - ${fifth} ${root} - - ${fifth} ${high} - ${fifth} -`;
const musicBox = (low: string, mid: string, high: string) =>
  `${low} . . ${mid} . . ${high} . . ${mid} . . ${low} . . .`;
const HEARTBEAT = ['k . . k . . . . . . . . . . . .', '. . . . . . . . . . . . . . h .'];
const AB = 'Ab3+C4+Eb4';
const DB = 'Db4+F4+Ab4';
const BDIM = 'B3+D4+F4';
const G7B9 = 'G3+B3+D4+Ab4';
const toll = (chord: string) => `${chord} - - - - - . . ${chord} - - - - - . .`;
const quake = (low: string, high: string) => `${low} - - ${low} - - ${low} - ${high} - - - ${low} - ${low} -`;
const CSDIM = 'C#4+E4+G4';
const BBM = 'Bb3+Db4+F4';
const AAUG = 'A3+C#4+F4';

const NULL_ROUTE_BATTLE_INTROS: Record<string, Section> = {
  'level-1-battle-1': {
    lead: ['D6 . D6 . A5 . D6 . D6 . A5 . F6 . . .', 'D5 . F5 . A5 . D6 . C#6 - . . A5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${AMAJ} - . . ${AMAJ} - - -`],
    bass: ['D2 - - - . . . . D2 - - - . . . .', 'D2 - . D2 - . D2 - A1 - - - A1 - - -'],
    drums: ['h . h . h . h . h . h . h h h h', 'k . . k . . k . s . s . s s s s'],
  },
  'level-1-battle-2': {
    lead: ['A5 Bb5 A5 Bb5 A5 Bb5 A5 Bb5 . . . . . . . .', 'F5 G5 F5 G5 F5 G5 F5 G5 E5 - - - C#5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${AMAJ} - - - - - - -`],
    bass: ['D2 - - - - - - - - - - - - - - -', 'D2 - - - - - - - A1 - - - - - - -'],
    drums: ['h h h h h h h h . . . . . . . .', '. . . . . . . . k . . k s s s s'],
  },
  'level-1-battle-3': {
    lead: ['A6 - - - . . . . A6 - - - . . . .', 'D4 - - - F4 - - - A4 - - - C#5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `${DMIN} - - - - - - - ${AMAJ} - - - - - - -`],
    bass: ['D1 - D1 - D1 - D1 - Eb1 - Eb1 - Eb1 - Eb1 -', 'D1 - - - - - - - A1 - - - - - - -'],
    drums: ['k . . . . . . . k . . . . . . .', 'k . . . k . . . k . k . s s s s'],
  },
  'level-1-battle-4': {
    lead: ['D5 - . D5 - . D5 - . Eb5 - . D5 - - -', 'A4 - . A4 - . A4 - . Bb4 - . A4 - - -'],
    harmony: [stab(DMIN), stab(AMAJ)],
    bass: ['D2 - . D2 - . D2 - . Eb2 - . D2 - - -', 'A1 - . A1 - . A1 - . Bb1 - . A1 - - -'],
    drums: ['k . . k . . k . . k . . k . . .', 'k . . k . . k . . k . . s s s s'],
  },
};

const FIREWALL_RIDGE_BATTLE_INTROS: Record<string, Section> = {
  'level-2-battle-1': {
    lead: ['. . . . . . . . . . . . . . . .', 'G6 F#6 G6 F#6 G6 F#6 G6 F#6 G6 - - - G5 - - -'],
    harmony: [`${CM} - - - . . . . ${CM} - - - . . . .`, `${G7B9} - - - - - - - ${G7B9} - - - - - - -`],
    bass: ['C1 - - - . . . . C1 - - - . . . .', 'G1 - - - - - - - G1 - - - - - - -'],
    drums: ['k . . . s . . . k . . . s . . .', 'h h h h h h h h k . k . s s s s'],
  },
  'level-2-battle-2': {
    lead: ['C5 Eb5 G5 C6 C5 Eb5 G5 C6 Db5 F5 Ab5 Db6 Db5 F5 Ab5 Db6', 'B4 D5 F5 Ab5 B4 D5 F5 Ab5 G5 - - - . . . .'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${G7B9} - - - - - - -`],
    bass: ['C2 - - - - - - - Db2 - - - - - - -', 'B1 - - - - - - - G1 - - - - - - -'],
    drums: ['h . h h h . h h h . h h h . h h', 'h . h h h . h h k . k . s s s s'],
  },
  'level-2-battle-3': {
    lead: ['C4 . Eb4 . C4 . Eb4 . Db4 . F4 . Db4 . F4 .', 'C4 . Eb4 . C4 . Eb4 . G4 - - - . . . .'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${G7B9} - - - . . . .`],
    bass: ['C2 . . C2 . . C2 . Db2 . . Db2 . . Db2 .', 'C2 . . C2 . . C2 . G1 - - - G1 - - -'],
    drums: ['k . . s . . k . k . . s . . k .', 'k . . s . . k . s . s . s s s s'],
  },
  'level-2-battle-4': {
    lead: ['C5 Db5 D5 Eb5 E5 F5 Gb5 G5 Ab5 A5 Bb5 B5 C6 - - -', 'C6 B5 Bb5 A5 Ab5 G5 Gb5 F5 G5 - - - G4 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${G7B9} - - - ${G7B9} - - -`],
    bass: [drive('C2', 'C3'), drive('G1', 'G2')],
    drums: ['k . h . k . h . k . h . k . h .', 'k . h . k . h . s s s s s s s s'],
  },
};

const PROXY_MARSH_BATTLE_INTROS: Record<string, Section> = {
  'level-3-battle-1': {
    lead: ['B5 . . . . . . . B5 . . . . . . .', 'G4 . . D5 . . G4 . . D5 . . F#5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . . . . . ${DMAJ} - - -`],
    bass: ['G1 - - - - - - - - - - - - - - -', 'G1 . . G1 . . G1 . . G1 . . D2 - - -'],
    drums: ['k . . . . . . . . . . . . . . .', 'k . . k . . k . . k . . s s s s'],
  },
  'level-3-battle-2': {
    lead: ['G4 Bb4 D5 G5 Bb5 D6 G6 - G4 Bb4 D5 G5 Bb5 D6 G6 -', 'D6 - - - . . . . A5 - - - F#5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `${DMAJ} - - - - - - - - - - - - - - -`],
    bass: ['G2 - - - - - - - G2 - - - - - - -', 'D2 - - - . . . . D2 - - - . . . .'],
    drums: ['h . . . h . . . h . . . h . . .', 'k . . . . . . . k . . . s s s s'],
  },
  'level-3-battle-3': {
    lead: ['G5 A5 Bb5 A5 G5 F#5 G5 A5 Bb5 C6 D6 C6 Bb5 A5 G5 F#5', 'G5 - - - D5 - - - Bb4 - - - A4 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `${GMIN} - - - - - - - ${DMAJ} - - - - - - -`],
    bass: ['G2 - . . D2 - . . G2 - . . D2 - . .', 'G2 - - - - - - - D2 - - - - - - -'],
    drums: ['k . h . s . h . k . h . s . h .', 'k . h . s . h . s s s s s s s s'],
  },
  'level-3-battle-4': {
    lead: ['D6 . D6 . D6 . . . Bb5 . Bb5 . Bb5 . . .', 'G5 . G5 . A5 . A5 . F#5 - - - . . D5 .'],
    harmony: [
      `${GMIN} - . . ${GMIN} - . . ${EBMAJ} - . . ${EBMAJ} - . .`,
      `${C} - . . ${C} - . . ${DMAJ} - - - - - - -`,
    ],
    bass: ['G1 - . . G1 - . . Eb2 - . . Eb2 - . .', 'C2 - . . C2 - . . D2 - - - D2 - - -'],
    drums: ['k . s . k . s . k . s . k . s .', 'k . s . k . s . s . s . s s s s'],
  },
};

export const NULL_ROUTE_WASTES: Song = {
  id: 'null-route-wastes',
  kind: 'map',
  title: 'Dead Racks',
  bpm: 76,
  level: 'level-1',
  echo: 0.45,
  loop: {
    lead: [
      'D5 - - - - - - - Eb5 - - - D5 - - -',
      'G5 - - - - - - - . . . . Bb4 - - -',
      'A4 - - - - - - - Ab4 - - - - - - -',
      'G4 - - - - - - - - - - - . . . .',
      'F5 - - - - - - - E5 - - - Db5 - - -',
      'C5 - - - - - - - D5 - - - - - - -',
      'F5 - - - E5 - - - Eb5 - - - D5 - - -',
      'C#5 - - - - - - - - - - - . . . .',
    ],
    harmony: [
      musicBox('D6', 'F6', 'A6'),
      musicBox('Eb6', 'G6', 'Bb6'),
      musicBox('D6', 'F6', 'A6'),
      musicBox('C#6', 'E6', 'G6'),
      musicBox('Bb5', 'Db6', 'F6'),
      musicBox('Ab5', 'C6', 'Eb6'),
      musicBox('D6', 'F6', 'A6'),
      musicBox('A5', 'C#6', 'F6'),
    ],
    bass: ['D2', 'Eb2', 'D2', 'C#2', 'Bb1', 'Ab1', 'D2', 'A1'].map(hum),
    drums: [...HEARTBEAT, ...HEARTBEAT, ...HEARTBEAT, ...HEARTBEAT],
  },
};

export const FIREWALL_RIDGE: Song = {
  id: 'firewall-ridge',
  kind: 'map',
  title: 'Magma Perimeter',
  bpm: 108,
  level: 'level-2',
  echo: 0.35,
  loop: {
    lead: [
      'C5 - - - - - - - Db5 - - - C5 - - -',
      'Ab4 - - - - - - - G4 - - - Gb4 - - -',
      'C5 - - - Eb5 - - - G5 - - - Gb5 - - -',
      'F5 - - - - - - - D5 - - - B4 - - -',
      'C6 - - - - - - - B5 - - - Ab5 - - -',
      'Ab5 - - - G5 - Gb5 - F5 - - - Db5 - - -',
      'Eb5 - D5 - Db5 - C5 - G4 - - - Gb4 - - -',
      'G4 - - - - - - - . . . . . . . .',
    ],
    harmony: [CM, DB, CM, BDIM, AB, DB, CM, G7B9].map(toll),
    bass: [
      quake('C1', 'C2'),
      quake('Db1', 'Db2'),
      quake('C1', 'C2'),
      quake('B0', 'B1'),
      quake('Ab1', 'Ab2'),
      quake('Db1', 'Db2'),
      quake('C1', 'C2'),
      quake('G1', 'G2'),
    ],
    drums: bars('k . . k . . k . s . . . k . k s'),
  },
};

export const PROXY_MARSH: Song = {
  id: 'proxy-marsh',
  kind: 'map',
  title: 'Bog Relay',
  bpm: 92,
  level: 'level-3',
  echo: 0.35,
  loop: {
    lead: [
      'E5 - - B4 G4 - - . . . B3 B3 . . . .',
      'C5 - - G4 E5 - - - D5 - C5 - B4 - - -',
      'A4 - - C5 E5 - - A5 - - - - G5 - E5 -',
      'F#5 - - - D#5 - - - B4 - - - . . E3 E3',
      'G5 - - F#5 E5 - - B4 - - - - . . B3 B3',
      'C5 - - E5 G5 - - C6 B5 - - - G5 - E5 -',
      'A5 - - G5 E5 - - C5 B4 - A4 - G4 - - -',
      'F#4 - - - B4 - - - D#5 - - - F#5 - - -',
    ],
    harmony: [EM, C, AM, B, EM, C, AM, B].map(offbeat),
    bass: [
      wade('E2', 'B1', 'E3'),
      wade('C2', 'G2', 'C3'),
      wade('A1', 'E2', 'A2'),
      wade('B1', 'F#2', 'B2'),
      wade('E2', 'B1', 'E3'),
      wade('C2', 'G2', 'C3'),
      wade('A1', 'E2', 'A2'),
      wade('B1', 'F#2', 'B2'),
    ],
    drums: bars('k . . . . . h . s . . . k . h .'),
  },
};

export const NULL_ROUTE_BATTLE: Song = {
  id: 'null-route-battle',
  kind: 'battle',
  title: 'Scavenger Signal',
  bpm: 150,
  level: 'level-1',
  echo: 0.25,
  battleIntros: NULL_ROUTE_BATTLE_INTROS,
  intro: {
    lead: ['D6 . . . Ab5 . . . D6 . . . Ab5 . . .', 'D5 Eb5 D5 Eb5 D5 Eb5 D5 Eb5 F5 - Ab5 - A5 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . . . . . ${DMIN} - - -`],
    bass: ['D2 - - - . . . . D2 - - - . . . .', drive('D2', 'D3')],
    drums: ['k . . k . . . . k . . k . . . .', '. . . . . . . . s . s . s s s s'],
  },
  loop: {
    lead: [
      'D5 - - - A4 - D5 - Eb5 - - - D5 - A4 -',
      'G5 - - - F5 - Eb5 - D5 - Eb5 - G5 - Bb5 -',
      'A5 - - - - - Ab5 - A5 - F5 - D5 - - -',
      'E5 - - - G5 - - - C#5 - - - . . . .',
      'F5 - - - Db5 - F5 - Bb5 - - - Ab5 - F5 -',
      'Eb5 - - - C5 - Eb5 - D5 - - - - - - -',
      'F5 - E5 - Eb5 - D5 - A5 - Ab5 - A5 - D6 -',
      'C#6 - - - A5 - - - F5 - - - C#5 - - -',
    ],
    harmony: [DMIN, EBMAJ, DMIN, CSDIM, BBM, AB, DMIN, AAUG].map(stab),
    bass: [
      drive('D2', 'D3'),
      drive('Eb2', 'Eb3'),
      drive('D2', 'D3'),
      drive('C#2', 'C#3'),
      drive('Bb1', 'Bb2'),
      drive('Ab1', 'Ab2'),
      drive('D2', 'D3'),
      drive('A1', 'A2'),
    ],
    drums: bars('k . h . s . h k . k h . s . h .'),
  },
};

export const FIREWALL_RIDGE_BATTLE: Song = {
  id: 'firewall-ridge-battle',
  kind: 'battle',
  title: 'Lava Line',
  bpm: 150,
  level: 'level-2',
  echo: 0.2,
  battleIntros: FIREWALL_RIDGE_BATTLE_INTROS,
  loop: {
    lead: [
      'C5 - - - G4 - C5 - Db5 - - - C5 - G4 -',
      'Ab5 - - - F5 - Db5 - F5 - Ab5 - Db6 - - -',
      'C6 - - - G5 - Eb5 - C5 - - - D5 - Eb5 -',
      'D5 - - - B4 - - - G4 - - - . . . .',
      'Ab4 - C5 - Eb5 - Ab5 - G5 - - - Eb5 - C5 -',
      'Db5 - F5 - Ab5 - Db6 - C6 - - - Ab5 - - -',
      'B4 - D5 - F5 - Ab5 - G5 - F5 - D5 - B4 -',
      'G5 - - - Ab5 - - - G5 - - - F#5 - G5 -',
    ],
    harmony: [CM, DB, CM, G7B9, AB, DB, BDIM, G7B9].map(stab),
    bass: [
      drive('C2', 'C3'),
      drive('Db2', 'Db3'),
      drive('C2', 'C3'),
      drive('G1', 'G2'),
      drive('Ab1', 'Ab2'),
      drive('Db2', 'Db3'),
      drive('B1', 'B2'),
      drive('G1', 'G2'),
    ],
    drums: bars('k . h k s . h . k k h . s . h s'),
  },
};

export const PROXY_MARSH_BATTLE: Song = {
  id: 'proxy-marsh-battle',
  kind: 'battle',
  title: 'Reed Runner',
  bpm: 146,
  level: 'level-3',
  battleIntros: PROXY_MARSH_BATTLE_INTROS,
  loop: {
    lead: [
      'G5 - - Bb5 - - D6 - C6 - Bb5 - G5 - - -',
      'E5 - - G5 - - C6 - Bb5 - - - G5 - E5 -',
      'D5 - - G5 - - Bb5 - A5 - G5 - F5 - G5 -',
      'A5 - - - F5 - - - C5 - - - . . . .',
      'Bb5 - - G5 - - Eb5 - G5 - Bb5 - Eb6 - - -',
      'C6 - - A5 - - F5 - A5 - C6 - F6 - - -',
      'D6 - - Bb5 - - G5 - A5 - Bb5 - G5 - - -',
      'F#5 - - - A5 - - - D6 - - - C6 - A5 -',
    ],
    harmony: [GMIN, C, GMIN, F, EBMAJ, F, GMIN, DMAJ].map(offbeat),
    bass: [
      wade('G2', 'D2', 'G3'),
      wade('C2', 'G2', 'C3'),
      wade('G2', 'D2', 'G3'),
      wade('F2', 'C2', 'F3'),
      wade('Eb2', 'Bb1', 'Eb3'),
      wade('F2', 'C2', 'F3'),
      wade('G2', 'D2', 'G3'),
      wade('D2', 'A1', 'D3'),
    ],
    drums: bars('k . . h s . . h k . h . s . h h'),
  },
};

const DREAD_CLUSTER = 'C4+Db4+G4';
const DREAD_TRITONE = 'Eb4+A4';

export const FINAL_APPROACH: Song = {
  id: 'final-approach',
  kind: 'map',
  title: 'Final Approach',
  bpm: 84,
  echo: 0.4,
  loop: {
    lead: [
      '. . . . . . . . . . . . . . . .',
      'F#5 - - - - - - - . . . . . . . .',
      '. . . . . . . . . . . . . . . .',
      'Eb6 - - - - - - - D6 - - - - - - -',
      '. . . . . . . . . . . . . . . .',
      'C6 - - - - - - - B5 - - - - - - -',
      'G5 - F#5 - G5 - F#5 - G5 - F#5 - G5 - F#5 -',
      'C6 - - - - - - - - - - - . . . .',
    ],
    harmony: [
      `${CM} - . . ${BDIM} - - - . . . . . . . .`,
      `${CM} - . . ${BDIM} - - - . . . . . . . .`,
      `${CM} - . . ${BDIM} - - - . . . . ${CM} - . .`,
      `${CM} - . . ${BDIM} - - - . . . . ${DREAD_TRITONE} - - -`,
      `${CM} - . . ${BDIM} - . . ${CM} - . . ${BDIM} - . .`,
      `${CM} - . . ${BDIM} - . . ${CM} - . . ${BDIM} - . .`,
      `${CM} - ${BDIM} - ${CM} - ${BDIM} - ${CM} - ${BDIM} - ${CM} - ${BDIM} -`,
      `${DREAD_CLUSTER} - - - - - - - - - - - . . . .`,
    ],
    bass: [
      'C2 - . . B1 - - - . . . . . . . .',
      'C2 - . . B1 - - - . . . . . . . .',
      'C2 - . . B1 - - - . . . . C2 - . .',
      'C2 - . . B1 - - - . . . . F#1 - - -',
      'C2 - . . B1 - . . C2 - . . B1 - . .',
      'C2 - . . B1 - . . C2 - . . B1 - . .',
      'C2 - B1 - C2 - B1 - C2 - B1 - C2 - B1 -',
      'C1 - - - - - - - - - - - . . . .',
    ],
    drums: [
      'k . . . k . . . . . . . . . . .',
      'k . . . k . . . . . . . . . . .',
      'k . . . k . . . . . . . k . . .',
      'k . . . k . . . . . . . k . . .',
      'k . . . k . . . k . . . k . . .',
      'k . . . k . . . k . . . k . . .',
      'k . k . k . k . k . k . k . k .',
      'k . . . . . . . . . . . s s s s',
    ],
  },
};

const CMIN = 'C4+Eb4+G4';
const FMIN = 'C4+F4+Ab4';
const DBMAJ = 'Db4+F4+Ab4';
const GMAJ = 'B3+D4+G4';
const held = (note: string) => `${note} - - - - - - - - - - - - - - -`;
const sigh = (first: string, second: string) => `${first} - - - - - - - ${second} - - - - - - -`;
const WIN_PULSE = 'k . k . . . . . . . . . . . . .';

export const WIN: Song = {
  id: 'at-what-cost',
  kind: 'win',
  title: 'At What Cost',
  bpm: 66,
  echo: 0.45,
  intro: {
    lead: ['G4 . C5 - E5 . G5 - - - E5 . G5 - C6 -', 'C6 - - - B5 - Bb5 - Ab5 - - - G5 - - -'],
    harmony: [
      'C4+E4+G4 - - - - - - - E4+G4+C5 - - - - - - -',
      `C4+E4+G4 - - - ${CMIN} - - - C4+Eb4+Ab4 - - - ${GMAJ} - - -`,
    ],
    bass: ['C3 - . C3 G2 - . G2 C3 - . C3 G2 - C3 -', 'C3 - - - C3 - - - Ab2 - - - G2 - - -'],
    drums: ['k . s . k . s . k . s . k s s s', 'k . . . . . . . k . . . . . . .'],
  },
  loop: {
    lead: [
      'G5 - - - - - - - F5 - Eb5 - - - - -',
      'D5 - - - - - Eb5 - D5 - - - - - - -',
      'C6 - - - - - - - Bb5 - - - G5 - - -',
      'Ab5 - - - - - - - G5 - - - - - - -',
      'Ab5 - - - G5 - F5 - Eb5 - - - - - D5 -',
      'Eb5 - - - - - - - . . . . G4 . C5 -',
      'Eb5 . F5 - - - Ab5 - - - G5 - F5 - - -',
      'Eb5 - - - D5 - - - - - - - . . . .',
    ],
    harmony: [
      held(CMIN),
      held('Bb3+D4+G4'),
      held('Ab3+C4+Eb4+G4'),
      sigh('C4+D4+G4', GMAJ),
      held(FMIN),
      held('Eb4+G4+C5'),
      held(DBMAJ),
      sigh('B3+F4+Ab4', GMAJ),
    ],
    bass: ['C2', 'Bb1', 'Ab1', 'G1', 'F1', 'Eb2', 'Db2', 'G1'].map(held),
    drums: [
      WIN_PULSE,
      WIN_PULSE,
      WIN_PULSE,
      'k . k . . . . . . . . . s . . .',
      WIN_PULSE,
      WIN_PULSE,
      WIN_PULSE,
      WIN_PULSE,
    ],
  },
};

const shimmer = (chord: string) => `${chord} - - - - - - - - - - - - - - -`;

const SPRAWL_FM7 = 'F3+Ab3+C4+Eb4';
const SPRAWL_DBM7 = 'Db4+F4+Ab4+C5';
const SPRAWL_AB = 'Ab3+C4+Eb4';
const SPRAWL_EB = 'G3+Bb3+Eb4';
const SPRAWL_BBM = 'Bb3+Db4+F4';
const SPRAWL_C7 = 'C4+E4+G4+Bb4';
const synth = (low: string, high: string) => Array.from({ length: 4 }, () => `${low} ${low} ${high} ${low}`).join(' ');
const NIGHT = 'k . h . h . h . s . h . h . h .';
const NIGHT_FILL = 'k . h . h . h . s . h . s s s s';

// The megacorp city at night: a slow synth pulse under neon pads, a lonely lead, the hologram of the plaza in fast arpeggios, and the howl of Cerberus at the end of each half.
export const SUBNET_SPRAWL: Song = {
  id: 'subnet-sprawl',
  kind: 'map',
  title: 'Neon Subnet',
  bpm: 100,
  level: 'level-4',
  echo: 0.35,
  loop: {
    lead: [
      'C5 - - - - - - - Ab4 - - - C5 - Eb5 -',
      'F5 - - - - - - - - - - - Eb5 - C5 -',
      'Eb5 - - - - - - - C5 - - - Ab4 - - -',
      'Bb4 - - - - - - - G4 - - - - - - -',
      'C5 - - - - - - - Ab4 - - - C5 - Eb5 -',
      'F5 - - - Ab5 - - - G5 - - - F5 - - -',
      'Db5 - - - F5 - - - Bb5 - - - Ab5 - F5 -',
      'C5 - - - G5 - - - - - - - F5 - E5 -',
      'F5 Ab5 C6 F6 C6 Ab5 F5 Ab5 C6 F6 C6 Ab5 F5 . . .',
      'Db6 - - - C6 - - - Ab5 - - - F5 - - -',
      'Eb5 G5 Bb5 Eb6 Bb5 G5 Eb5 G5 Bb5 Eb6 Bb5 G5 Eb5 . . .',
      'C6 - - - Bb5 - - - G5 - - - Eb5 - - -',
      'Db5 F5 Ab5 Db6 Ab5 F5 Db5 F5 Ab5 Db6 Ab5 F5 Db5 . . .',
      'Bb5 - - - Ab5 - - - F5 - - - Db5 - - -',
      'C5 - - - E5 - - - G5 - - - Bb5 - - -',
      'C5 - - - G5 - - - C6 - - - - - - -',
    ],
    harmony: [
      SPRAWL_FM7,
      SPRAWL_DBM7,
      SPRAWL_AB,
      SPRAWL_EB,
      SPRAWL_FM7,
      SPRAWL_DBM7,
      SPRAWL_BBM,
      SPRAWL_C7,
      SPRAWL_FM7,
      SPRAWL_DBM7,
      SPRAWL_EB,
      CM,
      SPRAWL_DBM7,
      SPRAWL_BBM,
      SPRAWL_C7,
      SPRAWL_C7,
    ].map(shimmer),
    bass: [
      synth('F1', 'F2'),
      synth('Db2', 'Db3'),
      synth('Ab1', 'Ab2'),
      synth('Eb2', 'Eb3'),
      synth('F1', 'F2'),
      synth('Db2', 'Db3'),
      synth('Bb1', 'Bb2'),
      synth('C2', 'C3'),
      synth('F1', 'F2'),
      synth('Db2', 'Db3'),
      synth('Eb2', 'Eb3'),
      synth('C2', 'C3'),
      synth('Db2', 'Db3'),
      synth('Bb1', 'Bb2'),
      synth('C2', 'C3'),
      synth('C2', 'C3'),
    ],
    drums: [...bars(NIGHT).slice(0, 7), NIGHT_FILL, ...bars(NIGHT).slice(0, 7), NIGHT_FILL],
  },
};

// Each battle of the city is in a district of its own (D-82): the docks, the mainframe works, the campus on the hill and the red-light quarter.
const SUBNET_SPRAWL_BATTLE_INTROS: Record<string, Section> = {
  'level-4-battle-1': {
    lead: ['C6 . . . . . . . . . . . . . . .', '. . . . G5 . . . . . . . C6 . C6 .'],
    harmony: ['. . . . . . . . . . . . . . . .', `${SPRAWL_C7} - - - - - - - . . . . . . . .`],
    bass: ['F1 - - - - - - - - - - - . . . .', 'C2 - - - - - - - - - - - C2 - C2 -'],
    drums: ['h . . h . . h . . h . . h . . .', 'k . . . . . . . k . k . s s s s'],
  },
  'level-4-battle-2': {
    lead: ['F6 . C6 . F6 . C6 . Ab6 . F6 . C6 . F6 .', 'G6 . E6 . C6 . E6 . G6 . Bb6 . C7 - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `. . . . . . . . ${SPRAWL_C7} - - - - - - -`],
    bass: ['F1 . . F1 . . F1 . F1 . . F1 . . F1 .', 'C2 . . C2 . . C2 . C2 - - - C2 - - -'],
    drums: ['k . s k . s k . k . s k . s k .', 'k . s k . s k . s s s s s s s s'],
  },
  'level-4-battle-3': {
    lead: ['C5 . F5 . Ab5 . C6 . F6 - - - Eb6 - - -', 'Db6 - - - C6 - - - Bb5 - - - E5 - - -'],
    harmony: [
      `${SPRAWL_FM7} - - - - - - - ${SPRAWL_DBM7} - - - - - - -`,
      `${SPRAWL_BBM} - - - - - - - ${SPRAWL_C7} - - - - - - -`,
    ],
    bass: ['F2 - - - - - - - Db2 - - - - - - -', 'Bb1 - - - - - - - C2 - - - C2 - C2 -'],
    drums: ['h . h . h . h . h . h . h . h .', 'k . h . s . h . s . s . s s s s'],
  },
  'level-4-battle-4': {
    lead: ['Ab5 . Ab5 . . . Ab5 . G5 . G5 . . . G5 .', 'Gb5 - - - F5 - - - E5 - - - - - - -'],
    harmony: ['. . . . . . . . . . . . . . . .', `${SPRAWL_C7} - . . ${SPRAWL_C7} - . . ${SPRAWL_C7} - - - - - - -`],
    bass: ['F1 - - F#1 G1 - - G#1 A1 - - Bb1 B1 - C2 -', 'C2 - . C2 - . C2 - . C2 - . C2 - C2 -'],
    drums: ['k . . h . . s . . h . . k . h .', 'k . . h . . s . . h . . s s s s'],
  },
};

// The fight in the city: the chords of the night song, now hard and fast, with an octave drive and an industrial beat.
export const SUBNET_SPRAWL_BATTLE: Song = {
  id: 'subnet-sprawl-battle',
  kind: 'battle',
  title: 'Mech Grid',
  bpm: 158,
  level: 'level-4',
  echo: 0.15,
  battleIntros: SUBNET_SPRAWL_BATTLE_INTROS,
  loop: {
    lead: [
      'F5 - . F5 - . Ab5 - C6 - . C6 - . Eb6 -',
      'Db6 - - - C6 - Ab5 - F5 - - - Ab5 - C6 -',
      'Eb6 - . Eb6 - . Db6 - C6 - . Bb5 - . G5 -',
      'C6 - - - - - - - G5 - Bb5 - C6 - E6 -',
      'F6 - . F6 - . Eb6 - Db6 - . C6 - . Ab5 -',
      'Bb5 - - - Db6 - - - F6 - - - Eb6 - Db6 -',
      'C6 - Db6 - C6 - Bb5 - Ab5 - G5 - F5 - E5 -',
      'F5 - E5 - F5 - G5 - Ab5 - Bb5 - B5 - C6 -',
    ],
    harmony: [SPRAWL_FM7, SPRAWL_DBM7, SPRAWL_EB, SPRAWL_C7, SPRAWL_FM7, SPRAWL_BBM, SPRAWL_DBM7, SPRAWL_C7].map(stab),
    bass: [
      drive('F1', 'F2'),
      drive('Db2', 'Db3'),
      drive('Eb2', 'Eb3'),
      drive('C2', 'C3'),
      drive('F1', 'F2'),
      drive('Bb1', 'Bb2'),
      drive('Db2', 'Db3'),
      drive('C2', 'C3'),
    ],
    drums: bars('k . h k s . h k k . h k s . s h'),
  },
};

const SCREAM = 'C4+Db4+F#4+G4';
const FS_DIM = 'F#3+A3+C4';
const CREEP = 'Db4+E4+G4';
const CRAWL = 'k . . . . . . . s . . . . . k .';
const ATTACK = 'k h s h h h s h k h s h h h s s';
const TICK = 'k . . k . . . . . . . . h . . .';

export const FINAL_BOSS: Song = {
  id: 'final-boss',
  kind: 'boss',
  title: 'Root Access',
  bpm: 192,
  echo: 0.3,
  kickPitch: 1.8,
  intro: {
    lead: [
      '. . . . . . . . . . . . . . . .',
      'F#6 - - - - - - - - - - - G6 - F#6 -',
      '. . . . . . . . C5 - Db5 - C5 - Db5 -',
      'C5 Db5 C5 Db5 C5 Db5 C5 Db5 C6 - - - - - - -',
    ],
    harmony: [
      '. . . . . . . . . . . . . . . .',
      hum(DREAD_CLUSTER),
      toll(DREAD_TRITONE),
      `. . . . . . . . ${SCREAM} - - - - - - -`,
    ],
    bass: [
      hum('C1'),
      hum('C1'),
      'C2 - . . Db2 - . . C2 - . Db2 - . C2 Db2',
      'C1 C2 C1 C2 C1 C2 C1 C2 C1 - - - - - - -',
    ],
    drums: [
      'k . . k . . . . . . . . . . . .',
      'k . . k . . . . h . . h . . . .',
      'k . . h . . . k . . h . . k . h',
      's s s s s s s s k . . . . . . .',
    ],
  },
  loop: {
    lead: [
      'C6 - - - - - - - - - - - Db6 - - -',
      'C6 - - - - - - - B5 - - - - - - -',
      'F#5 - - - - - - - G5 - - - F#5 - - -',
      'Eb6 - - - D6 - - - Db6 - - - C6 - - -',
      'C6 . . Eb6 . . F#6 . . Eb6 . . C6 . . .',
      'B5 . . D6 . . F6 . . D6 . . B5 . . .',
      'C6 . . Eb6 . . F#6 . . G6 . . Ab6 . . .',
      'G6 . . . F#6 . . . F6 . . . E6 - - -',
      '. . . . . . . . . . . . . . . .',
      'F#6 - - - - - - - - - - - - - - -',
      'G6 - - - F#6 - - - G6 - - - F#6 - - -',
      'G6 F#6 G6 F#6 G6 F#6 G6 F#6 G6 F#6 G6 F#6 G6 - - -',
      'C6 - - - Db6 - - - C6 - - - G5 - F#5 -',
      'C6 - - - Db6 - - - F#6 - - - - - - -',
      'Eb6 - D6 - Db6 - C6 - B5 - Bb5 - A5 - Ab5 -',
      'G5 - - - - - - - . . . . . . . .',
    ],
    harmony: [
      hum(DREAD_CLUSTER),
      hum(BDIM),
      hum(FS_DIM),
      toll(SCREAM),
      '. . . . . . . . . . . . . . . .',
      toll(DREAD_TRITONE),
      '. . . . . . . . . . . . . . . .',
      toll(FS_DIM),
      `${CM} - - - - - - - ${CREEP} - - - - - - -`,
      `${CM} - - - ${CREEP} - - - ${CM} - - - ${CREEP} - - -`,
      `${CM} - ${CREEP} - ${CM} - ${CREEP} - ${CM} - ${CREEP} - ${CM} - ${CREEP} -`,
      stab(SCREAM),
      stab(DREAD_CLUSTER),
      stab(DREAD_CLUSTER),
      stab(FS_DIM),
      `${SCREAM} - - - - - - - . . . . . . . .`,
    ],
    bass: [
      drive('C1', 'C2'),
      drive('C1', 'C2'),
      drive('F#1', 'F#2'),
      drive('C1', 'C2'),
      hum('C1'),
      hum('C1'),
      hum('F#1'),
      hum('G1'),
      'C2 - - - - - - - Db2 - - - - - - -',
      'C2 - - - Db2 - - - C2 - - - Db2 - - -',
      'C2 - Db2 - C2 - Db2 - C2 - Db2 - C2 - Db2 -',
      'C2 Db2 C2 Db2 C2 Db2 C2 Db2 C2 Db2 C2 Db2 C2 Db2 C2 Db2',
      drive('C1', 'C2'),
      drive('Db1', 'Db2'),
      drive('F#1', 'F#2'),
      'G1 G2 G1 G2 G1 G2 G1 G2 . . . . . . . .',
    ],
    drums: [
      CRAWL,
      CRAWL,
      CRAWL,
      'k . . . . . . . s . . . s s s s',
      TICK,
      TICK,
      TICK,
      'k . . h . . . . k . . h . s s s',
      'k . . . . . . . k . . . . . . .',
      'k . . . h . . . k . . . h . . .',
      'k . h . k . h . k . h . k . h .',
      'k h k h k h k h s s s s s s s s',
      ATTACK,
      ATTACK,
      ATTACK,
      's s s s s s s s . . . . . . . .',
    ],
  },
};

export const SONGS: readonly Song[] = [
  NULL_ROUTE_WASTES,
  FIREWALL_RIDGE,
  PROXY_MARSH,
  SUBNET_SPRAWL,
  FINAL_APPROACH,
  FINAL_BOSS,
  NULL_ROUTE_BATTLE,
  FIREWALL_RIDGE_BATTLE,
  PROXY_MARSH_BATTLE,
  SUBNET_SPRAWL_BATTLE,
  SHOP,
  CRATES,
  NULL_ROUTE_MINI_BOSS,
  FIREWALL_RIDGE_MINI_BOSS,
  PROXY_MARSH_MINI_BOSS,
  SUBNET_SPRAWL_MINI_BOSS,
  WIN,
];
