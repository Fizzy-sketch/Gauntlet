// Colors of the fight screen, taken from the card palette so that the screen and the cards match (DESIGN.md, D-12, D-22). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { P } from '../cards/palette';

const DAMAGE = tokens.colors.damage;

export interface Ramp {
  readonly deep: string;
  readonly base: string;
  readonly light: string;
}

export const F = {
  ink: P.void,
  surface: P.night,
  raised: P.deep,
  line: P.indigo,
  text: P.silver,
  strong: P.mist,
  muted: P.steel,
  accent: P.ice,
  off: P.dusk,
  offText: P.grey,
  cover: { deep: P.forest, base: P.green, light: P.lime },
  bandwidth: { deep: P.cobalt, base: P.cyan, light: P.aqua },
  damage: { deep: DAMAGE.deep, base: DAMAGE.base, light: DAMAGE.light },
  shield: { deep: P.navy, base: P.blue, light: P.periwinkle },
  cookies: { deep: P.amber, base: P.gold, light: P.lemon },
  warning: { deep: P.rust, base: P.orange, light: P.peach },
  frame: { lit: P.grey, edge: P.graphite },
  sand: P.lemon,
  key: {
    fill: P.indigo,
    lit: P.periwinkle,
    edge: P.navy,
    hoverFill: P.iris,
    hoverLit: P.ice,
    hoverEdge: P.cobalt,
    text: P.mist,
    off: P.dusk,
    offText: P.grey,
  },
  floor: P.night,
  sky: P.void,
  grid: P.grape,
  star: P.lilac,
} as const;

export const FIGHT_BUTTONS = {
  primary: { fill: P.cyan, lip: P.cobalt, text: P.void, off: P.dusk, offText: P.grey },
  confirm: { fill: P.gold, lip: P.amber, text: P.void, off: P.dusk, offText: P.grey },
  neutral: { fill: P.silver, lip: P.graphite, text: P.void, off: P.dusk, offText: P.grey },
} as const;
