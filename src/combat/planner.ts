// An auto-player that knows the enemy and plans its turn: it tries every order of the hand that it can pay for and keeps the best (docs/COMBAT.md, How to measure). A tool for balance, not part of the game. Owner: Cameron (lead).
import { ABILITIES } from './abilities';
import combat from './combat.json';
import { cardValue } from './deck-build';
import { type Card, canPlay, costOf, type EnemyDef, endTurn, type Fight, isStatus, playCard } from './fight';

interface Weights {
  readonly bandwidth: number;
  readonly cover: number;
}

interface Plan {
  score: number;
  cards: string[];
  tried: number;
}

// How the planner counts what a turn leaves behind, against the damage it deals. Set by trying values at the world boss.
const BANDWIDTH_SHARE = 1.1;
const COVER_SHARE = 0.5;
const SHIELD_SHARE = 0.8;
const DODGE_MOST = 6;
const DOUBLE_WORTH = 3;
const SETTLED = 1e6;
const PLAYS_MOST = 6;
const TRIES_MOST = 4000;

function copyOf(fight: Fight): Fight {
  return {
    ...fight,
    ahead: [...fight.ahead],
    dealt: { ...fight.dealt },
    known: new Set(fight.known),
    resists: [...fight.resists],
    drawPile: [...fight.drawPile],
    hand: [...fight.hand],
    discard: [...fight.discard],
    stage: fight.stage.map((entry) => ({ ...entry })),
    freePlayed: [...fight.freePlayed],
    playedThisTurn: [...fight.playedThisTurn],
    playedThisFight: [...fight.playedThisFight],
    pending: [...fight.pending],
    dots: fight.dots.map((dot) => ({ ...dot })),
  };
}

function detectOf(enemy: EnemyDef): number {
  const seconds = enemy.moves.reduce((sum, move) => sum + (move.kind === 'detect' ? move.amount : 0), 0);
  return Math.max(1, seconds / enemy.moves.length);
}

// A Bandwidth is worth what the cards still to play deal for one, and a second of Cover the damage of the turn it buys.
function weightsOf(fight: Fight): Weights {
  const left = [...fight.hand, ...fight.drawPile];
  const value = left.reduce((sum, card) => sum + cardValue(card, fight.enemy), 0);
  const cost = left.reduce((sum, card) => sum + card.cost, 0);
  const forOne = value / Math.max(1, cost);
  return {
    bandwidth: forOne * BANDWIDTH_SHARE,
    cover: ((combat.player.bandwidthPerTurn * forOne) / detectOf(fight.enemy)) * COVER_SHARE,
  };
}

function matchup(fight: Fight, card: Card): number {
  if (fight.enemy.weak.includes(card.damageType)) return combat.matchup.weak;
  return fight.resists.includes(card.damageType) ? combat.matchup.resist : 1;
}

function score(fight: Fight, weights: Weights): number {
  const toGo = fight.hp + fight.ahead.reduce((sum, enemy) => sum + enemy.hp, 0);
  if (fight.outcome === 'won') return SETTLED - fight.turn;
  if (fight.outcome === 'lost') return -SETTLED - toGo;
  const coming = fight.dots.reduce((sum, dot) => sum + dot.card.damage * dot.turnsLeft * matchup(fight, dot.card), 0);
  const skipped = fight.skips > 0 ? fight.enemy.moves[fight.moveIndex % fight.enemy.moves.length] : undefined;
  const spared =
    skipped?.kind === 'detect'
      ? weights.cover * skipped.amount
      : skipped?.kind === 'shield'
        ? SHIELD_SHARE * skipped.amount
        : 0;
  return (
    coming -
    toGo -
    fight.shield * SHIELD_SHARE +
    weights.bandwidth * fight.bandwidth +
    weights.cover * (fight.cover + Math.min(fight.dodge, DODGE_MOST)) +
    spared +
    (fight.doubleType ? DOUBLE_WORTH : 0)
  );
}

function search(fight: Fight, weights: Weights, played: string[], plan: Plan): void {
  plan.tried += 1;
  const ended = copyOf(fight);
  endTurn(ended);
  const result = score(ended, weights);
  if (result > plan.score) {
    plan.score = result;
    plan.cards = [...played];
  }
  if (played.length >= PLAYS_MOST || plan.tried > TRIES_MOST) return;
  const seen = new Set<string>();
  fight.hand.forEach((card, at) => {
    if (seen.has(card.id) || !canPlay(fight, at)) return;
    seen.add(card.id);
    const next = copyOf(fight);
    playCard(next, at);
    search(next, weights, [...played, card.id], plan);
  });
}

const drawsForFree = (fight: Fight) => (card: Card, at: number) =>
  isStatus(card) && costOf(fight, card) === 0 && (ABILITIES[card.ability.id]?.draw ?? 0) > 0 && canPlay(fight, at);

// Places the cards of one turn. A free status card that draws goes first, so the search sees no card before the player would.
export function planTurn(fight: Fight): void {
  for (let at = fight.hand.findIndex(drawsForFree(fight)); at >= 0; at = fight.hand.findIndex(drawsForFree(fight))) {
    playCard(fight, at);
  }
  const plan: Plan = { score: Number.NEGATIVE_INFINITY, cards: [], tried: 0 };
  search(fight, weightsOf(fight), [], plan);
  for (const id of plan.cards) {
    playCard(
      fight,
      fight.hand.findIndex((card) => card.id === id),
    );
  }
}
