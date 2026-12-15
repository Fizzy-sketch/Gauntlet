// Regions of the landscape combat screen (DESIGN.md, D-13, D-29, D-31, D-66). Owner: Cameron (lead).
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
  readonly side: Rect;
}

export interface StageLanes {
  readonly panel: Rect;
  readonly status: Rect;
  readonly attacks: Rect;
}

export const RAIL_W = 72;
export const POPUP_W = 176;
// The fight shows a smaller card than the shop, so that a full hand of five fits beside the toasts with no scrolling (DESIGN.md, D-43).
export const FIGHT_CARD = { w: 76, h: 96 } as const;
export const HAND_GAP = 4;
export const HAND_PAD = 6;

const MARGIN = tokens.grid.margin;
const POPUP_GAP = 7;
export const HAND_FOOT = 4;
const HAND_H = FIGHT_CARD.h + tokens.card['select-lift'] + HAND_FOOT;
// The slot of an enemy is the room above the stage. A smaller picture is in the middle of it. The top leaves room for the shadow of the picture.
export const ENEMY_SLOT = tokens.sprite.boss;
// A picture can be taller than the slot, up to the size of a mini boss. It starts at the top of the slot, and its foot is under the stage (DESIGN.md, D-74).
export const ENEMY_LARGEST = 192;
const ENEMY_TOP = 5;
// The plate with the name, shield and health of the enemy, with its frame: in the top left corner of the play area, so that the enemy has the height of the area (DESIGN.md, D-72).
const PLATE = { w: 132, h: 29 } as const;
const ENEMIES_H = 135;
// The stage ends 9 dp above the hand, inside the room that a selected card lifts into.
const STAGE_H = FIGHT_CARD.h + 12;
// The column right of the hand: the toasts and the terminal button.
const SIDE_W = 160;
const LANE_INSET = 3;
const LANE_GAP = 8;
const STATUS_LANE_W = 128;
const STATUS_COLUMNS = 3;
const STATUS_STEP = { x: 42, y: 52 };
const ATTACK_STEP = FIGHT_CARD.w + 3;
export const STATUS_SCALE = 0.5;

export function combatRegions(): CombatRegions {
  const playW = GRID_W - RAIL_W;
  const handY = GRID_H - HAND_H;
  return {
    rail: { x: 0, y: 0, w: RAIL_W, h: GRID_H },
    enemies: { x: RAIL_W, y: 0, w: playW, h: ENEMIES_H },
    table: { x: RAIL_W, y: ENEMIES_H, w: playW, h: handY - ENEMIES_H },
    hand: { x: RAIL_W, y: handY, w: playW - SIDE_W, h: HAND_H },
    side: { x: GRID_W - SIDE_W, y: handY, w: SIDE_W, h: HAND_H },
  };
}

// Where an enemy picture of this size is: in the middle of its slot, or from the top of the slot when it is taller.
export function enemySpot(enemies: Rect, size: number): Rect {
  const x = Math.round(enemies.x + enemies.w / 2 - size / 2);
  return { x, y: enemies.y + ENEMY_TOP + Math.max(0, Math.round((ENEMY_SLOT - size) / 2)), w: size, h: size };
}

export function enemyPlate(enemies: Rect): Rect {
  return { x: enemies.x + MARGIN, y: enemies.y + ENEMY_TOP, ...PLATE };
}

// The stage fills the table: a narrow lane for status cards and a wide lane for the attack cards that wait.
export function stageLanes(table: Rect): StageLanes {
  const panel = { x: table.x + MARGIN, y: table.y + MARGIN, w: table.w - 2 * MARGIN, h: STAGE_H };
  const lane = { y: panel.y + LANE_INSET, h: panel.h - 2 * LANE_INSET };
  const status = { ...lane, x: panel.x + LANE_INSET + 1, w: STATUS_LANE_W };
  const left = status.x + status.w + LANE_GAP;
  return { panel, status, attacks: { ...lane, x: left, w: panel.x + panel.w - LANE_INSET - 1 - left } };
}

export function statusSlot(lane: Rect, index: number): Rect {
  const w = FIGHT_CARD.w * STATUS_SCALE;
  const h = FIGHT_CARD.h * STATUS_SCALE;
  const column = index % STATUS_COLUMNS;
  const row = Math.floor(index / STATUS_COLUMNS);
  return { x: lane.x + 4 + column * STATUS_STEP.x, y: lane.y + 2 + row * STATUS_STEP.y, w, h };
}

export function attackSlot(lane: Rect, index: number): Rect {
  const top = lane.y + Math.round((lane.h - FIGHT_CARD.h) / 2);
  return { x: lane.x + 6 + index * ATTACK_STEP, y: top, w: FIGHT_CARD.w, h: FIGHT_CARD.h };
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
  const top = hand.y + hand.h - HAND_FOOT - FIGHT_CARD.h;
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
