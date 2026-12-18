import { describe, expect, it } from 'vitest';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { difficultyOf } from '../economy/difficulty';
import { cardValue, deckAgainst, deckOfRun, strongestDeck, turnsUntilCaught } from './deck-build';
import { cardById, enemyById } from './fight';
import { DECK_SIZE } from './loadout';

const ALL = cardsFile.cards;
const BOSS = enemyById('hsiawen-hull');
const total = (deck: readonly { cost: number }[]) => deck.reduce((sum, card) => sum + card.cost, 0);

describe('cardValue', () => {
  it('counts a weak spot double and a resisted type half, and nothing of the enemy when none is given', () => {
    expect(cardValue(cardById('lunar-spider'))).toBe(9);
    expect(cardValue(cardById('lunar-spider'), BOSS)).toBe(18);
    expect(cardValue(cardById('gekko-jackal'), BOSS)).toBe(4);
    expect(cardValue(cardById('rogue-insider'), BOSS)).toBe(9);
  });
});

describe('the decks of the simulations', () => {
  it('fills the deck of a fight from the cards a player owns', () => {
    expect(strongestDeck(ALL)).toHaveLength(DECK_SIZE);
    expect(deckAgainst(ALL, BOSS)).toHaveLength(DECK_SIZE);
    expect(deckAgainst(ALL.slice(0, 5), BOSS)).toHaveLength(5);
  });

  it('builds a deck against an enemy that is worth more against it than the strongest deck', () => {
    const worth = (deck: readonly (typeof ALL)[number][]) => deck.reduce((sum, card) => sum + cardValue(card, BOSS), 0);
    expect(worth(deckAgainst(ALL, BOSS, total(strongestDeck(ALL))))).toBeGreaterThanOrEqual(worth(strongestDeck(ALL)));
  });

  it('keeps the deck inside the Bandwidth it is given', () => {
    expect(total(deckAgainst(ALL, BOSS, 30))).toBeLessThanOrEqual(30);
  });

  it('counts the turns until the detect moves of the world boss have taken all the Cover', () => {
    expect(turnsUntilCaught(BOSS)).toBe(12);
  });
});

describe('the deck of a run, from a save', () => {
  const starter = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
  const bought = ['fancy-bear', 'log4shell', 'cozy-bear', 'agent-swarm', 'claude-code'];
  const owned = [...starter, ...bought];
  const sorted = (ids: readonly string[]) => [...ids].sort();

  it('gives a save of Medium from before 2026-12-18, which holds no deck, the strongest twenty of its cards', () => {
    const deck = deckOfRun(owned, [], difficultyOf('medium'), cardById);
    expect(deck).toHaveLength(DECK_SIZE);
    expect(sorted(deck)).toEqual(sorted(strongestDeck(owned.map(cardById)).map((card) => card.id)));
    for (const id of deck) expect(owned).toContain(id);
  });

  it('keeps the deck a player of Medium chose, and fills the place of a card that was sold', () => {
    const chosen = [...starter.slice(0, DECK_SIZE - 1), 'fancy-bear'];
    expect(deckOfRun(owned, chosen, difficultyOf('medium'), cardById)).toEqual(chosen);
    const sold = owned.filter((id) => id !== 'fancy-bear');
    const deck = deckOfRun(sold, chosen, difficultyOf('medium'), cardById);
    expect(deck).toHaveLength(DECK_SIZE);
    expect(deck).not.toContain('fancy-bear');
  });

  it('puts every owned card in the fight on Easy, whatever the save holds as the deck', () => {
    expect(deckOfRun(owned, bought, difficultyOf('easy'), cardById)).toEqual(owned);
  });

  it('leaves a save of Hard, and a save with no difficulty, with the deck it holds', () => {
    const chosen = [...bought, ...starter.slice(0, DECK_SIZE - bought.length)];
    expect(deckOfRun(owned, chosen, difficultyOf('hard'), cardById)).toEqual(chosen);
    expect(deckOfRun(owned, chosen, null, cardById)).toEqual(chosen);
    expect(deckOfRun(owned, [], null, cardById)).toEqual(starter.slice(0, DECK_SIZE));
  });
});
