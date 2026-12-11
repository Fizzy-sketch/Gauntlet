// Gauntlet palette. Owner: Cameron (aqua).
// The 30 swatches were sampled from a "Cyber Punk" Procreate swatch sheet.
// The four darks come from that sheet's own background.

/** All 30 swatches, in sheet order (3 rows of 10). */
export const SWATCHES = [
  '#95ebf7', '#6be9f7', '#c2f0f9', '#4ddef8', '#44b4f4', '#65b8f9', '#3b92ef', '#93bbf8', '#5c91e3', '#3472d5',
  '#2d5fbc', '#2b4ea1', '#516fed', '#24346e', '#2e3c83', '#7185f7', '#4f56cc', '#4a4fb1', '#7560f2', '#cec0f7',
  '#ebe9f7', '#4c398b', '#a485f4', '#784ecc', '#9756f2', '#6f3ca4', '#c450f2', '#a847cc', '#d97af5', '#f1a1f9',
] as const;

/** Names for the colors the game uses. Every value is a swatch or a sheet dark. */
export const P = {
  // Darks from the sheet background
  void: '#040711',
  night: '#0b121e',
  deep: '#171936',
  dusk: '#202541',
  // Row 1: cyans and light blues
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
  // Row 2: blues and indigos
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
  // Row 3: violets and pinks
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
} as const;

export type Color = (typeof P)[keyof typeof P];

/** The holographic cycle used for Zero-Day frames. */
export const HOLO: readonly Color[] = [P.pink, P.lilac, P.ice, P.aqua, P.orchid, P.lavender];

/** Damage-type colors: fill and the text color that reads on it. */
export const TYPE_COLORS: Record<string, { fill: Color; text: Color }> = {
  flood: { fill: P.turquoise, text: P.void },
  exploit: { fill: P.cobalt, text: P.mist },
  injection: { fill: P.violet, text: P.mist },
  phish: { fill: P.orchid, text: P.void },
  credential: { fill: P.ice, text: P.void },
  stealth: { fill: P.plum, text: P.mist },
};
