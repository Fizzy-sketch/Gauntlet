// Picks the twenty cards of a fight from all the cards a player owns, for the simulations (docs/COMBAT.md, How to measure). A tool for balance, not part of the game. Owner: Cameron (lead).
import { ABILITIES } from './abilities';
import combat from './combat.json';
import { type Card, type EnemyDef, PLAYER } from './fight';
import { DECK_SIZE, fitDeck } from './loadout';

// What a card is worth besides its damage, in damage. Rough values, set by hand.
const WORTH = {
  skip: 8,
  dodgeMost: 10,
  bandwidth: 5,
  draw: 2,
  statusDraw: 1,
  shieldBreak: 6,
  coverLost: 2,
  returns: 1.8,
};
// The world boss is won most often with this much Bandwidth above what the turns of the fight give (measured 2026-12-16).
const SPARE_BANDWIDTH = 9;
const BANDWIDTH_MOST = 60;
const TURNS_MOST = 20;

function factor(card: Card, enemy: EnemyDef | null): number {
  if (!enemy) return 1;
  if (enemy.weak.includes(card.damageType)) return combat.matchup.weak;
  const resisted = enemy.resist.includes(card.damageType) && ABILITIES[card.ability.id]?.ignoreResist !== 'always';
  return resisted ? combat.matchup.resist : 1;
}

// The damage a card is worth in a fight. With no enemy it is the damage on the card: a player who does not know the enemy.
export function cardValue(card: Card, enemy: EnemyDef | null = null): number {
  const ability = ABILITIES[card.ability.id] ?? {};
  if (ability.status) {
    const shield = ability.destroyShield && enemy ? WORTH.shieldBreak : 0;
    return (ability.draw ?? 0) * WORTH.statusDraw + (ability.dodge ?? 0) + shield;
  }
  const damage = card.damage * card.turns * factor(card, enemy);
  if (!enemy) return damage;
  const extras =
    (ability.skipEnemy ? WORTH.skip : 0) +
    Math.min(ability.dodge ?? 0, WORTH.dodgeMost) +
    (ability.bandwidthNext ?? 0) * WORTH.bandwidth +
    (ability.draw ?? 0) * WORTH.draw;
  return (damage + extras) * (ability.returnOnce ? WORTH.returns : 1) - (ability.loseCover ?? 0) * WORTH.coverLost;
}

const forBandwidth = (card: Card) => cardValue(card) / (card.cost + 0.5);

// The deck of a player who does not know the enemy: the cards with the most damage for a Bandwidth.
export function strongestDeck(owned: readonly Card[]): Card[] {
  return [...owned].sort((a, b) => forBandwidth(b) - forBandwidth(a)).slice(0, DECK_SIZE);
}

// The turn on which the detect moves of an enemy have taken all the Cover.
export function turnsUntilCaught(enemy: EnemyDef): number {
  let cover = PLAYER.cover;
  let turn = 0;
  while (cover > 0 && turn < TURNS_MOST) {
    const move = enemy.moves[turn % enemy.moves.length];
    if (move?.kind === 'detect') cover -= move.amount;
    turn += 1;
  }
  return turn;
}

function bandwidthFor(enemy: EnemyDef): number {
  const turns = turnsUntilCaught(enemy);
  return Math.min(BANDWIDTH_MOST, PLAYER.bandwidthStart + PLAYER.bandwidthPerTurn * (turns - 2) + SPARE_BANDWIDTH);
}

// The deck of a player who knows the enemy: the cards worth the most against it that the Bandwidth of the fight can pay.
export function deckAgainst(owned: readonly Card[], enemy: EnemyDef, bandwidth = bandwidthFor(enemy)): Card[] {
  const size = Math.min(DECK_SIZE, owned.length);
  const width = bandwidth + 1;
  const best = new Array<number>((size + 1) * width).fill(Number.NEGATIVE_INFINITY);
  const picks = new Array<readonly Card[] | undefined>((size + 1) * width);
  best[0] = 0;
  picks[0] = [];
  for (const card of owned) {
    const value = cardValue(card, enemy);
    for (let count = size - 1; count >= 0; count -= 1) {
      for (let cost = bandwidth - card.cost; cost >= 0; cost -= 1) {
        const from = count * width + cost;
        const to = from + width + card.cost;
        const picked = picks[from];
        const total = (best[from] ?? Number.NEGATIVE_INFINITY) + value;
        if (!picked || total <= (best[to] ?? Number.NEGATIVE_INFINITY)) continue;
        best[to] = total;
        picks[to] = [...picked, card];
      }
    }
  }
  let top: readonly Card[] | undefined;
  let topValue = Number.NEGATIVE_INFINITY;
  for (let cost = 0; cost <= bandwidth; cost += 1) {
    const at = size * width + cost;
    const value = best[at] ?? Number.NEGATIVE_INFINITY;
    if (picks[at] && value > topValue) {
      topValue = value;
      top = picks[at];
    }
  }
  return top ? [...top] : deckAgainst(owned, enemy, bandwidth + PLAYER.bandwidthPerTurn);
}

export interface DeckRule {
  readonly wholeCollection?: boolean;
  readonly autoDeck?: boolean;
}

// The cards of a fight, as ids, from the owned cards and the deck the save holds (docs/COMBAT.md, The three difficulties).
export function deckOfRun(
  owned: readonly string[],
  chosen: readonly string[],
  rule: DeckRule | null,
  cardOf: (id: string) => Card,
): string[] {
  if (rule?.wholeCollection === true) return [...owned];
  if (rule?.autoDeck === true && chosen.length === 0) return strongestDeck(owned.map(cardOf)).map((card) => card.id);
  return fitDeck(owned, chosen);
}
