// Which cards of the player go to a fight: a deck of a fixed size, and the rest waits in the inventory (docs/COMBAT.md, The deck and the inventory). Owner: Cameron (lead).
import combat from './combat.json';

export const DECK_SIZE = combat.player.deckSize;

function take(cards: string[], id: string): boolean {
  const at = cards.indexOf(id);
  if (at >= 0) cards.splice(at, 1);
  return at >= 0;
}

// The deck for a fight: the chosen cards the player still owns, filled up with owned cards in their order.
export function fitDeck(owned: readonly string[], chosen: readonly string[] = []): string[] {
  const left = [...owned];
  const deck = chosen.filter((id, index) => index < DECK_SIZE && take(left, id));
  return [...deck, ...left.slice(0, DECK_SIZE - deck.length)];
}

export function inventoryOf(owned: readonly string[], deck: readonly string[]): string[] {
  const left = [...owned];
  for (const id of deck) take(left, id);
  return left;
}
