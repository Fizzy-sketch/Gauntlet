// Plays many fights with a simple auto-player to measure how often a deck beats an enemy. A tool for balance, not part of the game. Owner: Cameron (lead).
import {
  type Card,
  canPlay,
  canRecycle,
  costOf,
  createFight,
  type EnemyDef,
  endTurn,
  type Fight,
  isStatus,
  knownMatchup,
  playCard,
  type Rng,
  recycleCard,
} from './fight';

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

function bestPlayable(fight: Fight): number {
  let best = -1;
  fight.hand.forEach((card, i) => {
    const top = fight.hand[best];
    if (canPlay(fight, i) && (!top || worth(fight, card) > worth(fight, top))) best = i;
  });
  return best;
}

function recycleWorstResisted(fight: Fight): void {
  if (!canRecycle(fight)) return;
  const resisted = fight.hand.findIndex((card) => knownMatchup(fight, card.damageType) === 'resist');
  if (resisted >= 0) recycleCard(fight, resisted);
}

function playOut(fight: Fight): void {
  while (fight.outcome === 'playing' && fight.turn < MAX_TURNS) {
    for (let pick = bestPlayable(fight); pick >= 0 && fight.outcome === 'playing'; pick = bestPlayable(fight)) {
      playCard(fight, pick);
    }
    recycleWorstResisted(fight);
    endTurn(fight);
  }
}

export function clearRate(deck: readonly Card[], enemy: EnemyDef, fights: number, rng: Rng): ClearRate {
  const sum = { wins: 0, turns: 0, cover: 0, hand: 0 };
  for (let i = 0; i < fights; i += 1) {
    const fight = createFight({ deck, enemy, rng });
    playOut(fight);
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
