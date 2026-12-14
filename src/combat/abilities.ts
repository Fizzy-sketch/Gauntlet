// What each card ability does in a fight, keyed by the ability id in src/cards/cards.json. Owner: Cameron (lead).
// An ability with status true makes its card a status card: it acts when it is placed and deals no damage (docs/COMBAT.md).
import type { Fight } from './fight';

export interface Pending {
  readonly family: string | null;
  readonly discount: number;
  readonly bonus: number;
}

export interface Ability {
  readonly status?: boolean;
  readonly bonus?: (fight: Fight) => number;
  readonly draw?: number;
  readonly reveal?: boolean;
  readonly loseCover?: number;
  readonly next?: Pending;
  readonly ignoreResist?: string;
  readonly bypass?: boolean;
  readonly cookies?: number;
  readonly cookieShare?: number;
  readonly cookiesPerTick?: number;
  readonly bandwidthNext?: number;
  readonly skipEnemy?: boolean;
  readonly returnOnce?: boolean;
  readonly doubleNext?: string;
  readonly removeResist?: boolean;
  readonly shieldsOff?: boolean;
  readonly destroyShield?: boolean;
  readonly twiceVs?: string;
  readonly freeType?: string;
}

const NEXT_CARD_CHEAPER: Pending = { family: null, discount: 1, bonus: 0 };
// "Hits all enemies" does nothing yet: a fight has one enemy until Tony designs fights with more.
const HITS_ALL: Ability = {};

const floodThisTurn = (fight: Fight) => fight.playedThisTurn.filter((card) => card.damageType === 'flood').length;
const atFullHp = (fight: Fight) => fight.hp === fight.enemy.hp;

export const ABILITIES: Readonly<Record<string, Ability>> = {
  'copy-paste': { bonus: (fight) => fight.playedThisFight.filter((card) => card.id === 'exploit-kit').length },
  recon: { status: true, reveal: true, draw: 1 },
  infect: { bonus: (fight) => 2 * floodThisTurn(fight) },
  'crowdsourced-ddos': { bonus: floodThisTurn },
  'ddos-for-hire': { loseCover: 1 },
  loader: { next: NEXT_CARD_CHEAPER },
  broker: { status: true, next: NEXT_CARD_CHEAPER },
  'lure-campaign': HITS_ALL,
  'leak-channel': { status: true, draw: 2 },
  'badge-access': { ignoreResist: 'always' },
  'data-dump': { status: true, cookies: 15, draw: 1 },
  'christmas-raid': { bonus: (fight) => (atFullHp(fight) ? 3 : 0) },
  'quiet-loader': { bypass: true },
  'cash-out': { bandwidthNext: 1 },
  'double-extortion': { bonus: (fight) => (fight.hp < fight.enemy.hp / 2 ? 5 : 0) },
  'sell-access': { next: { family: 'SPIDER', discount: 1, bonus: 2 } },
  'mass-exploit': { twiceVs: 'waf' },
  encrypt: { skipEnemy: true },
  'help-desk-call': { bypass: true, bandwidthNext: 1 },
  rebrand: { returnOnce: true },
  'triple-extortion': { bonus: (fight) => 2 * fight.playedThisTurn.length },
  'one-to-many': HITS_ALL,
  siege: {},
  lure: { doubleNext: 'credential' },
  'remote-hire': { bypass: true, cookiesPerTick: 10 },
  'log-wipe': { removeResist: true },
  spearphish: { draw: 1, bonus: (fight) => (atFullHp(fight) ? 4 : 0) },
  'double-life': { cookieShare: 0.5 },
  'fake-interview': { reveal: true, doubleNext: 'credential' },
  'live-off-the-land': { bypass: true },
  'supply-chain': { shieldsOff: true },
  wiper: { destroyShield: true, loseCover: 3 },
  heist: { cookieShare: 1 },
  'christmas-zero-day': { ignoreResist: 'waf' },
  wormable: { freeType: 'exploit' },
  'air-gap-jumper': { bypass: true },
};
