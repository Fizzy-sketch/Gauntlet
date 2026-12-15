// The HUD of the world map: a top bar with the level, the Cookies, the deck key and the menu key, and under the map the selected battle above a track of pips, and the Enter key (DESIGN.md, D-80). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { drawText as pixelText } from '../cards/pixel-font';
import { drawFocusRing, fillRect } from './components';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE } from './icons';
import { drawTextKey, type KeyState } from './key-button';
import { contains, type Rect } from './layout';
import type { StopKeyKind, StopState } from './map-kit';
import { drawMenuIcon } from './popout';
import type { PointerInput } from './shell';
import { drawText, lineHeight } from './text';
import { GRID_H, GRID_W } from './viewport';

export interface MapPip {
  readonly kind: StopKeyKind | 'boss';
  readonly state: StopState;
  // The field of the level (tokens.json, colors.field). A pip of a won fight has this color.
  readonly field: string;
  // The first fight of a level: a wider gap is before it.
  readonly first: boolean;
}

export interface MapHudView {
  readonly level: string;
  readonly title: string;
  readonly pips: readonly MapPip[];
  readonly selected: number;
  readonly enter: string;
  readonly focused: boolean;
}

export interface MapHudOptions {
  readonly cookies: () => number;
  readonly deckSize: () => number;
  readonly onDeck: () => void;
  readonly onMenu: () => void;
  readonly onEnter: () => void;
}

export interface MapHud {
  draw(ctx: CanvasRenderingContext2D, view: MapHudView): void;
  // True when the pointer is on a key of the HUD, so the map under it does not take the press.
  pointer(input: PointerInput): boolean;
}

type KeyId = 'deck' | 'menu' | 'enter';

const FIELDS: Record<string, string | undefined> = tokens.colors.field;
const EDGE = 2;
const MARGIN = 8;
const BAR_H = 20;
const KEY_H = 24;
const ENTER_W = 152;
const PIP = 8;
const BOSS_PIP = 10;
const PIP_GAP = 2;
const GROUP_GAP = 8;
const BODY = lineHeight('body');
const COUNT_STEPS = 8;

// The picture of the map is free between the two bands.
export const MAP_HUD = { top: BAR_H + EDGE, bottom: 312 } as const;

const BELT: Rect = { x: 0, y: MAP_HUD.bottom, w: GRID_W, h: GRID_H - MAP_HUD.bottom };
const MENU: Rect = { x: GRID_W - 4 - 24, y: 1, w: 24, h: BAR_H - 4 };
const DECK: Rect = { x: MENU.x - 4 - 44, y: 1, w: 44, h: BAR_H - 4 };
const COOKIES: Rect = { x: DECK.x - 4 - 60, y: 1, w: 60, h: BAR_H - 4 };
const ENTER: Rect = {
  x: GRID_W - MARGIN - ENTER_W,
  y: BELT.y + Math.round((BELT.h - KEY_H - EDGE) / 2),
  w: ENTER_W,
  h: KEY_H,
};
const PLATE: Rect = { x: MARGIN, y: BELT.y + 8, w: ENTER.x - 2 * MARGIN, h: 32 };
// A key in the bar is 16 dp tall. Its touch target is the whole height of the bar.
const HIT: Readonly<Record<KeyId, Rect>> = {
  deck: { ...DECK, y: 0, h: MAP_HUD.top },
  menu: { ...MENU, y: 0, h: MAP_HUD.top },
  enter: ENTER,
};

export function createMapHud(options: MapHudOptions): MapHud {
  let mouse = { x: -1, y: -1 };
  let pressed: KeyId | null = null;
  let shown: number | null = null;

  function over(x: number, y: number): KeyId | null {
    return (Object.keys(HIT) as KeyId[]).find((id) => contains(HIT[id], x, y)) ?? null;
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

  function drawCookies(ctx: CanvasRenderingContext2D): void {
    const have = options.cookies();
    shown ??= have;
    const moving = shown !== have;
    if (moving) shown += Math.sign(have - shown) * Math.ceil(Math.abs(have - shown) / COUNT_STEPS);
    const color = moving ? F.cookies.light : F.cookies.base;
    fillRect(ctx, COOKIES, F.ink);
    drawIcon(ctx, 'cookie', COOKIES.x + 4, COOKIES.y + Math.round((COOKIES.h - ICON_SIZE) / 2), F.cookies.base);
    pixelText(ctx, `${shown}`, COOKIES.x + 4 + ICON_SIZE + 4, COOKIES.y + Math.round((COOKIES.h - 7) / 2), color);
  }

  function drawPips(ctx: CanvasRenderingContext2D, view: MapHudView, left: number, top: number): void {
    let x = left;
    view.pips.forEach((pip, index) => {
      if (index > 0) x += pip.first ? GROUP_GAP : PIP_GAP;
      const size = pip.kind === 'battle' ? PIP : BOSS_PIP;
      const box = { x, y: top + BOSS_PIP - size, w: size, h: size };
      const inner = { x: box.x + 1, y: box.y + 1, w: size - 2, h: size - 2 };
      fillRect(ctx, box, pip.state === 'current' ? F.cookies.light : (FIELDS[`${pip.field}-light`] ?? F.line));
      if (pip.state === 'locked') fillRect(ctx, inner, F.ink);
      if (pip.state === 'current') fillRect(ctx, inner, F.cookies.base);
      if (index === view.selected) fillRect(ctx, { x, y: top + BOSS_PIP + 2, w: size, h: 2 }, F.strong);
      x += size;
    });
  }

  return {
    draw(ctx, view) {
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: BAR_H }, F.surface);
      fillRect(ctx, { x: 0, y: BAR_H - EDGE, w: GRID_W, h: EDGE }, F.frame.edge);
      fillRect(ctx, { x: 0, y: BAR_H, w: GRID_W, h: EDGE }, F.ink);
      drawText(ctx, view.level, MARGIN, 2, 'body', F.text);
      drawCookies(ctx);
      const deck = drawBarKey(ctx, DECK, 'deck');
      drawIcon(ctx, 'card', deck.x + 5, deck.y + 2, F.strong);
      pixelText(ctx, `${options.deckSize()}`, deck.x + 5 + ICON_SIZE + 4, deck.y + 5, F.strong);
      drawMenuIcon(ctx, drawBarKey(ctx, MENU, 'menu'));

      fillRect(ctx, BELT, F.surface);
      fillRect(ctx, { ...BELT, h: 1 }, F.ink);
      fillRect(ctx, { ...BELT, y: BELT.y + 1, h: EDGE }, F.frame.edge);
      fillRect(ctx, PLATE, F.ink);
      drawText(ctx, view.title, PLATE.x + MARGIN, PLATE.y + 2, 'body', F.strong);
      drawPips(ctx, view, PLATE.x + MARGIN, PLATE.y + 2 + BODY + 1);
      drawTextKey(ctx, ENTER, view.enter, stateOf('enter'));
      if (view.focused) drawFocusRing(ctx, ENTER);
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
        if (fired === 'deck') options.onDeck();
        if (fired === 'menu') options.onMenu();
        if (fired === 'enter') options.onEnter();
      }
      return at !== null || pressed !== null;
    },
  };
}
