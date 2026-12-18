// Plays many fights with a simple auto-player to measure how often a deck beats an enemy. A tool for balance, not part of the game. Owner: Cameron (lead).
import {
  type Card,
  canPlay,
  costOf,
  createFight,
  type EnemyDef,
  endTurn,
  type Fight,
  isStatus,
  knownMatchup,
  nextMove,
  playCard,
  type Rng,
} from './fight';
import { planTurn } from './planner';

// Who plays the fight. 'answers' finds the matchups as it plays and answers a decoy and a trace. 'plans' knows the enemy
// and plans each turn (planner.ts).
export type Player = 'answers' | 'plans';

export interface ClearRate {
  readonly fights: number;
  readonly winRate: number;
  readonly turns: number;
  readonly coverLeft: number;
  readonly cardsLeftInHand: number;
}

const MAX_TURNS = 100;
const FACTOR = { weak: 2, resist: 0.5, normal: 1 };
// A status card deals no damage. The auto-player rates it like a small hit, so it plays one when it is cheap.
const STATUS_WORTH = 3;

// The auto-player values a card by its damage for each Bandwidth, using only the matchups it has found so far.
function worth(fight: Fight, card: Card): number {
  if (isStatus(card)) return STATUS_WORTH / (costOf(fight, card) + 0.5);
  const matchup = knownMatchup(fight, card.damageType) ?? 'normal';
  return (card.damage * card.turns * FACTOR[matchup]) / (costOf(fight, card) + 0.5);
}

// A trace takes its seconds for each card placed, so against one the auto-player places only a card that is worth them.
const TRACE_WORTH = 3;

function damageOf(fight: Fight, card: Card): number {
  return card.damage * card.turns * FACTOR[knownMatchup(fight, card.damageType) ?? 'normal'];
}

function pick(fight: Fight, allowed: (card: Card) => boolean, better: (card: Card, top: Card) => boolean): number {
  let best = -1;
  fight.hand.forEach((card, i) => {
    const top = fight.hand[best];
    if (canPlay(fight, i) && allowed(card) && (!top || better(card, top))) best = i;
  });
  return best;
}

// It answers the two moves that punish a player who does not look: its weakest attack card goes first into a decoy, and
// small cards stay in the hand when the enemy's next move is a trace.
function playTurn(fight: Fight): void {
  const move = nextMove(fight);
  const traced = move?.kind === 'trace' ? TRACE_WORTH * move.amount : 0;
  const worthIt = (card: Card) => traced === 0 || (!isStatus(card) && damageOf(fight, card) >= traced);
  if (fight.decoy) {
    const bait = pick(
      fight,
      (card) => !isStatus(card),
      (card, top) => damageOf(fight, card) < damageOf(fight, top),
    );
    if (bait >= 0) playCard(fight, bait);
  }
  const best = () => pick(fight, worthIt, (card, top) => worth(fight, card) > worth(fight, top));
  for (let at = best(); at >= 0 && fight.outcome === 'playing'; at = best()) playCard(fight, at);
}

function playOut(fight: Fight, player: Player): void {
  while (fight.outcome === 'playing' && fight.turn < MAX_TURNS) {
    if (player === 'plans') planTurn(fight);
    else playTurn(fight);
    endTurn(fight);
  }
}

// `next` is the enemies of the waves after the first, as in createFight.
export function clearRate(
  deck: readonly Card[],
  enemy: EnemyDef,
  fights: number,
  rng: Rng,
  next: readonly EnemyDef[] = [],
  player: Player = 'answers',
  bandwidthStart?: number,
): ClearRate {
  const sum = { wins: 0, turns: 0, cover: 0, hand: 0 };
  for (let i = 0; i < fights; i += 1) {
    const fight = createFight({ deck, enemy, next, rng, ...(bandwidthStart ? { bandwidthStart } : {}) });
    playOut(fight, player);
    sum.turns += fight.turn;
    if (fight.outcome !== 'won') continue;
    sum.wins += 1;
    sum.cover += fight.cover;
    sum.hand += fight.hand.length;
  }
  const wins = Math.max(1, sum.wins);
  return {
    fights,
    winRate: sum.wins / fights,
    turns: sum.turns / fights,
    coverLeft: sum.cover / wins,
    cardsLeftInHand: sum.hand / wins,
  };
}
