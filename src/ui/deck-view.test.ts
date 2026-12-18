// Deck view checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import { type Card, cardById } from '../combat';
import { createDeckView } from './deck-view';
import { checkFit } from './fit-check';

const ALL_CARDS = cardsFile.cards.map((card) => cardById(card.id));
const BY_COST = (a: Card, b: Card) => a.cost - b.cost || a.name.localeCompare(b.name);
// A point on the first card of the deck and one on the first card of the inventory.
const FIRST_OF_DECK = { x: 280, y: 65 };
const FIRST_OF_INVENTORY = { x: 280, y: 235 };
// The height of a row of small cards with its gap.
const ROW = 52;
const SORTED = ALL_CARDS.slice(0, 20).sort(BY_COST);

function viewOf(count: number, spare = 0) {
  const said: string[] = [];
  const decks: string[][] = [];
  let closed = 0;
  const view = createDeckView({
    announcer: { say: (text: string) => said.push(text), remove: () => undefined },
    deck: ALL_CARDS.slice(0, count),
    inventory: ALL_CARDS.slice(count, count + spare),
    onChange: (deck) => decks.push(deck.map((card) => card.id)),
    onClose: () => {
      closed += 1;
    },
  });
  return { view, said, decks, closed: () => closed };
}

describe('the deck view', () => {
  it('shows the count of the deck and of the inventory, with no text out of place', () => {
    const { view } = viewOf(20, ALL_CARDS.length - 20);
    const report = checkFit((ctx) => view.draw(ctx, 0));
    expect(report.texts.some((drawn) => drawn.text === 'DECK  20')).toBe(true);
    expect(report.overflows).toEqual([]);
  });

  it('reads the card that the arrow keys reach, and stops at the last card', () => {
    const { view, said } = viewOf(20);
    view.key('ArrowRight');
    expect(said.at(-1)).toContain(SORTED[1]?.name);
    for (let step = 0; step < 10; step += 1) view.key('ArrowDown');
    expect(said.at(-1)).toContain(SORTED[19]?.name);
  });

  it('goes from the deck down to the inventory and back up', () => {
    const { view, said } = viewOf(20, 3);
    for (let step = 0; step < 3; step += 1) view.key('ArrowDown');
    expect(said.at(-1)).toContain('In the inventory');
    view.key('ArrowUp');
    expect(said.at(-1)).toContain(SORTED[14]?.name);
  });

  it('swaps a held card of the deck with a card of the inventory', () => {
    const { view, said, decks } = viewOf(20, 3);
    const spare = ALL_CARDS.slice(20, 23).sort(BY_COST);
    view.key('Enter');
    expect(said.at(-1)).toContain('held');
    for (let step = 0; step < 3; step += 1) view.key('ArrowDown');
    view.key('Enter');
    expect(decks).toHaveLength(1);
    expect(decks[0]).toHaveLength(20);
    expect(decks[0]).toContain(spare[0]?.id);
    expect(decks[0]).not.toContain(SORTED[0]?.id);
    expect(said.at(-1)).toContain(`${SORTED[0]?.name} is in the inventory`);
  });

  it('swaps with two presses of the pointer, and a second press on the held card puts it back', () => {
    const { view, said, decks } = viewOf(20, 3);
    const press = (at: { x: number; y: number }) => {
      view.pointer({ kind: 'down', ...at });
      view.pointer({ kind: 'up', ...at });
    };
    press(FIRST_OF_DECK);
    press(FIRST_OF_DECK);
    expect(said.at(-1)).toContain('put back');
    press(FIRST_OF_INVENTORY);
    expect(decks).toEqual([]);
    press(FIRST_OF_DECK);
    expect(decks).toHaveLength(1);
    expect(decks[0]).not.toContain(SORTED[0]?.id);
  });

  it('holds no card while the inventory is empty', () => {
    const { view, said, decks } = viewOf(20);
    view.key('Enter');
    expect(said.at(-1)).toContain('inventory is empty');
    view.key('ArrowRight');
    view.key('Enter');
    expect(decks).toEqual([]);
  });

  it('scrolls only an inventory that does not fit', () => {
    expect(viewOf(20, 14).view.scroll(1)).toBe(false);
    expect(viewOf(20, 15).view.scroll(1)).toBe(true);
  });

  it('closes with Escape, with D and with a press outside', () => {
    const { view, closed } = viewOf(20);
    view.key('Escape');
    view.key('d');
    view.pointer({ kind: 'down', x: 2, y: 2 });
    view.pointer({ kind: 'up', x: 2, y: 2 });
    expect(closed()).toBe(3);
  });
});

describe('a drag in the inventory of the deck view', () => {
  const spare = ALL_CARDS.slice(20, 41).sort(BY_COST);
  const drag = (view: ReturnType<typeof viewOf>['view'], dy: number) => {
    view.pointer({ kind: 'down', ...FIRST_OF_INVENTORY });
    for (let y = 0; Math.abs(y) < Math.abs(dy); y += Math.sign(dy) * 6)
      view.pointer({ kind: 'move', x: FIRST_OF_INVENTORY.x, y: FIRST_OF_INVENTORY.y + y });
    view.pointer({ kind: 'move', x: FIRST_OF_INVENTORY.x, y: FIRST_OF_INVENTORY.y + dy });
    view.pointer({ kind: 'up', x: FIRST_OF_INVENTORY.x, y: FIRST_OF_INVENTORY.y + dy });
  };
  const tap = (view: ReturnType<typeof viewOf>['view']) => {
    view.pointer({ kind: 'down', ...FIRST_OF_INVENTORY });
    view.pointer({ kind: 'up', ...FIRST_OF_INVENTORY });
  };

  it('scrolls a row for each row of the drag, and holds no card', () => {
    const { view, said } = viewOf(20, 21);
    drag(view, -ROW);
    expect(said.some((text) => text.includes('held'))).toBe(false);
    tap(view);
    expect(said.at(-1)).toContain(`${spare[7]?.name} held`);
  });

  it('stops at the last row and comes back down', () => {
    const { view, said } = viewOf(20, 21);
    drag(view, -5 * ROW);
    drag(view, ROW);
    tap(view);
    expect(said.at(-1)).toContain(`${spare[0]?.name} held`);
  });

  it('scrolls nothing when the inventory fits, and a press that does not move holds its card', () => {
    const { view, said } = viewOf(20, 14);
    drag(view, -ROW);
    expect(said.some((text) => text.includes('held'))).toBe(false);
    tap(view);
    expect(said.at(-1)).toContain('held');
  });
});

describe('the deck view of a run where every card fights (D-104)', () => {
  it('shows every owned card and never swaps one', () => {
    const said: string[] = [];
    const decks: string[][] = [];
    const view = createDeckView({
      announcer: { say: (text: string) => said.push(text), remove: () => undefined },
      deck: ALL_CARDS.slice(0, 20),
      inventory: ALL_CARDS.slice(20, 30),
      collection: true,
      onChange: (deck) => decks.push(deck.map((card) => card.id)),
      onClose: () => undefined,
    });
    expect(said[0]).toBe('Your cards: 30. Every card you own fights.');
    for (const at of [FIRST_OF_DECK, FIRST_OF_INVENTORY]) {
      view.pointer({ kind: 'down', ...at });
      view.pointer({ kind: 'up', ...at });
    }
    view.key('Enter');
    expect(decks).toEqual([]);
  });
});
