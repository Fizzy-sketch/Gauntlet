// Deck and inventory checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import { DECK_SIZE, fitDeck, inventoryOf } from './loadout';

const STARTER = Array.from({ length: DECK_SIZE }, (_, index) => `starter-${index % 5}`);

describe('the deck of a fight', () => {
  it('is the first cards owned when the player chose none, and a bought card waits in the inventory', () => {
    const owned = [...STARTER, 'bought-a', 'bought-a', 'bought-b'];
    const deck = fitDeck(owned);
    expect(deck).toEqual(STARTER);
    expect(inventoryOf(owned, deck)).toEqual(['bought-a', 'bought-a', 'bought-b']);
  });

  it('keeps the chosen cards and never grows past its size', () => {
    const owned = [...STARTER, 'bought-a', 'bought-b'];
    const chosen = ['bought-a', ...STARTER.slice(1)];
    expect(fitDeck(owned, chosen)).toEqual(chosen);
    expect(inventoryOf(owned, chosen)).toEqual(['starter-0', 'bought-b']);
    expect(fitDeck(owned, [...chosen, 'bought-b'])).toHaveLength(DECK_SIZE);
  });

  it('fills the place of a chosen card that was sold, and holds no more copies than are owned', () => {
    const chosen = ['bought-a', 'bought-a', ...STARTER.slice(2)];
    const deck = fitDeck([...STARTER, 'bought-a'], chosen);
    expect(deck).toHaveLength(DECK_SIZE);
    expect(deck.filter((id) => id === 'bought-a')).toHaveLength(1);
    expect(fitDeck(STARTER, chosen).sort()).toEqual([...STARTER].sort());
  });
});
