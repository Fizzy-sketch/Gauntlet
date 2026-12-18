// The deck of the run, opened from the world map: the cards of the deck above the cards of the inventory, every card small, and the card under the pointer or the focus described on the left. A press on a card of one group and then on a card of the other swaps them (DESIGN.md, D-80, D-85). Owner: Cameron (lead).
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import { type Card, DECK_SIZE, isStatus } from '../combat';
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
  // The cards the player owns that are not in the deck.
  readonly inventory?: readonly Card[];
  // Called with the new deck after each swap.
  readonly onChange?: (deck: readonly Card[]) => void;
  readonly onClose: () => void;
  // Every card the player owns fights, as on easy and medium (D-104): one grid of all the cards, read but not swapped.
  readonly collection?: boolean;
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
const DECK_ROWS = Math.ceil(DECK_SIZE / COLUMNS);
const ROWS = 2;
const LABEL_H = 14;
const PAD = 10;
const PANE_W = 188;
const BAR_W = 4;
const SCRIM = 0.6;
const TEXT_LINE = 9;
const TEXT_LINES = 8;
const LIFT = 3;
const BLINK_MS = 450;
const DRAG_SLOP = 4;
const POP_W = PAD + PANE_W + 2 * PAD + COLUMNS * STEP.x + BAR_W + PAD;
const POP_H = POPOUT_HEAD + PAD + (DECK_ROWS + ROWS) * STEP.y + LABEL_H + PAD;
const POP: Rect = { x: Math.round((GRID_W - POP_W) / 2), y: Math.round((GRID_H - POP_H) / 2), w: POP_W, h: POP_H };
const PANE: Rect = {
  x: POP.x + PAD,
  y: POP.y + POPOUT_HEAD + PAD - 2,
  w: PANE_W,
  h: POP.h - POPOUT_HEAD - 2 * PAD + 2,
};
const DECK: Rect = {
  x: PANE.x + PANE.w + 2 * PAD - 2,
  y: POP.y + POPOUT_HEAD + PAD - 2,
  w: COLUMNS * STEP.x,
  h: DECK_ROWS * STEP.y,
};
const GRID: Rect = { ...DECK, y: DECK.y + DECK.h + LABEL_H, h: ROWS * STEP.y };

const byCost = (a: Card, b: Card) => a.cost - b.cost || a.name.localeCompare(b.name);

function ring(ctx: CanvasRenderingContext2D, r: Rect, color: string): void {
  fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: 1 }, color);
  fillRect(ctx, { x: r.x - 1, y: r.y + r.h, w: r.w + 2, h: 1 }, color);
  fillRect(ctx, { x: r.x - 1, y: r.y, w: 1, h: r.h }, color);
  fillRect(ctx, { x: r.x + r.w, y: r.y, w: 1, h: r.h }, color);
}

