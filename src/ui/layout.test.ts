import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { PLAYER } from '../combat';
import { SHADOW_REACH } from './enemy-art';
import {
  attackSlot,
  combatRegions,
  contains,
  drawOrder,
  ENEMY_SLOT,
  enemyPlate,
  enemySpot,
  FIGHT_CARD,
  HAND_GAP,
  HAND_PAD,
  handSlots,
  POPUP_W,
  popupRect,
  RAIL_W,
  STATUS_SCALE,
  stageLanes,
  statusSlot,
  topCardAt,
} from './layout';
import { GRID_H, GRID_W } from './viewport';

const CARD_W = FIGHT_CARD.w;

describe('combatRegions', () => {
  it('fills the whole grid with the rail, enemies, table and hand', () => {
    const r = combatRegions();
    expect(r.rail).toEqual({ x: 0, y: 0, w: RAIL_W, h: GRID_H });
    expect(r.enemies.h + r.table.h + r.hand.h).toBe(GRID_H);
    expect(r.enemies.x + r.enemies.w).toBe(GRID_W);
    expect(r.hand.x).toBe(RAIL_W);
  });

  it('keeps the plate of the enemy in the top left corner, clear of the largest enemy and of the stage', () => {
    const r = combatRegions();
    const plate = enemyPlate(r.enemies);
    const slot = enemySpot(r.enemies, ENEMY_SLOT);
    expect(ENEMY_SLOT).toBe(tokens.sprite.boss);
    expect(plate.x).toBe(r.enemies.x + tokens.grid.margin);
    expect(plate.x + plate.w).toBeLessThan(slot.x - SHADOW_REACH);
    expect(plate.y + plate.h).toBeLessThan(stageLanes(r.table).panel.y);
    expect(slot.y - SHADOW_REACH).toBeGreaterThanOrEqual(0);
    expect(slot.y + slot.h + SHADOW_REACH).toBeLessThan(stageLanes(r.table).panel.y);
  });

  it('gives the hand room for a card lifted by a selection', () => {
    const r = combatRegions();
    expect(r.hand.h).toBeGreaterThanOrEqual(FIGHT_CARD.h + tokens.card['select-lift']);
    expect(r.table.h).toBeGreaterThan(0);
  });

  it('fits a full hand side by side, with no scrolling', () => {
    const room = combatRegions().hand.w - 2 * HAND_PAD;
    expect(PLAYER.handLimit * CARD_W + (PLAYER.handLimit - 1) * HAND_GAP).toBeLessThanOrEqual(room);
  });

  it('puts the side column right of the hand, to the edge of the screen', () => {
    const r = combatRegions();
    expect(r.side.x).toBe(r.hand.x + r.hand.w);
    expect(r.side.x + r.side.w).toBe(GRID_W);
    expect(r.side.y).toBe(r.hand.y);
  });
});

describe('the stage', () => {
  const lanes = stageLanes(combatRegions().table);
  const inside = (inner: { x: number; y: number; w: number; h: number }, outer: typeof inner) =>
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.w <= outer.x + outer.w &&
    inner.y + inner.h <= outer.y + outer.h;

  it('keeps the two lanes inside the panel and apart from each other', () => {
    expect(inside(lanes.status, lanes.panel)).toBe(true);
    expect(inside(lanes.attacks, lanes.panel)).toBe(true);
    expect(lanes.attacks.x).toBeGreaterThan(lanes.status.x + lanes.status.w);
  });

  it('has a slot inside the status lane for every status card the stage can hold, at half size', () => {
    for (let i = 0; i < PLAYER.stageStatus; i += 1) {
      const slot = statusSlot(lanes.status, i);
      expect(slot.w).toBe(CARD_W * STATUS_SCALE);
      expect(inside(slot, lanes.status), `slot ${i}`).toBe(true);
    }
  });

  it('has a whole slot inside the attack lane for every attack card the stage can hold, with no overlap', () => {
    for (let i = 0; i < PLAYER.stageAttacks; i += 1) {
      const slot = attackSlot(lanes.attacks, i);
      expect(inside(slot, lanes.attacks), `slot ${i}`).toBe(true);
      if (i > 0) expect(slot.x).toBeGreaterThanOrEqual(attackSlot(lanes.attacks, i - 1).x + CARD_W);
    }
  });
});

