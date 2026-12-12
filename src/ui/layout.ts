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
  readonly details: Rect | null;
}

export const RAIL_W = 144;
export const DETAILS_W = tokens.components.tooltip.width;

const MARGIN = tokens.grid.margin;
const CARD_W = tokens.card.width;
const CARD_H = tokens.card.height;
const HAND_H = CARD_H + tokens.card['select-lift'] + MARGIN;
const ENEMIES_H = 112;

export function combatRegions(detailsOpen: boolean): CombatRegions {
  const playW = GRID_W - RAIL_W - (detailsOpen ? DETAILS_W : 0);
  const handY = GRID_H - HAND_H;
  return {
    rail: { x: 0, y: 0, w: RAIL_W, h: GRID_H },
    enemies: { x: RAIL_W, y: 0, w: playW, h: ENEMIES_H },
    table: { x: RAIL_W, y: ENEMIES_H, w: playW, h: handY - ENEMIES_H },
    hand: { x: RAIL_W, y: handY, w: playW, h: HAND_H },
    details: detailsOpen ? { x: GRID_W - DETAILS_W, y: 0, w: DETAILS_W, h: GRID_H } : null,
  };
}

export function handSlots(count: number, hand: Rect): readonly Rect[] {
  if (count <= 0) return [];
  const room = hand.w - 2 * MARGIN;
  const spread = CARD_W + MARGIN;
  const step = count === 1 ? 0 : Math.min(spread, (room - CARD_W) / (count - 1));
  const used = CARD_W + step * (count - 1);
  const left = hand.x + MARGIN + (room - used) / 2;
  const top = hand.y + hand.h - MARGIN - CARD_H;
  return Array.from({ length: count }, (_, i) => ({ x: Math.round(left + step * i), y: top, w: CARD_W, h: CARD_H }));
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
