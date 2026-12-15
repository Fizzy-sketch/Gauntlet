// The deck of the run, opened from the world map: every card small, and the card under the pointer or the focus described on the left (DESIGN.md, D-80). Owner: Cameron (lead).
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import { type Card, isStatus } from '../combat';
import type { Announcer } from './announcer';
import { clipTo, dimRect, drawFocusRing, fillRect } from './components';
import { drawFightCard, rarityOf } from './fight-card';
import { F } from './fight-theme';
import type { KeyState } from './key-button';
import { contains, FIGHT_CARD, type Rect, STATUS_SCALE } from './layout';
import { drawPopoutFrame, POPOUT_EDGE, POPOUT_HEAD, popoutClose } from './popout';
import type { PointerInput } from './shell';
import { GRID_H, GRID_W } from './viewport';

export interface DeckViewOptions {
  readonly announcer: Announcer;
  readonly deck: readonly Card[];
  readonly onClose: () => void;
}

export interface DeckView {
  draw(ctx: CanvasRenderingContext2D, timeMs: number): void;
  pointer(input: PointerInput): void;
  key(key: string): boolean;
  scroll(delta: number): boolean;
}

const MINI = { w: FIGHT_CARD.w * STATUS_SCALE, h: FIGHT_CARD.h * STATUS_SCALE };
const GAP = 4;
const STEP = { x: MINI.w + GAP, y: MINI.h + GAP };
const COLUMNS = 7;
const ROWS = 5;
const PAD = 10;
const PANE_W = 188;
const BAR_W = 4;
const SCRIM = 0.6;
const TEXT_LINE = 9;
const TEXT_LINES = 8;
const POP_W = PAD + PANE_W + 2 * PAD + COLUMNS * STEP.x + BAR_W + PAD;
const POP_H = POPOUT_HEAD + PAD + ROWS * STEP.y + PAD;
const POP: Rect = { x: Math.round((GRID_W - POP_W) / 2), y: Math.round((GRID_H - POP_H) / 2), w: POP_W, h: POP_H };
const PANE: Rect = {
  x: POP.x + PAD,
  y: POP.y + POPOUT_HEAD + PAD - 2,
  w: PANE_W,
  h: POP.h - POPOUT_HEAD - 2 * PAD + 2,
};
const GRID: Rect = {
  x: PANE.x + PANE.w + 2 * PAD - 2,
  y: POP.y + POPOUT_HEAD + PAD - 2,
  w: COLUMNS * STEP.x,
  h: ROWS * STEP.y,
};

export function createDeckView(options: DeckViewOptions): DeckView {
  const deck = [...options.deck].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const lastRow = Math.max(0, Math.ceil(deck.length / COLUMNS) - ROWS);
  let picked = 0;
  let top = 0;
  let mouse = { x: -1, y: -1 };
  let closing = false;

  function cell(index: number): Rect {
    return {
      x: GRID.x + 2 + (index % COLUMNS) * STEP.x,
      y: GRID.y + 2 + (Math.floor(index / COLUMNS) - top) * STEP.y,
      ...MINI,
    };
  }

  function cardAt(x: number, y: number): number {
    if (!contains(GRID, x, y)) return -1;
    return deck.findIndex((_, index) => contains(cell(index), x, y));
  }

  function pick(index: number, spoken: boolean): void {
    picked = Math.max(0, Math.min(deck.length - 1, index));
    const row = Math.floor(picked / COLUMNS);
    top = Math.max(row - ROWS + 1, Math.min(top, row));
    const card = deck[picked];
    if (card && spoken) options.announcer.say(`${card.name}. Costs ${card.cost} Bandwidth. ${card.ability.text}`);
  }

  function closeState(): KeyState {
    if (closing) return 'pressed';
    return contains(popoutClose(POP), mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  function drawPane(ctx: CanvasRenderingContext2D, card: Card, timeMs: number): void {
    const rarity = rarityOf(card);
    fillRect(ctx, PANE, F.raised);
    fillRect(ctx, { ...PANE, h: POPOUT_EDGE }, rarity.color);
    const x = PANE.x + 8;
    const state = { cost: card.cost, affordable: true, matchup: null, timeMs, status: isStatus(card) };
    drawFightCard(ctx, card, PANE.x + Math.round((PANE.w - FIGHT_CARD.w) / 2), PANE.y + 8, state);
    let y = PANE.y + 8 + FIGHT_CARD.h + 8;
    pixelText(ctx, card.name, x, y, F.strong);
    y += 11;
    pixelText(ctx, rarity.name, x, y, rarity.light);
    pixelText(ctx, card.family, x + pixelWidth(rarity.name) + 6, y, F.muted);
    y += 14;
    pixelText(ctx, card.ability.name, x, y, F.accent);
    y += 10;
    for (const line of wrap(card.ability.text, PANE.w - 16).slice(0, TEXT_LINES)) {
      pixelText(ctx, line, x, y, F.text);
      y += TEXT_LINE;
    }
  }

  options.announcer.say(`Your deck: ${deck.length} cards.`);

  return {
    draw(ctx, timeMs) {
      dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
      drawPopoutFrame(ctx, POP, `DECK  ${deck.length}`, 'card', closeState());
      clipTo(ctx, GRID, () => {
        deck.forEach((card, index) => {
          const at = cell(index);
          if (at.y + at.h <= GRID.y || at.y >= GRID.y + GRID.h) return;
          ctx.save();
          ctx.translate(at.x, at.y);
          ctx.scale(STATUS_SCALE, STATUS_SCALE);
          const state = { cost: card.cost, affordable: true, matchup: null, timeMs, status: isStatus(card) };
          drawFightCard(ctx, card, 0, 0, state);
          ctx.restore();
          if (index === picked) drawFocusRing(ctx, at);
        });
      });
      if (lastRow > 0) {
        const track = { x: GRID.x + GRID.w + 2, y: GRID.y, w: BAR_W, h: GRID.h };
        const h = Math.round((track.h * ROWS) / (ROWS + lastRow));
        fillRect(ctx, track, F.ink);
        fillRect(ctx, { ...track, y: track.y + Math.round(((track.h - h) * top) / lastRow), h }, F.line);
      }
      const card = deck[picked];
      if (card) drawPane(ctx, card, timeMs);
    },

    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        closing = false;
        return;
      }
      mouse = { x: input.x, y: input.y };
      const onClose = contains(popoutClose(POP), input.x, input.y) || !contains(POP, input.x, input.y);
      const over = cardAt(input.x, input.y);
      if (over >= 0 && over !== picked) pick(over, input.kind === 'down');
      if (input.kind === 'down') closing = onClose;
      if (input.kind === 'up') {
        const fired = closing && onClose;
        closing = false;
        if (fired) options.onClose();
      }
    },

    key(key) {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS }[key];
      if (key === 'Escape' || key.toLowerCase() === 'd') options.onClose();
      else if (by !== undefined) pick(picked + by, true);
      else return false;
      return true;
    },

    scroll(delta) {
      if (lastRow === 0) return false;
      top = Math.max(0, Math.min(lastRow, top + Math.sign(delta)));
      return true;
    },
  };
}
