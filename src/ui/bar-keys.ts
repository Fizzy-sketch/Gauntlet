// The keys of the player in a top bar: the deck and the menu, as two flat keys, and the place of the Cookies well left of them (DESIGN.md, D-80). The world map and the shop have the same bar. Owner: Cameron (lead).
import { drawFocusRing, fillRect } from './components';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE } from './icons';
import type { KeyState } from './key-button';
import { contains, type Rect } from './layout';
import { drawMenuIcon } from './popout';
import type { PointerInput } from './shell';
import { drawText } from './text';
import { GRID_W } from './viewport';

export interface BarKeysOptions {
  readonly onDeck: () => void;
  readonly onMenu: () => void;
  // With this the bar has a Feedback key left of the Cookies. The map has it, the shop does not.
  readonly onFeedback?: () => void;
}

export type BarKeyId = 'feedback' | 'deck' | 'menu';

export interface BarKeys {
  draw(ctx: CanvasRenderingContext2D, focused?: BarKeyId | null): void;
  // True when the pointer is on a key, so what is under the bar does not take the press.
  pointer(input: PointerInput): boolean;
}

type KeyId = BarKeyId;

export const BAR_H = 20;
const EDGE = 2;
const MENU: Rect = { x: GRID_W - 4 - 24, y: 1, w: 24, h: BAR_H - 4 };
const DECK: Rect = { x: MENU.x - 4 - MENU.w, y: 1, w: MENU.w, h: BAR_H - 4 };
export const BAR_WELL: Rect = { x: DECK.x - 4 - 60, y: 1, w: 60, h: BAR_H - 4 };
const FEEDBACK: Rect = { x: BAR_WELL.x - 8 - 70, y: 1, w: 70, h: BAR_H - 4 };
const RECT: Readonly<Record<KeyId, Rect>> = { feedback: FEEDBACK, deck: DECK, menu: MENU };
// A key in the bar is 16 dp tall. Its touch target is the whole height of the bar.
const HIT: Readonly<Record<KeyId, Rect>> = {
  feedback: { ...FEEDBACK, y: 0, h: BAR_H + EDGE },
  deck: { ...DECK, y: 0, h: BAR_H + EDGE },
  menu: { ...MENU, y: 0, h: BAR_H + EDGE },
};

export function createBarKeys(options: BarKeysOptions): BarKeys {
  let mouse = { x: -1, y: -1 };
  let pressed: KeyId | null = null;

  function over(x: number, y: number): KeyId | null {
    const id = (Object.keys(HIT) as KeyId[]).find((key) => contains(HIT[key], x, y)) ?? null;
    return id === 'feedback' && !options.onFeedback ? null : id;
  }

  function stateOf(id: KeyId): KeyState {
    if (pressed === id) return 'pressed';
    return contains(HIT[id], mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  // A key that is as flat as the bar: the colors of a raised key, a thin bevel and no lip.
  function drawBarKey(ctx: CanvasRenderingContext2D, r: Rect, id: KeyId): Rect {
    const state = stateOf(id);
    const lit = state !== 'idle';
    const down = state === 'pressed' ? 1 : 0;
    fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, F.ink);
    fillRect(ctx, r, lit ? F.key.hoverFill : F.key.fill);
    fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: 1 }, down ? F.key.edge : lit ? F.key.hoverLit : F.key.lit);
    fillRect(ctx, { x: r.x, y: r.y + r.h - 1, w: r.w, h: 1 }, lit ? F.key.hoverEdge : F.key.edge);
    return { ...r, y: r.y + down };
  }

  return {
    draw(ctx, focused = null) {
      if (options.onFeedback) {
        const face = drawBarKey(ctx, FEEDBACK, 'feedback');
        drawText(ctx, 'FEEDBACK', face.x + face.w / 2, face.y + 1, 'body', F.key.text, 'center');
      }
      const deck = drawBarKey(ctx, DECK, 'deck');
      drawIcon(ctx, 'card', deck.x + Math.round((deck.w - ICON_SIZE) / 2), deck.y + 2, F.strong);
      drawMenuIcon(ctx, drawBarKey(ctx, MENU, 'menu'));
      if (focused) drawFocusRing(ctx, RECT[focused]);
    },

    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        pressed = null;
        return false;
      }
      mouse = { x: input.x, y: input.y };
      const at = over(input.x, input.y);
      if (input.kind === 'down') pressed = at;
      if (input.kind === 'up') {
        const fired = pressed !== null && pressed === at ? pressed : null;
        pressed = null;
        if (fired === 'feedback') options.onFeedback?.();
        if (fired === 'deck') options.onDeck();
        if (fired === 'menu') options.onMenu();
      }
      return at !== null || pressed !== null;
    },
  };
}
