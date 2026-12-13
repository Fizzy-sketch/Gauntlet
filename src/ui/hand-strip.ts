// The hand as a strip that scrolls sideways: cards never overlap, and a hand that is too wide is cut at the edges (DESIGN.md, D-43). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { contains, FIGHT_CARD, HAND_GAP, HAND_PAD, type Rect } from './layout';
import type { PointerInput } from './shell';

export interface HandView {
  readonly count: number;
  readonly hand: Rect;
}

export interface HandStrip {
  readonly dragging: boolean;
  slots(): readonly Rect[];
  more(): { readonly left: number; readonly right: number };
  cardAt(x: number, y: number): number;
  pointer(input: PointerInput): number | null;
  scrollBy(dp: number): boolean;
  reveal(index: number, center?: boolean): void;
}

const MARGIN = tokens.grid.margin;
const CARD_W = FIGHT_CARD.w;
const CARD_H = FIGHT_CARD.h;
const STEP = CARD_W + HAND_GAP;
const DRAG_SLOP = 4;

interface Press {
  readonly x: number;
  readonly scroll: number;
  readonly card: number;
  moved: boolean;
}

export function createHandStrip(view: () => HandView): HandStrip {
  let scroll = 0;
  let press: Press | null = null;

  const room = () => view().hand.w - 2 * HAND_PAD;
  const total = () => Math.max(0, view().count * STEP - HAND_GAP);
  const limit = () => Math.max(0, total() - room());
  const clamp = (value: number) => Math.max(0, Math.min(limit(), value));

  function slots(): readonly Rect[] {
    const { count, hand } = view();
    scroll = clamp(scroll);
    const spare = room() - total();
    const left = hand.x + HAND_PAD + (spare > 0 ? spare / 2 : -scroll);
    const top = hand.y + hand.h - MARGIN - CARD_H;
    return Array.from({ length: Math.max(0, count) }, (_, i) => ({
      x: Math.round(left + STEP * i),
      y: top,
      w: CARD_W,
      h: CARD_H,
    }));
  }

  function cardAt(x: number, y: number): number {
    if (!contains(view().hand, x, y)) return -1;
    return slots().findIndex((slot) => contains(slot, x, y));
  }

  return {
    get dragging() {
      return press?.moved ?? false;
    },
    slots,
    more() {
      const { hand } = view();
      const all = slots();
      return {
        left: all.filter((slot) => slot.x < hand.x).length,
        right: all.filter((slot) => slot.x + slot.w > hand.x + hand.w).length,
      };
    },
    cardAt,
    pointer(input) {
      if (input.kind === 'down') {
        const inHand = contains(view().hand, input.x, input.y);
        press = inHand ? { x: input.x, scroll, card: cardAt(input.x, input.y), moved: false } : null;
        return null;
      }
      if (input.kind === 'leave' || !press) {
        if (input.kind !== 'move') press = null;
        return null;
      }
      if (input.kind === 'move') {
        if (Math.abs(input.x - press.x) > DRAG_SLOP) press.moved = true;
        if (press.moved) scroll = clamp(press.scroll - (input.x - press.x));
        return null;
      }
      const done = press;
      press = null;
      return !done.moved && cardAt(input.x, input.y) === done.card ? done.card : null;
    },
    scrollBy(dp) {
      const before = scroll;
      scroll = clamp(scroll + dp);
      return scroll !== before;
    },
    reveal(index, center = false) {
      if (index < 0 || index >= view().count) return;
      const at = index * STEP;
      if (center) scroll = clamp(at - (room() - CARD_W) / 2);
      else scroll = clamp(Math.max(at + CARD_W - room(), Math.min(at, scroll)));
    },
  };
}
