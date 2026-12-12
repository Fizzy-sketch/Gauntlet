// Gauntlet palette. Owner: Cameron (aqua).
// The 30 swatches were sampled from a "Cyber Punk" Procreate swatch sheet.
// The four darks come from that sheet's own background. The accents were added for contrast between cards.

// biome-ignore format: all 30 swatches in sheet order, 3 rows of 10
export const SWATCHES = [
  '#95ebf7', '#6be9f7', '#c2f0f9', '#4ddef8', '#44b4f4', '#65b8f9', '#3b92ef', '#93bbf8', '#5c91e3', '#3472d5',
  '#2d5fbc', '#2b4ea1', '#516fed', '#24346e', '#2e3c83', '#7185f7', '#4f56cc', '#4a4fb1', '#7560f2', '#cec0f7',
  '#ebe9f7', '#4c398b', '#a485f4', '#784ecc', '#9756f2', '#6f3ca4', '#c450f2', '#a847cc', '#d97af5', '#f1a1f9',
] as const;

// biome-ignore format: accent ramps, light-base-shade per row
export const ACCENTS = [
  '#ff8fa0', '#ff4d6d', '#b3204f',
  '#ffb37a', '#ff8a3d', '#b5522a',
  '#fff27a', '#ffd23f', '#c98a1b',
  '#b6ff8a', '#4fe08a', '#1b8f6a',
  '#c9ced6', '#8b93a1', '#4d5462',
] as const;

/** Every value is a swatch, a sheet dark or an accent. Darks first, then the sheet rows, then accents. */
export const P = {
  void: '#040711',
  night: '#0b121e',
  deep: '#171936',
  dusk: '#202541',

  aqua: '#95ebf7',
  turquoise: '#6be9f7',
  ice: '#c2f0f9',
  cyan: '#4ddef8',
  sky: '#44b4f4',
  cornflower: '#65b8f9',
  azure: '#3b92ef',
  steel: '#93bbf8',
  denim: '#5c91e3',
  cobalt: '#3472d5',

  royal: '#2d5fbc',
  sapphire: '#2b4ea1',
  blue: '#516fed',
  navy: '#24346e',
  indigo: '#2e3c83',
  periwinkle: '#7185f7',
  iris: '#4f56cc',
  slate: '#4a4fb1',
  violet: '#7560f2',
  lilac: '#cec0f7',

  mist: '#ebe9f7',
  plum: '#4c398b',
  lavender: '#a485f4',
  amethyst: '#784ecc',
  purple: '#9756f2',
  grape: '#6f3ca4',
  magenta: '#c450f2',
  mauve: '#a847cc',
  orchid: '#d97af5',
  pink: '#f1a1f9',

  rose: '#ff8fa0',
  red: '#ff4d6d',
  crimson: '#b3204f',
  peach: '#ffb37a',
  orange: '#ff8a3d',
  rust: '#b5522a',
  lemon: '#fff27a',
  gold: '#ffd23f',
  amber: '#c98a1b',
  lime: '#b6ff8a',
  green: '#4fe08a',
  forest: '#1b8f6a',
  silver: '#c9ced6',
  grey: '#8b93a1',
  graphite: '#4d5462',
} as const;

export type Color = (typeof P)[keyof typeof P];

/** The holographic cycle used for Zero-Day frames. */
export const HOLO: readonly Color[] = [P.gold, P.lemon, P.pink, P.aqua, P.lime, P.lavender];

export const TYPE_COLORS: Record<string, { fill: Color; text: Color }> = {
  flood: { fill: P.turquoise, text: P.void },
  exploit: { fill: P.red, text: P.void },
  injection: { fill: P.green, text: P.void },
  phish: { fill: P.orange, text: P.void },
  credential: { fill: P.gold, text: P.void },
  stealth: { fill: P.purple, text: P.void },
};
