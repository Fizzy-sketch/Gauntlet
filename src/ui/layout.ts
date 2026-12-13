// Regions of the landscape combat screen (DESIGN.md, D-13, D-29, D-31). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { GRID_H, GRID_W } from './viewport';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface CombatRegions {
  readonly rail: Rect;
  readonly enemies: Rect;
  readonly table: Rect;
  readonly hand: Rect;
}

export const RAIL_W = 72;
export const POPUP_W = 176;
// The fight shows a smaller card than the shop, so that seven fit the hand with no scrolling (DESIGN.md, D-43).
export const FIGHT_CARD = { w: 76, h: 96 } as const;
export const HAND_GAP = 4;
export const HAND_PAD = 6;

const MARGIN = tokens.grid.margin;
const POPUP_GAP = 7;
const HAND_H = FIGHT_CARD.h + tokens.card['select-lift'] + MARGIN;
const ENEMIES_H = 112;

export function combatRegions(): CombatRegions {
  const playW = GRID_W - RAIL_W;
  const handY = GRID_H - HAND_H;
  return {
    rail: { x: 0, y: 0, w: RAIL_W, h: GRID_H },
    enemies: { x: RAIL_W, y: 0, w: playW, h: ENEMIES_H },
    table: { x: RAIL_W, y: ENEMIES_H, w: playW, h: handY - ENEMIES_H },
    hand: { x: RAIL_W, y: handY, w: playW, h: HAND_H },
  };
}

export function popupRect(card: Rect, h: number): Rect {
  const left = Math.round(card.x + card.w / 2 - POPUP_W / 2);
  const x = Math.max(RAIL_W + MARGIN / 2, Math.min(GRID_W - MARGIN / 2 - POPUP_W, left));
  return { x, y: Math.max(MARGIN / 2, card.y - POPUP_GAP - h), w: POPUP_W, h };
}

export function handSlots(count: number, hand: Rect): readonly Rect[] {
  if (count <= 0) return [];
  const room = hand.w - 2 * HAND_PAD;
  const spread = FIGHT_CARD.w + HAND_GAP;
  const step = count === 1 ? 0 : Math.min(spread, (room - FIGHT_CARD.w) / (count - 1));
  const used = FIGHT_CARD.w + step * (count - 1);
  const left = hand.x + HAND_PAD + (room - used) / 2;
  const top = hand.y + hand.h - MARGIN - FIGHT_CARD.h;
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round(left + step * i),
    y: top,
    w: FIGHT_CARD.w,
    h: FIGHT_CARD.h,
  }));
}

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function drawOrder(count: number, raised = -1): readonly number[] {
  const order = Array.from({ length: Math.max(0, count) }, (_, i) => i);
  if (raised < 0 || raised >= count) return order;
  return [...order.filter((i) => i !== raised), raised];
}

export function topCardAt(slots: readonly Rect[], x: number, y: number, raised = -1): number {
  const order = drawOrder(slots.length, raised);
  for (let at = order.length - 1; at >= 0; at -= 1) {
    const i = order[at] ?? -1;
    const slot = slots[i];
    if (slot && contains(slot, x, y)) return i;
  }
  return -1;
}
