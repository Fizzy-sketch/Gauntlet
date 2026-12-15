// Deck view checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import { cardById } from '../combat';
import { createDeckView } from './deck-view';
import { checkFit } from './fit-check';

const ALL_CARDS = cardsFile.cards.map((card) => cardById(card.id));

function viewOf(count: number) {
  const said: string[] = [];
  let closed = 0;
  const view = createDeckView({
    announcer: { say: (text: string) => said.push(text), remove: () => undefined },
    deck: ALL_CARDS.slice(0, count),
    onClose: () => {
      closed += 1;
    },
  });
  return { view, said, closed: () => closed };
}

describe('the deck view', () => {
  it('shows the count of the deck, with no text out of place', () => {
    const { view } = viewOf(ALL_CARDS.length);
    const report = checkFit((ctx) => view.draw(ctx, 0));
    expect(report.texts.some((drawn) => drawn.text === `DECK  ${ALL_CARDS.length}`)).toBe(true);
    expect(report.overflows).toEqual([]);
  });

  it('reads the card that the arrow keys reach, and stops at the last card', () => {
    const { view, said } = viewOf(20);
    const sorted = ALL_CARDS.slice(0, 20).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    view.key('ArrowRight');
    expect(said.at(-1)).toContain(sorted[1]?.name);
    for (let step = 0; step < 10; step += 1) view.key('ArrowDown');
    expect(said.at(-1)).toContain(sorted[19]?.name);
  });

  it('scrolls only a deck that does not fit', () => {
    expect(viewOf(20).view.scroll(1)).toBe(false);
    expect(viewOf(ALL_CARDS.length).view.scroll(1)).toBe(ALL_CARDS.length > 35);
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
