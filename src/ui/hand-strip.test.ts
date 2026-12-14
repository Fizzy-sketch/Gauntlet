import { describe, expect, it } from 'vitest';
import { createHandStrip } from './hand-strip';
import { combatRegions, FIGHT_CARD, HAND_PAD } from './layout';

const CARD_W = FIGHT_CARD.w;
const GAP = HAND_PAD;

function make(count: number) {
  const state = { count };
  const hand = () => combatRegions().hand;
  return { state, hand, strip: createHandStrip(() => ({ count: state.count, hand: hand() })) };
}

function overlaps(strip: ReturnType<typeof make>['strip']): boolean {
  const all = strip.slots();
  return all.some((slot, i) => {
    const next = all[i + 1];
    return next !== undefined && next.x < slot.x + slot.w;
  });
}

describe('createHandStrip', () => {
  it('never overlaps cards, with a full hand of 8 and with a small hand', () => {
    expect(overlaps(make(8).strip)).toBe(false);
    expect(overlaps(make(3).strip)).toBe(false);
  });

  it('shows a full hand of 5 whole, with no scrolling', () => {
    const { strip } = make(5);
    expect(strip.more()).toEqual({ left: 0, right: 0 });
    expect(strip.scrollBy(50)).toBe(false);
  });

  it('centres a hand that fits and reports no cut cards', () => {
    const { strip, hand } = make(4);
    const all = strip.slots();
    const first = all[0];
    const last = all[3];
    if (!first || !last) throw new Error('The hand has too few slots');
    expect(first.x - hand().x).toBe(hand().x + hand().w - (last.x + last.w));
    expect(strip.more()).toEqual({ left: 0, right: 0 });
    expect(strip.scrollBy(50)).toBe(false);
  });

  it('starts a wide hand at the left edge and counts the cards cut on the right', () => {
    const { strip, hand } = make(8);
    expect(strip.slots()[0]?.x).toBe(hand().x + GAP);
    expect(strip.more()).toEqual({ left: 0, right: 3 });
  });

  it('scrolls to the last card and stops there', () => {
    const { strip, hand } = make(8);
    expect(strip.scrollBy(10000)).toBe(true);
    const last = strip.slots()[7];
    expect((last?.x ?? 0) + CARD_W).toBe(hand().x + hand().w - GAP);
    expect(strip.more().right).toBe(0);
    expect(strip.scrollBy(10)).toBe(false);
  });

  it('brings a card that is cut off fully into view', () => {
    const { strip, hand } = make(8);
    strip.reveal(6);
    const slot = strip.slots()[6];
    if (!slot) throw new Error('The hand has too few slots');
    expect(slot.x).toBeGreaterThanOrEqual(hand().x + GAP);
    expect(slot.x + slot.w).toBeLessThanOrEqual(hand().x + hand().w - GAP);
  });

  it('can put a card in the middle of the hand', () => {
    const { strip, hand } = make(8);
    strip.reveal(4, true);
    const slot = strip.slots()[4];
    if (!slot) throw new Error('The hand has too few slots');
    expect(slot.x + slot.w / 2).toBe(hand().x + hand().w / 2);
  });

  it('reads a press and a release on one card as a tap on that card', () => {
    const { strip } = make(8);
    const slot = strip.slots()[2];
    if (!slot) throw new Error('The hand has too few slots');
    expect(strip.pointer({ kind: 'down', x: slot.x + 5, y: slot.y + 5 })).toBeNull();
    expect(strip.pointer({ kind: 'up', x: slot.x + 7, y: slot.y + 5 })).toBe(2);
  });

  it('reads a sideways drag as a scroll and not as a tap', () => {
    const { strip } = make(8);
    const before = strip.slots()[2];
    if (!before) throw new Error('The hand has too few slots');
    strip.pointer({ kind: 'down', x: before.x + 50, y: before.y + 5 });
    strip.pointer({ kind: 'move', x: before.x - 10, y: before.y + 5 });
    expect(strip.dragging).toBe(true);
    expect(strip.slots()[2]?.x).toBe(before.x - 60);
    expect(strip.pointer({ kind: 'up', x: before.x - 10, y: before.y + 5 })).toBeNull();
    expect(strip.dragging).toBe(false);
  });

  it('reads a tap on the empty part of the hand as -1 and ignores a press outside the hand', () => {
    const { strip, hand } = make(1);
    const y = hand().y + hand().h - 20;
    strip.pointer({ kind: 'down', x: hand().x + 4, y });
    expect(strip.pointer({ kind: 'up', x: hand().x + 4, y })).toBe(-1);
    strip.pointer({ kind: 'down', x: hand().x + 4, y: 10 });
    expect(strip.pointer({ kind: 'up', x: hand().x + 4, y: 10 })).toBeNull();
  });

  it('does not pick a card through the rail', () => {
    const { strip, hand } = make(8);
    strip.scrollBy(40);
    expect(strip.cardAt(hand().x - 4, hand().y + 60)).toBe(-1);
  });

  it('keeps the scroll inside the hand when cards leave it', () => {
    const { strip, state, hand } = make(8);
    strip.scrollBy(10000);
    state.count = 5;
    const all = strip.slots();
    const first = all[0];
    const last = all[4];
    if (!first || !last) throw new Error('The hand has too few slots');
    expect(first.x - hand().x).toBe(hand().x + hand().w - (last.x + last.w));
    expect(strip.more()).toEqual({ left: 0, right: 0 });
  });
});
