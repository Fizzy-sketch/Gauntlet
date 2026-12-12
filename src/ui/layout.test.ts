import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { combatRegions, contains, DETAILS_W, handSlots, RAIL_W, topCardAt } from './layout';
import { GRID_H, GRID_W } from './viewport';

const CARD_W = tokens.card.width;
const MARGIN = tokens.grid.margin;

describe('combatRegions', () => {
  it('fills the whole grid with the rail, enemies, table and hand', () => {
    const r = combatRegions(false);
    expect(r.rail).toEqual({ x: 0, y: 0, w: RAIL_W, h: GRID_H });
    expect(r.enemies.h + r.table.h + r.hand.h).toBe(GRID_H);
    expect(r.enemies.x + r.enemies.w).toBe(GRID_W);
    expect(r.details).toBeNull();
  });

  it('gives the hand room for a card lifted by a selection', () => {
    const r = combatRegions(false);
    expect(r.hand.h).toBeGreaterThanOrEqual(tokens.card.height + tokens.card['select-lift']);
    expect(r.table.h).toBeGreaterThan(0);
  });

  it('takes the details panel out of the play area and never out of the rail', () => {
    const open = combatRegions(true);
    expect(open.rail.w).toBe(RAIL_W);
    expect(open.details).toEqual({ x: GRID_W - DETAILS_W, y: 0, w: DETAILS_W, h: GRID_H });
    expect(open.hand.x + open.hand.w).toBe(GRID_W - DETAILS_W);
  });
});

describe('handSlots', () => {
  const hand = combatRegions(false).hand;

  it('lays four cards side by side with a gap', () => {
    const slots = handSlots(4, hand);
    expect(slots).toHaveLength(4);
    expect((slots[1]?.x ?? 0) - (slots[0]?.x ?? 0)).toBe(CARD_W + MARGIN);
  });

  it('overlaps more cards and never shrinks or leaves the hand', () => {
    for (const count of [5, 7, 10]) {
      const slots = handSlots(count, hand);
      for (const slot of slots) {
        expect(slot.w).toBe(CARD_W);
        expect(slot.x).toBeGreaterThanOrEqual(hand.x + MARGIN);
        expect(slot.x + slot.w).toBeLessThanOrEqual(hand.x + hand.w - MARGIN);
      }
    }
  });

  it('still fits the hand when the details panel is open', () => {
    const narrow = combatRegions(true).hand;
    const slots = handSlots(5, narrow);
    expect((slots[4]?.x ?? 0) + CARD_W).toBeLessThanOrEqual(narrow.x + narrow.w - MARGIN);
  });

  it('returns nothing for an empty hand', () => {
    expect(handSlots(0, hand)).toEqual([]);
  });
});

describe('topCardAt', () => {
  it('picks the card drawn on top where two overlap', () => {
    const slots = handSlots(8, combatRegions(false).hand);
    const second = slots[1];
    if (!second) throw new Error('slot missing');
    expect(contains(second, second.x + 1, second.y + 1)).toBe(true);
    expect(topCardAt(slots, second.x + 1, second.y + 1)).toBe(1);
    expect(topCardAt(slots, 0, 0)).toBe(-1);
  });
});