describe('popupRect', () => {
  const hand = combatRegions().hand;
  const slots = handSlots(5, hand);

  it('sits above its card and is centred on it', () => {
    const card = slots[2];
    if (!card) throw new Error('slot missing');
    const popup = popupRect(card, 120);
    expect(popup.w).toBe(POPUP_W);
    expect(popup.y + popup.h).toBeLessThan(card.y);
    expect(popup.x + popup.w / 2).toBe(card.x + card.w / 2);
  });

  it('stays on the screen and off the rail for the first and the last card', () => {
    for (const card of [slots[0], slots[4]]) {
      if (!card) throw new Error('slot missing');
      const popup = popupRect(card, 200);
      expect(popup.x).toBeGreaterThanOrEqual(RAIL_W);
      expect(popup.x + popup.w).toBeLessThanOrEqual(GRID_W);
      expect(popup.y).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('handSlots', () => {
  const hand = combatRegions().hand;

  it('lays four cards side by side with a gap', () => {
    const slots = handSlots(4, hand);
    expect(slots).toHaveLength(4);
    expect((slots[1]?.x ?? 0) - (slots[0]?.x ?? 0)).toBe(CARD_W + HAND_GAP);
  });

  it('overlaps more cards and never shrinks or leaves the hand', () => {
    for (const count of [5, 7, 10]) {
      const slots = handSlots(count, hand);
      for (const slot of slots) {
        expect(slot.w).toBe(CARD_W);
        expect(slot.x).toBeGreaterThanOrEqual(hand.x + HAND_PAD);
        expect(slot.x + slot.w).toBeLessThanOrEqual(hand.x + hand.w - HAND_PAD);
      }
    }
  });

  it('returns nothing for an empty hand', () => {
    expect(handSlots(0, hand)).toEqual([]);
  });
});

describe('topCardAt', () => {
  it('picks the card drawn on top where two overlap', () => {
    const slots = handSlots(10, combatRegions().hand);
    const second = slots[1];
    if (!second) throw new Error('slot missing');
    expect(contains(second, second.x + 1, second.y + 1)).toBe(true);
    expect(topCardAt(slots, second.x + 1, second.y + 1)).toBe(1);
    expect(topCardAt(slots, 0, 0)).toBe(-1);
  });
});

describe('the selected card', () => {
  const squeezed = handSlots(10, combatRegions().hand);

  it('is drawn last, so it floats over the cards beside it', () => {
    expect(drawOrder(5, 1)).toEqual([0, 2, 3, 4, 1]);
    expect(drawOrder(5)).toEqual([0, 1, 2, 3, 4]);
    expect(drawOrder(5, 9)).toEqual([0, 1, 2, 3, 4]);
  });

  it('takes the click on its whole face when the hand is squeezed', () => {
    const second = squeezed[1];
    const third = squeezed[2];
    if (!second || !third) throw new Error('The hand has too few slots');
    expect(third.x).toBeLessThan(second.x + second.w);
    const x = second.x + second.w - 2;
    expect(topCardAt(squeezed, x, second.y + 4)).not.toBe(1);
    expect(topCardAt(squeezed, x, second.y + 4, 1)).toBe(1);
  });

  it('leaves the part of a card it does not cover to that card', () => {
    const last = squeezed[9];
    if (!last) throw new Error('The hand has too few slots');
    expect(topCardAt(squeezed, last.x + last.w - 2, last.y + 4, 1)).toBe(9);
  });
});