// A card has one number: the cards of the deck come first, then the cards of the inventory.
export function createDeckView(options: DeckViewOptions): DeckView {
  const all = options.collection === true;
  const owned = [...options.deck, ...(options.inventory ?? [])].sort(byCost);
  const deck = all ? [] : [...options.deck].sort(byCost);
  const spare = all ? owned : [...(options.inventory ?? [])].sort(byCost);
  const rows = all ? DECK_ROWS + ROWS : ROWS;
  const grid: Rect = all ? { ...DECK, h: rows * STEP.y } : GRID;
  const count = () => deck.length + spare.length;
  const lastRow = () => Math.max(0, Math.ceil(spare.length / COLUMNS) - rows);
  const cardOf = (index: number) => (index < deck.length ? deck[index] : spare[index - deck.length]);
  const inDeck = (index: number) => index < deck.length;
  let picked = 0;
  let held: number | null = null;
  let top = 0;
  let mouse = { x: -1, y: -1 };
  let closing = false;
  // A press that began on a card or in the inventory. A drag up or down from the inventory scrolls it, so the card acts at the release.
  let touch: { card: number; y: number; top: number; pans: boolean; moved: boolean } | null = null;

  function cell(index: number): Rect {
    const at = inDeck(index) ? index : index - deck.length;
    const area = inDeck(index) ? DECK : grid;
    const row = Math.floor(at / COLUMNS) - (inDeck(index) ? 0 : top);
    return { x: area.x + 2 + (at % COLUMNS) * STEP.x, y: area.y + 2 + row * STEP.y, ...MINI };
  }

  function cardAt(x: number, y: number): number {
    for (let index = 0; index < count(); index += 1) {
      if (contains(inDeck(index) ? DECK : grid, x, y) && contains(cell(index), x, y)) return index;
    }
    return -1;
  }

  function pick(index: number, spoken: boolean): void {
    picked = Math.max(0, Math.min(count() - 1, index));
    if (!inDeck(picked)) {
      const row = Math.floor((picked - deck.length) / COLUMNS);
      top = Math.max(row - rows + 1, Math.min(top, row));
    }
    const card = cardOf(picked);
    const place = all ? 'It fights' : inDeck(picked) ? 'In the deck' : 'In the inventory';
    if (card && spoken)
      options.announcer.say(`${card.name}. ${place}. Costs ${card.cost} Bandwidth. ${card.ability.text}`);
  }

  // Up and down stay in a column, and cross between the deck and the inventory.
  function step(by: number): number {
    if (Math.abs(by) === 1) return picked + by;
    const column = (inDeck(picked) ? picked : picked - deck.length) % COLUMNS;
    const to = picked + by;
    if (inDeck(picked) && to >= deck.length) {
      return spare.length > 0 ? deck.length + Math.min(column, spare.length - 1) : deck.length - 1;
    }
    if (!inDeck(picked) && to < deck.length) {
      const rowStart = Math.floor((deck.length - 1) / COLUMNS) * COLUMNS;
      return Math.min(deck.length - 1, rowStart + column);
    }
    return to;
  }

  // The first press holds a card. A press on a card of the other group swaps the two.
  function press(index: number): void {
    const card = cardOf(index);
    if (!card || all) return;
    if (held === index) {
      held = null;
      options.announcer.say(`${card.name} put back.`);
      return;
    }
    const other = held === null ? undefined : cardOf(held);
    if (held === null || !other || inDeck(held) === inDeck(index)) {
      if (spare.length === 0) {
        options.announcer.say('The inventory is empty. Cards from the shop go there.');
        return;
      }
      held = index;
      const where = inDeck(index) ? 'the inventory' : 'the deck';
      options.announcer.say(`${card.name} held. Choose a card of ${where} to swap it with.`);
      return;
    }
    const [inside, outside] = inDeck(index) ? [index, held] : [held, index];
    const leaves = deck[inside];
    const joins = spare[outside - deck.length];
    held = null;
    if (!leaves || !joins) return;
    deck[inside] = joins;
    spare[outside - deck.length] = leaves;
    options.announcer.say(`${joins.name} is in the deck. ${leaves.name} is in the inventory.`);
    options.onChange?.([...deck]);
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

  options.announcer.say(
    all
      ? `Your cards: ${spare.length}. Every card you own fights.`
      : `Your deck: ${deck.length} cards. Inventory: ${spare.length} cards.`,
  );

  return {
    draw(ctx, timeMs) {
      dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
      drawPopoutFrame(
        ctx,
        POP,
        all ? `ALL CARDS FIGHT  ${spare.length}` : `DECK  ${deck.length}`,
        'card',
        closeState(),
      );
      const blink = Math.floor(timeMs / BLINK_MS) % 2 === 0;
      const drawCard = (index: number): void => {
        const card = cardOf(index);
        if (!card) return;
        const at = cell(index);
        const lifted = held === index ? { ...at, y: at.y - LIFT } : at;
        ctx.save();
        ctx.translate(lifted.x, lifted.y);
        ctx.scale(STATUS_SCALE, STATUS_SCALE);
        const state = { cost: card.cost, affordable: true, matchup: null, timeMs, status: isStatus(card) };
        drawFightCard(ctx, card, 0, 0, state);
        ctx.restore();
        if (held === index) ring(ctx, lifted, F.cookies.base);
        else if (held !== null && inDeck(held) !== inDeck(index)) ring(ctx, at, blink ? F.cookies.deep : F.line);
        if (index === picked) drawFocusRing(ctx, lifted);
      };
      for (let index = 0; index < deck.length; index += 1) drawCard(index);
      if (!all) {
        pixelText(ctx, `INVENTORY  ${spare.length}`, GRID.x + 2, GRID.y - LABEL_H + 5, F.muted);
        fillRect(ctx, { x: GRID.x + 2, y: GRID.y - 2, w: GRID.w - GAP, h: 1 }, F.line);
      }
      clipTo(ctx, grid, () => {
        for (let index = deck.length; index < count(); index += 1) {
          const at = cell(index);
          if (at.y + at.h > grid.y && at.y < grid.y + grid.h) drawCard(index);
        }
      });
      if (lastRow() > 0) {
        const track = { x: grid.x + grid.w + 2, y: grid.y, w: BAR_W, h: grid.h };
        const h = Math.round((track.h * rows) / (rows + lastRow()));
        fillRect(ctx, track, F.ink);
        fillRect(ctx, { ...track, y: track.y + Math.round(((track.h - h) * top) / lastRow()), h }, F.line);
      }
      const card = cardOf(picked);
      if (card) drawPane(ctx, card, timeMs);
    },

    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        closing = false;
        touch = null;
        return;
      }
      mouse = { x: input.x, y: input.y };
      const onClose = contains(popoutClose(POP), input.x, input.y) || !contains(POP, input.x, input.y);
      if (touch?.pans && input.kind === 'move') {
        const dy = input.y - touch.y;
        if (Math.abs(dy) > DRAG_SLOP) touch.moved = true;
        if (touch.moved) top = Math.max(0, Math.min(lastRow(), touch.top - Math.round(dy / STEP.y)));
      }
      const over = touch?.moved ? -1 : cardAt(input.x, input.y);
      if (over >= 0 && over !== picked) pick(over, input.kind === 'down');
      if (input.kind === 'down') {
        closing = onClose;
        const pans = lastRow() > 0 && contains(grid, input.x, input.y);
        touch = over >= 0 || pans ? { card: over, y: input.y, top, pans, moved: false } : null;
      }
      if (input.kind === 'up') {
        const fired = closing && onClose;
        const card = touch && !touch.moved && touch.card === over ? over : -1;
        closing = false;
        touch = null;
        if (card >= 0) press(card);
        if (fired) options.onClose();
      }
    },

    key(key) {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS }[key];
      if (key === 'Escape' || key.toLowerCase() === 'd') options.onClose();
      else if (key === 'Enter' || key === ' ') press(picked);
      else if (by !== undefined) pick(step(by), true);
      else return false;
      return true;
    },

    scroll(delta) {
      if (lastRow() === 0) return false;
      top = Math.max(0, Math.min(lastRow(), top + Math.sign(delta)));
      return true;
    },
  };
}
