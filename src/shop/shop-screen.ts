// The shop screen: Market, Crates and My Cards tabs, the detail pane and the crate reveal. Owner: Cameron (aqua).
// It is a Screen for the UI shell (docs/RUNNING.md): the shell gives it the frame context and the input.
// The tabs are drawn with the pieces of the fight and the map (DESIGN.md, D-94); the crate reveal keeps the double size of D-25.

import { type CrateReveal, duckMusic, playCrateReveal, playShopMusic, stopMusic } from '../audio';
import {
  ALL_CARDS,
  CARD_H,
  CARD_W,
  type Card,
  type CardLook,
  HOLO_STEP_MS,
  isStatusCard,
  MINI_H,
  MINI_W,
  rarityOf,
} from '../cards/card-art';
import { drawCardAt, drawMiniCardAt, drawSpriteAt } from '../cards/card-cache';
import rules from '../cards/card-rules.json';
import { HOLO, P, TYPE_COLORS } from '../cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../cards/pixel-font';
import type { Sprite } from '../cards/sprites';
import economy from '../economy/economy.json';
import type { Screen } from '../ui';
import { BAR_H, BAR_WELL, createBarKeys } from '../ui/bar-keys';
import { BUTTON_H, drawButton, drawFocusRing, washHeld } from '../ui/components';
import { F, FIGHT_BUTTONS } from '../ui/fight-theme';
import { drawIcon, ICON_SIZE, type IconName } from '../ui/icons';
import { drawKey, drawTextKey, type KeyState } from '../ui/key-button';
import { keyRepeats, watchKeyRepeat } from '../ui/keys';
import type { Rect } from '../ui/layout';
import { createPressLock } from '../ui/press-lock';
import { drawText as drawType, lineHeight, textWidth as typeWidth } from '../ui/text';
import { CABIN, type CabinRoom, cabinPose, drawCabin } from './cabin-art';
import { CRATE_SPRITES } from './crate-art';
import { MERCHANT_PORTRAIT } from './merchant-sprites';
import shop from './shop.json';
import {
  buyFromShelf,
  type CrateResult,
  isCrateOnly,
  isJackpot,
  jackpotOneIn,
  marketPrice,
  mulberry32,
  newState,
  openCrate,
  REEL_LAND_MS,
  REEL_WIN,
  reelEndsAt,
  reelTravel,
  reroll,
  restock,
  rollWaveDrop,
  type ShopState,
  sellCard,
  sellPrice,
  starsFor,
  winReward,
} from './shop-logic';

// DESIGN.md, Layout: the 640x360 design grid.
const W = 640;
const H = 360;
// The crate reveal is drawn at double size so it reads from across a room.
const BIG = 2;
const SHAKE_MS = 400;
const POP_MS = 200;
// DESIGN.md, Motion: a full-screen flash is at most 40% opacity for 120 ms.
const FLASH_MS = 120;
const FLASH_ALPHA = 0.4;
const JACKPOT_HOLD_MS = 700;
const BIG_SHAKE_MS = 400;
const REEL_STEP = (MINI_W + 4) * BIG;

// The top bar and the belt are those of the world map (D-80). The goods are between them, the pane is on the right.
// With no deck and menu keys in the bar, the well of the Cookies is at its right end.
const END_WELL: Rect = { ...BAR_WELL, x: W - 4 - BAR_WELL.w };
const BELT_Y = 312;
const TAB = { x: 8, y: 323, w: 108, h: 24, step: 112 } as const;
const LEAVE: Rect = { x: 480, y: 323, w: 152, h: 24 };
const AREA: Rect = { x: 8, y: 30, w: 428, h: 274 };
const PANE: Rect = { x: 444, y: 30, w: 188, h: 274 };
const PANE_PAD = 8;
const PANE_KEY: Rect = {
  x: PANE.x + PANE_PAD,
  y: PANE.y + PANE.h - 10 - BUTTON_H,
  w: PANE.w - 2 * PANE_PAD,
  h: BUTTON_H,
};
const WALL: Rect = { x: AREA.x + 2, y: AREA.y + 2, ...CABIN };
const COUNTER: Rect = { x: WALL.x, y: WALL.y + WALL.h, w: WALL.w, h: AREA.y + AREA.h - 2 - WALL.y - WALL.h };
const MERCHANT_X = AREA.x + 44;
const BUBBLE = { x: AREA.x + 84, y: 50, h: 22, pad: 8, tail: 5 } as const;
const BUBBLE_LAG = 1.2;
const REROLL: Rect = { x: AREA.x + AREA.w - 8 - 112, y: AREA.y + 10, w: 112, h: BUTTON_H };
const COUNT: Rect = { x: AREA.x + AREA.w - 96, y: AREA.y + 10, w: 86, h: 18 };
// A line of the merchant must end before the key or the well at the right of the cabin.
const SAY_MAX = REROLL.x - 6 - BUBBLE.x - 2 * BUBBLE.pad;
const FULL = { w: CARD_W, h: CARD_H } as const;
// A card of the market and its price are one tile, as a crate is. The card has room to rise in it when it is selected.
const STALL = { y: COUNTER.y + 6, w: FULL.w + 16, h: 174, step: FULL.w + 28, card: 18, price: 146 } as const;
const SELECT_LIFT = 12;
const HOVER_LIFT = 2;
const TILE = { y: COUNTER.y + 18, w: 96, h: 150, step: 101 } as const;
const HALF = { w: CARD_W / 2, h: CARD_H / 2 } as const;
const GRID = { x: AREA.x + 7, y: COUNTER.y + 13, columns: 8, rows: 2, stepX: 51, stepY: 76 } as const;
const TRACK: Rect = { x: AREA.x + AREA.w - 11, y: GRID.y, w: 4, h: (GRID.rows - 1) * GRID.stepY + HALF.h + 4 };
const PIXEL_LINE = 9;
const ACT_KEYS: ReadonlySet<string> = new Set(['Enter', ' ', 'Escape']);

type Tab = 'market' | 'crates' | 'cards';
type Crate = (typeof shop.crates)[number];
type Mood = 'greet' | 'good' | 'no';
// The rows of the keyboard focus, from the top. Up and Down go through them; Left and Right stay in one (D-99).
type Row = 'bar' | 'reroll' | 'items' | 'belt';

interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
  click?: () => void;
}

export interface ShopOptions {
  seed?: number;
  cookies?: number;
  // The run's own Cookies, cards, pity and shelf. Without it the shop keeps a state of its own.
  state?: ShopState;
  // No longer shown: the top bar says SHOP only (D-94).
  title?: string;
  // Called by the "BACK TO MAP" key. Without it the shop shows its dev key.
  onLeave?: () => void;
  // The deck key and the menu key of the map's top bar (D-80). The run opens the deck and the pause menu over the shop. Without both the bar has no keys.
  onDeck?: () => void;
  onMenu?: () => void;
  // Put new cards on the shelf when the shop opens. The run sets it after a battle is won (shop.json, market.restock).
  restock?: boolean;
  tab?: string;
  demo?: { open: string; at?: number; show?: string; foil?: boolean };
  // Selects this card on the shelf, or in My Cards when the player owns it.
  inspect?: string;
}

const ORDERED = [...rules.rarities].sort((a, b) => a.order - b.order);
const rankOf = new Map(ORDERED.map((r) => [r.id, r.order]));
const LINES = shop.merchant;
const TABS: readonly { id: Tab; label: string; icon: IconName }[] = [
  { id: 'market', label: 'MARKET', icon: 'cookie' },
  { id: 'crates', label: 'CRATES', icon: 'crate' },
  { id: 'cards', label: 'INVENTORY', icon: 'card' },
];

export function createShopScreen(options: ShopOptions = {}): Screen {
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) throw new Error('2D canvas unavailable');
  let ctx: CanvasRenderingContext2D = scratch;
  let scale = 1;

  const seed = options.seed ?? Date.now();
  const rng = mulberry32(seed);
  // The merchant picks his lines with a generator of his own, so a line never changes what a crate rolls.
  const chatter = mulberry32(seed + 1);
  const state = options.state ?? newState(rng);
  if (options.state && options.restock) restock(state, rng);
  if (options.cookies !== undefined) state.cookies = options.cookies;

  const { onDeck, onMenu } = options;
  const barKeys = onDeck && onMenu ? createBarKeys({ onDeck, onMenu }) : null;
  const WELL = barKeys ? BAR_WELL : END_WELL;

  let tab: Tab = TABS.find((t) => t.id === options.tab)?.id ?? 'market';
  let shown = state.cookies;
  let zones: Zone[] = [];
  let mouse = { x: -1, y: -1 };
  let mouseDown = false;
  const lock = createPressLock();
  let drawnLock = false;
  let slot = 0;
  let selectedCrate = shop.crates[0]?.id ?? '';
  // The card in the pane of My Cards: undefined until the tab is first drawn, null after its last copy is sold.
  let picked: string | null | undefined;
  let top = 0;
  let keyboard = false;
  let row: Row = 'items';
  let column = 0;
  let said: { text: string; mood: Mood; until: number } | null = null;
  let reveal: { result: CrateResult; start: number; skippedAt?: number } | null = null;
  let crateSound: CrateReveal | undefined;
  let stagedOnce = false;
  let now = 0;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  watchKeyRepeat();

  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const fill = (r: Rect, c: string) => rect(r.x, r.y, r.w, r.h, c);
  const panel = (x: number, y: number, w: number, h: number) => {
    rect(x - 1, y - 1, w + 2, h + 2, P.void);
    rect(x, y, w, h, P.deep);
    rect(x, y, w, 1, P.dusk);
  };
  const centered = (s: string, cx: number, y: number, c: string) => drawTextCentered(ctx, s, cx, y, c, BIG, P.void);
  const over = (r: Rect) => mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h;
  // What the last frame drew that moves by itself. `needsFrame` reads it to tell a still picture from a moving one (D-88).
  let moving = { foil: false, holo: false };
  let drawnPose = '';
  const note = (card: Card, look: CardLook) => {
    if (look.foil) moving.foil = true;
    if ('holo' in rarityOf(card)) moving.holo = true;
  };
  const bigCard = (card: Card, x: number, y: number, look: CardLook) => {
    note(card, look);
    drawCardAt(ctx, card, x, y, BIG, BIG * scale, look);
  };
  const bigMini = (card: Card, x: number, y: number, look: CardLook) => {
    note(card, look);
    drawMiniCardAt(ctx, card, x, y, BIG, BIG * scale, look);
  };
  const bigSprite = (sprite: Sprite, x: number, y: number) => drawSpriteAt(ctx, sprite, x, y, BIG, BIG * scale);
  const merchantBob = (t: number) => (calm ? 0 : Math.round(Math.sin(t / 500)));
  // The bubble hovers a little after the merchant.
  const bubbleBob = (t: number) => (calm ? 0 : Math.round(Math.sin(t / 500 - BUBBLE_LAG)));
  const room = (): CabinRoom => (tab === 'crates' ? 'hold' : 'store');
  const crateBob = (t: number, i: number) => (calm ? 0 : Math.sin(t / 400 + i));
  const speaking = (t: number) => said !== null && t < said.until;
  // The pose of all that moves by the clock alone. Two moments with the same pose give the same picture.
  // A crate moves by less than a screen pixel between most frames, so its bob counts in screen pixels.
  function poseAt(t: number): string {
    const crates = tab === 'crates' ? shop.crates.map((_, i) => Math.round(crateBob(t, i) * scale)).join() : '';
    const holo = moving.holo ? Math.floor(t / HOLO_STEP_MS) : 0;
    const cabin = cabinPose(t, room(), calm);
    return `${merchantBob(t)}|${bubbleBob(t)}|${cabin.lights}|${cabin.sea}|${holo}|${crates}|${speaking(t)}`;
  }

  // The full card, whole or at half size: the shop is where the rarity of a card counts most (D-96).
  // At half size the foil shine is left out, so a full grid stays a grid of bitmaps.
  function fullCard(card: Card, x: number, y: number, look: CardLook, half = false): void {
    const size = half ? 0.5 : 1;
    const shown = half ? { ...look, foil: false } : look;
    note(card, shown);
    drawCardAt(ctx, card, x, y, size, size * scale, shown);
  }
  // Stars and foil belong to a card the player owns. A card on the shelf has neither.
  const ownedLook = (card: Card): CardLook => {
    const have = state.owned[card.id];
    return { t: now, foil: have?.foil ?? false, stars: starsFor(have?.count ?? 1) };
  };

  // The merchant says a line about what the player did. It gives way to the greeting of the tab after a while.
  function say(pool: readonly string[], mood: Mood, words: { card?: string; n?: number } = {}): void {
    const fits = pool
      .map((line) =>
        line
          .replace('{card}', words.card ?? '')
          .replace('{n}', `${words.n ?? ''}`)
          .toUpperCase(),
      )
      .filter((line) => typeWidth(line, 'body') <= SAY_MAX);
    const line = fits[Math.floor(chatter() * fits.length)];
    if (line) said = { text: line, mood, until: now + LINES.seconds * 1000 };
  }
  const refuse = (short: number) => say(LINES.short, 'no', { n: short });

  const keyState = (r: Rect): KeyState => (over(r) ? (mouseDown ? 'pressed' : 'hover') : 'idle');
  // A key that buys or sells stays down and grey while its lock lasts.
  function actState(r: Rect, id: string, able: boolean): 'idle' | 'pressed' | 'held' | 'disabled' {
    if (!able) return 'disabled';
    if (lock.held(id)) return 'held';
    return mouseDown && over(r) ? 'pressed' : 'idle';
  }
  function drawActKey(r: Rect, id: string, able: boolean, kind: 'confirm' | 'neutral', word: string, amount: string) {
    const look = FIGHT_BUTTONS[kind];
    const keyLook = actState(r, id, able);
    const face = drawButton(ctx, r, '', kind, keyLook === 'held' ? 'pressed' : keyLook, look);
    amountOn(face, word, amount, able ? look.text : look.offText);
    if (keyLook === 'held') washHeld(ctx, face);
  }

  function amountOn(r: Rect, word: string, amount: string, ink: string): void {
    const wordW = word ? typeWidth(word, 'label') + 6 : 0;
    const left = Math.round(r.x + (r.w - wordW - ICON_SIZE - 3 - typeWidth(amount, 'label')) / 2);
    const y = r.y + Math.round((r.h - lineHeight('label')) / 2);
    if (word) drawType(ctx, word, left, y, 'label', ink);
    drawIcon(ctx, 'cookie', left + wordW, r.y + Math.round((r.h - ICON_SIZE) / 2), ink);
    drawType(ctx, amount, left + wordW + ICON_SIZE + 3, y, 'label', ink);
  }

  // A key that spends Cookies is the gold button of the fight. One the player cannot afford is off, and a press on it makes the merchant say how many Cookies are missing.
  function spend(r: Rect, id: string, price: number, click: () => void, word: string): void {
    drawActKey(r, id, state.cookies >= price, 'confirm', word, `${price}`);
    zones.push({ ...r, click: () => pay(price, click, id) });
  }

  // A price under a card or a crate on the counter. The key that buys it is in the pane.
  function priceTag(r: Rect, price: number): void {
    amountOn(r, '', `${price}`, state.cookies >= price ? F.cookies.base : F.offText);
  }

  function pay(price: number, act: () => void, id: string): void {
    if (!lock.press(id)) return;
    if (state.cookies >= price) act();
    else refuse(price - state.cookies);
  }

  function setTab(id: Tab): void {
    if (tab !== id) said = null;
    tab = id;
  }

  function leaveShop(): void {
    if (options.onLeave) {
      stopMusic();
      options.onLeave();
      return;
    }
    for (let wave = 0; wave < economy.run.wavesPerBattle; wave++) state.cookies += rollWaveDrop(1, rng);
    state.cookies += winReward('battle', 1, 7);
    restock(state, rng);
  }

  const ownedCards = (): Card[] =>
    ALL_CARDS.filter((c) => state.owned[c.id]).sort(
      (a, b) => (rankOf.get(b.rarity) ?? 0) - (rankOf.get(a.rarity) ?? 0),
    );
  const itemsRing = (): boolean => !keyboard || row === 'items';

  function rows(): Row[] {
    const items =
      tab === 'market'
        ? state.shelf.some(Boolean)
        : tab === 'crates'
          ? shop.crates.length > 0
          : ownedCards().length > 0;
    const list: Row[] = ['belt'];
    if (items) list.unshift('items');
    if (tab === 'market') list.unshift('reroll');
    if (barKeys) list.unshift('bar');
    return list;
  }

  function toRow(next: Row): void {
    row = next;
    column = next === 'belt' ? TABS.findIndex((t) => t.id === tab) : 0;
  }

  // Moves the picked card of My Cards and keeps it on the page. False when there is no card that way.
  function moveCard(by: number): boolean {
    const owned = ownedCards();
    const at = owned.findIndex((c) => c.id === picked);
    const lastLine = Math.floor((owned.length - 1) / GRID.columns);
    let to = at < 0 ? 0 : at + by;
    if (to >= owned.length && Math.floor(at / GRID.columns) < lastLine) to = owned.length - 1;
    const card = owned[to];
    if (!card) return false;
    picked = card.id;
    const line = Math.floor(to / GRID.columns);
    top = Math.max(line - GRID.rows + 1, Math.min(top, line));
    return true;
  }

  function moveRow(by: number): void {
    if (row === 'items' && tab === 'cards' && moveCard(by * GRID.columns)) return;
    const list = rows();
    const next = list[list.indexOf(row) + by];
    if (next) toRow(next);
  }

  function moveInRow(by: number): void {
    if (row === 'bar') column = by > 0 ? 1 : 0;
    else if (row === 'belt') column = Math.max(0, Math.min(TABS.length, column + by));
    else if (row !== 'items') return;
    else if (tab === 'cards') moveCard(by);
    else if (tab === 'crates') {
      const at = shop.crates.findIndex((c) => c.id === selectedCrate);
      selectedCrate = shop.crates[at + by]?.id ?? selectedCrate;
    } else {
      for (let at = slot + by; at >= 0 && at < state.shelf.length; at += by) {
        if (!state.shelf[at]) continue;
        slot = at;
        return;
      }
    }
  }

  function use(): void {
    if (row === 'bar') (column === 0 ? onDeck : onMenu)?.();
    else if (row === 'reroll') pay(shop.market.reroll.cost, () => reroll(state, rng), 'reroll');
    else if (row === 'belt') {
      const to = TABS[column];
      if (to) setTab(to.id);
      else leaveShop();
    } else if (tab === 'crates') {
      const price = shop.crates.find((c) => c.id === selectedCrate)?.price ?? 0;
      pay(price, () => open(selectedCrate), 'pane');
    } else if (tab === 'cards') {
      const card = ownedCards().find((c) => c.id === picked);
      if (card) sell(card);
    } else {
      const card = state.shelf[slot];
      if (card) pay(marketPrice(card, state.difficulty) ?? 0, () => buy(slot), 'pane');
    }
  }

  function focusKey(key: string): boolean {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[key];
    if (by === undefined && key !== 'Enter' && key !== ' ') return false;
    if (!rows().includes(row)) toRow('belt');
    if (by === undefined) use();
    else if (key === 'ArrowUp' || key === 'ArrowDown') moveRow(by);
    else moveInRow(by);
    keyboard = true;
    return true;
  }

  function open(crateId: string): void {
    const result = openCrate(state, crateId, rng);
    if (!result) {
      const price = shop.crates.find((c) => c.id === crateId)?.price ?? 0;
      refuse(Math.max(1, price - state.cookies));
      return;
    }
    const staged = stagedOnce ? undefined : ALL_CARDS.find((c) => c.id === options.demo?.show);
    stagedOnce = true;
    if (staged) {
      result.card = staged;
      result.reel[REEL_WIN] = staged;
      result.foil = options.demo?.foil ?? result.foil;
      result.jackpot = isJackpot(staged, result.foil);
      result.bonus = result.jackpot ? shop.unboxing.jackpot.bonusCookies : 0;
    }
    reveal = { result, start: now };
    said = null;
    crateSound?.stop();
    crateSound = playCrateReveal(
      {
        shakeMs: SHAKE_MS,
        landMs: REEL_LAND_MS,
        jackpotHoldMs: JACKPOT_HOLD_MS,
        cards: REEL_WIN + result.offset,
        travel: reelTravel,
        endsAt: reelEndsAt,
      },
      { tier: rankOf.get(result.card.rarity) ?? 1, foil: result.foil, jackpot: result.jackpot },
    );
    duckMusic(true);
  }

  function buy(at: number): void {
    const gain = buyFromShelf(state, at);
    if (!gain) return;
    say(gain.starUp ? LINES.star : LINES.bought, 'good', { card: gain.card.name });
  }

  function sell(card: Card): void {
    if (!lock.press('pane')) return;
    const price = sellCard(state, card);
    // No card takes its place in the pane, so a second press on the key cannot sell a different card.
    if (!state.owned[card.id]) picked = null;
    say(LINES.sold, 'good', { card: card.name, n: price });
  }

  function drawTopBar(): void {
    rect(0, 0, W, BAR_H, F.surface);
    rect(0, BAR_H - 2, W, 2, F.frame.edge);
    rect(0, BAR_H, W, 2, F.ink);
    drawType(ctx, 'SHOP', AREA.x, 2, 'body', P.pink);
    fill(WELL, F.ink);
    drawIcon(ctx, 'cookie', WELL.x + 4, WELL.y + Math.round((WELL.h - ICON_SIZE) / 2), F.cookies.base);
    const color = shown === state.cookies ? F.cookies.base : F.cookies.light;
    drawText(ctx, `${shown}`, WELL.x + 4 + ICON_SIZE + 4, WELL.y + Math.round((WELL.h - 7) / 2), color);
    barKeys?.draw(ctx, keyboard && row === 'bar' ? (column === 0 ? 'deck' : 'menu') : null);
  }

  function drawBelt(): void {
    rect(0, BELT_Y, W, H - BELT_Y, F.surface);
    rect(0, BELT_Y, W, 1, F.ink);
    rect(0, BELT_Y + 1, W, 2, F.frame.edge);
    TABS.forEach((t, i) => {
      const r = { x: TAB.x + i * TAB.step, y: TAB.y, w: TAB.w, h: TAB.h };
      const on = tab === t.id;
      const face = drawKey(ctx, r, on ? 'pressed' : keyState(r));
      const left = Math.round(face.x + (face.w - typeWidth(t.label, 'body') - ICON_SIZE - 4) / 2);
      drawIcon(ctx, t.icon, left, face.y + Math.round((face.h - ICON_SIZE) / 2), on ? P.pink : F.key.text);
      const y = face.y + Math.round((face.h - lineHeight('body')) / 2);
      drawType(ctx, t.label, left + ICON_SIZE + 4, y, 'body', on ? F.strong : F.key.text);
      if (on) rect(face.x + 2, face.y + face.h - 4, face.w - 4, 2, P.pink);
      zones.push({ ...r, click: () => setTab(t.id) });
      if (keyboard && row === 'belt' && column === i) drawFocusRing(ctx, r);
    });
    drawTextKey(ctx, LEAVE, options.onLeave ? 'BACK TO MAP' : 'DEV: WIN BATTLE', keyState(LEAVE));
    zones.push({ ...LEAVE, click: leaveShop });
    if (keyboard && row === 'belt' && column === TABS.length) drawFocusRing(ctx, LEAVE);
  }

  function drawBubble(): void {
    const owns = Object.keys(state.owned).length > 0;
    const greeting = tab === 'cards' && !owns ? LINES.greetings.cardsEmpty : LINES.greetings[tab];
    const line = said && speaking(now) ? said : { text: greeting.toUpperCase(), mood: 'greet' as Mood };
    const face = line.mood === 'greet' ? P.deep : line.mood === 'good' ? P.pink : P.rose;
    const edge = line.mood === 'greet' ? P.lilac : face;
    const { x, h, pad, tail } = BUBBLE;
    const y = BUBBLE.y + bubbleBob(now);
    const w = typeWidth(line.text, 'body') + 2 * pad;
    const mid = y + h / 2;
    rect(x - 2, y - 2, w + 4, h + 4, P.void);
    for (let row = -tail; row <= tail; row += 1) rect(x - 3 - (tail - Math.abs(row)), mid + row, 2, 1, P.void);
    rect(x - 1, y - 1, w + 2, h + 2, edge);
    for (let row = 1 - tail; row < tail; row += 1) rect(x - 1 - (tail - Math.abs(row)), mid + row, 2, 1, edge);
    rect(x, y, w, h, face);
    drawType(
      ctx,
      line.text,
      x + pad,
      y + Math.round((h - lineHeight('body')) / 2),
      'body',
      line.mood === 'greet' ? P.lilac : P.void,
    );
  }

  // The store: the cabin of the merchant's ship, the merchant behind his counter, and what he says.
  function drawStore(): void {
    rect(AREA.x - 1, AREA.y - 1, AREA.w + 2, AREA.h + 2, F.ink);
    fill(AREA, F.frame.edge);
    rect(AREA.x, AREA.y, AREA.w - 2, 2, F.frame.lit);
    rect(AREA.x, AREA.y, 2, AREA.h - 2, F.frame.lit);
    drawCabin(ctx, WALL.x, WALL.y, scale, room(), cabinPose(now, room(), calm));
    const portrait = { w: MERCHANT_PORTRAIT.w, h: MERCHANT_PORTRAIT.h };
    const feet = COUNTER.y + 4 + merchantBob(now);
    drawSpriteAt(ctx, MERCHANT_PORTRAIT, Math.round(MERCHANT_X - portrait.w / 2), feet - portrait.h, 2, 2 * scale);
    fill(COUNTER, F.raised);
    rect(COUNTER.x, COUNTER.y - 1, COUNTER.w, 1, F.ink);
    rect(COUNTER.x, COUNTER.y, COUNTER.w, 3, P.rust);
    rect(COUNTER.x, COUNTER.y, COUNTER.w, 1, P.orange);
    rect(COUNTER.x, COUNTER.y + 3, COUNTER.w, 1, P.pink);
    drawBubble();
  }

  function drawPaneFrame(edge: string): void {
    rect(PANE.x - 1, PANE.y - 1, PANE.w + 2, PANE.h + 2, F.ink);
    fill(PANE, F.raised);
    rect(PANE.x, PANE.y, PANE.w, 2, edge);
  }

  // What the pane says of a card: the card of the fight, its name, rarity and family, cost, damage and type, the ability, and the flavor where there is room.
  function drawCardPane(card: Card, look: CardLook): void {
    const rarity = rarityOf(card);
    const type = TYPE_COLORS[card.damageType] ?? { fill: F.line, text: F.ink };
    const status = isStatusCard(card);
    const x = PANE.x + PANE_PAD;
    const w = PANE.w - 2 * PANE_PAD;
    const end = PANE_KEY.y - 6;
    drawPaneFrame(rarity.color);
    fullCard(card, PANE.x + Math.round((PANE.w - FULL.w) / 2), PANE.y + 8, look);
    let y = PANE.y + 8 + FULL.h + 7;
    drawText(ctx, card.name, x, y, F.strong);
    y += 11;
    drawText(ctx, rarity.name, x, y, rarity.light);
    const tags = look.foil ? `${card.family} FOIL` : card.family;
    drawText(ctx, tags, x + textWidth(rarity.name) + 6, y, F.muted);
    y += 12;
    rect(x - 2, y, w + 4, 16, F.ink);
    drawIcon(ctx, 'bandwidth', x + 1, y + 2, F.bandwidth.light);
    drawText(ctx, `${card.cost}`, x + 16, y + 5, F.bandwidth.light);
    drawIcon(ctx, status ? 'bolt' : 'damage', x + 30, y + 2, status ? F.cookies.base : F.damage.base);
    const hit = card.turns > 1 ? `${card.damage} ×${card.turns}` : `${card.damage}`;
    if (!status) drawText(ctx, hit, x + 45, y + 5, F.damage.light);
    const typeName = card.damageType.toUpperCase();
    const chipW = textWidth(typeName) + 6;
    rect(x + w - chipW, y + 3, chipW, 10, type.fill);
    drawText(ctx, typeName, x + w - chipW + 3, y + 5, type.text);
    y += 22;
    drawText(ctx, card.ability.name, x, y, F.accent);
    y += 11;
    for (const line of wrap(card.ability.text, w)) {
      if (y + 7 > end) return;
      drawText(ctx, line, x, y, F.text);
      y += PIXEL_LINE;
    }
    y += 4;
    const flavor = wrap(card.flavor, w);
    if (y + flavor.length * PIXEL_LINE - 2 > end) return;
    flavor.forEach((line, at) => {
      drawText(ctx, line, x, y + at * PIXEL_LINE, F.muted);
    });
  }

  function stallX(at: number): number {
    const count = state.shelf.length;
    const used = (count - 1) * STALL.step + STALL.w;
    return Math.round(AREA.x + (AREA.w - used) / 2) + at * STALL.step;
  }

  function drawMarket(): void {
    if (!state.shelf[slot]) slot = Math.max(0, state.shelf.findIndex(Boolean));
    state.shelf.forEach((card, i) => {
      const tile = { x: stallX(i), y: STALL.y, w: STALL.w, h: STALL.h };
      const home = { x: tile.x + (tile.w - FULL.w) / 2, y: tile.y + STALL.card, ...FULL };
      rect(tile.x - 1, tile.y - 1, tile.w + 2, tile.h + 2, F.ink);
      fill(tile, F.surface);
      if (!card) {
        rect(home.x, home.y, home.w, home.h, F.line);
        rect(home.x + 1, home.y + 1, home.w - 2, home.h - 2, F.raised);
        drawText(
          ctx,
          'SOLD',
          Math.round(home.x + (home.w - textWidth('SOLD')) / 2),
          home.y + Math.round(home.h / 2) - 4,
          F.offText,
        );
        return;
      }
      if (i === slot && itemsRing()) drawFocusRing(ctx, tile);
      const lift = i === slot ? SELECT_LIFT : over(tile) ? HOVER_LIFT : 0;
      fullCard(card, home.x, home.y - lift, { t: now });
      zones.push({
        ...tile,
        click: () => {
          slot = i;
        },
      });
      priceTag(
        { x: tile.x, y: tile.y + STALL.price, w: tile.w, h: BUTTON_H },
        marketPrice(card, state.difficulty) ?? 0,
      );
    });
    spend(REROLL, 'reroll', shop.market.reroll.cost, () => reroll(state, rng), 'REROLL');
    if (keyboard && row === 'reroll') drawFocusRing(ctx, REROLL);
    const card = state.shelf[slot];
    if (!card) {
      drawPaneFrame(F.frame.lit);
      return;
    }
    drawCardPane(card, { t: now });
    spend(PANE_KEY, 'pane', marketPrice(card, state.difficulty) ?? 0, () => buy(slot), 'BUY');
  }

  function drawOddsBar(crate: Crate, x: number, y: number, w: number): void {
    const odds: Readonly<Record<string, number>> = crate.odds;
    rect(x - 1, y - 1, w + 2, 8, F.ink);
    let at = 0;
    let sum = 0;
    for (const r of ORDERED) {
      sum += odds[r.id] ?? 0;
      const to = Math.round((w * sum) / 100);
      if (to > at) rect(x + at, y, to - at, 6, r.color);
      at = to;
    }
  }

  function drawCrateSprite(crate: Crate, cx: number, y: number): void {
    const sprite = CRATE_SPRITES[crate.id];
    if (!sprite) return;
    drawSpriteAt(ctx, sprite, Math.round(cx - sprite.w / (sprite.res ?? 1) / 2), y, 1, scale);
  }

  // The opens without a Targeted card or better are filled pips. The square after the arrow is what the last pip pays.
  function drawPity(x: number, y: number): void {
    const { opensWithoutHit, guarantee } = shop.unboxing.pity;
    const prize = ORDERED.find((r) => r.id === guarantee) ?? ORDERED[0];
    for (let i = 0; i < opensWithoutHit; i += 1) {
      rect(x + i * 9, y, 7, 7, F.line);
      rect(x + i * 9 + 1, y + 1, 5, 5, i < state.pity ? F.strong : F.ink);
    }
    const at = x + opensWithoutHit * 9 + 3;
    for (let row = 0; row < 4; row += 1) rect(at + row, y + row, 1, 7 - 2 * row, F.muted);
    if (!prize) return;
    rect(at + 9, y, 7, 7, prize.color);
    drawText(ctx, `${prize.name}+`, at + 20, y, prize.light);
  }

  function drawCratePane(crate: Crate): void {
    const odds: Readonly<Record<string, number>> = crate.odds;
    const x = PANE.x + 10;
    const w = PANE.w - 20;
    drawPaneFrame(F.frame.lit);
    drawCrateSprite(crate, PANE.x + PANE.w / 2, PANE.y + 10);
    drawType(ctx, crate.name.toUpperCase(), PANE.x + PANE.w / 2, PANE.y + 64, 'body', F.strong, 'center');
    let y = PANE.y + 88;
    for (const r of ORDERED) {
      const pct = odds[r.id] ?? 0;
      const label = pct > 0 ? `${pct}%` : '-';
      rect(x, y, 7, 7, pct > 0 ? r.color : F.off);
      drawText(ctx, r.name, x + 12, y, pct > 0 ? r.light : F.offText);
      drawText(ctx, label, x + w - textWidth(label), y, pct > 0 ? F.strong : F.offText);
      y += 12;
    }
    rect(PANE.x + PANE_PAD, y + 2, PANE.w - 2 * PANE_PAD, 1, F.line);
    drawPity(x, y + 10);
    spend(PANE_KEY, 'pane', crate.price, () => open(crate.id), 'OPEN');
  }

  function drawCrates(): void {
    const left = Math.round(AREA.x + (AREA.w - (shop.crates.length - 1) * TILE.step - TILE.w) / 2);
    shop.crates.forEach((crate, i) => {
      const tile = { x: left + i * TILE.step, y: TILE.y, w: TILE.w, h: TILE.h };
      rect(tile.x - 1, tile.y - 1, tile.w + 2, tile.h + 2, F.ink);
      fill(tile, F.surface);
      if (selectedCrate === crate.id && itemsRing()) drawFocusRing(ctx, tile);
      drawCrateSprite(crate, tile.x + tile.w / 2, tile.y + 8 + crateBob(now, i));
      const lines = wrap(crate.name.toUpperCase(), tile.w - 8);
      lines.forEach((line, n) => {
        const y = tile.y + 62 + n * PIXEL_LINE + (lines.length > 1 ? 0 : 4);
        drawText(ctx, line, Math.round(tile.x + (tile.w - textWidth(line)) / 2), y, F.strong);
      });
      drawOddsBar(crate, tile.x + 8, tile.y + 86, tile.w - 16);
      zones.push({
        ...tile,
        click: () => {
          selectedCrate = crate.id;
        },
      });
      priceTag({ x: tile.x + 6, y: tile.y + tile.h - 8 - BUTTON_H, w: tile.w - 12, h: BUTTON_H }, crate.price);
    });
    const crate = shop.crates.find((c) => c.id === selectedCrate);
    if (crate) drawCratePane(crate);
  }

  function drawMyCards(): void {
    const owned = ownedCards();
    const found = `${owned.length} / ${ALL_CARDS.length}`;
    fill(COUNT, F.ink);
    drawIcon(ctx, 'card', COUNT.x + 6, COUNT.y + 3, F.muted);
    drawText(ctx, found, COUNT.x + 24, COUNT.y + 6, F.text);
    const card = picked === undefined ? owned[0] : owned.find((c) => c.id === picked);
    picked = card?.id ?? null;
    const last = Math.max(0, Math.ceil(owned.length / GRID.columns) - GRID.rows);
    top = Math.max(0, Math.min(top, last));
    const first = top * GRID.columns;
    owned.slice(first, first + GRID.columns * GRID.rows).forEach((c, i) => {
      const at = {
        x: GRID.x + (i % GRID.columns) * GRID.stepX,
        y: GRID.y + Math.floor(i / GRID.columns) * GRID.stepY,
        ...HALF,
      };
      const have = state.owned[c.id];
      const count = have?.count ?? 1;
      const stars = starsFor(count);
      const mark = stars > 1 ? '*'.repeat(stars) : count > 1 ? `×${count}` : '';
      fullCard(c, at.x, at.y, ownedLook(c), true);
      if (mark) drawText(ctx, mark, Math.round(at.x + (at.w - textWidth(mark)) / 2), at.y + at.h + 2, F.cookies.light);
      if (c.id === picked && itemsRing()) drawFocusRing(ctx, at);
      zones.push({
        ...at,
        click: () => {
          picked = c.id;
        },
      });
    });
    if (last > 0) {
      const thumb = Math.round((TRACK.h * GRID.rows) / (GRID.rows + last));
      const thumbY = TRACK.y + Math.round(((TRACK.h - thumb) * top) / last);
      fill(TRACK, F.ink);
      rect(TRACK.x, thumbY, TRACK.w, thumb, F.line);
      const reach = { x: TRACK.x - 4, w: TRACK.w + 8 };
      zones.push({ ...reach, y: TRACK.y, h: thumbY - TRACK.y, click: () => (top -= 1) });
      zones.push({ ...reach, y: thumbY + thumb, h: TRACK.y + TRACK.h - thumbY - thumb, click: () => (top += 1) });
    }
    if (!card) {
      drawPaneFrame(F.frame.lit);
      return;
    }
    drawCardPane(card, ownedLook(card));
    drawActKey(PANE_KEY, 'pane', true, 'neutral', 'SELL', `+${sellPrice(card)}`);
    zones.push({ ...PANE_KEY, click: () => sell(card) });
  }

  function drawReel(result: CrateResult, t: number, skippedAt?: number): void {
    const cards = reelTravel(t, skippedAt) * (REEL_WIN + result.offset);
    const position = cards * REEL_STEP;
    const landed = t >= reelEndsAt(skippedAt);
    const tick = !landed && Math.abs(cards + 0.5 - Math.round(cards + 0.5)) < 0.12;
    panel(30, 168, 580, 92);
    ctx.save();
    ctx.beginPath();
    ctx.rect(30, 168, 580, 92);
    ctx.clip();
    result.reel.forEach((card, i) => {
      const x = W / 2 - MINI_W + i * REEL_STEP - position;
      if (x > -40 && x < 640) bigMini(card, x, 176, { t: now });
    });
    for (let fade = 0; fade < 6; fade++) {
      ctx.globalAlpha = 0.72 - fade * 0.12;
      rect(30 + fade * 12, 168, 12, 92, P.void);
      rect(598 - fade * 12, 168, 12, 92, P.void);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (landed && Math.floor(now / 90) % 2 === 0) {
      const x = Math.round(W / 2 - MINI_W + REEL_WIN * REEL_STEP - position);
      const w = MINI_W * BIG;
      const h = MINI_H * BIG;
      rect(x - 3, 173, w + 6, 3, P.gold);
      rect(x - 3, 176 + h, w + 6, 3, P.gold);
      rect(x - 3, 173, 3, h + 6, P.gold);
      rect(x + w, 173, 3, h + 6, P.gold);
    }
    const marker = tick || landed ? P.gold : P.pink;
    rect(W / 2 - 1, 160, tick ? 4 : 3, 108, marker);
    for (let row = 0; row < 5; row++) {
      rect(W / 2 - 5 + row, 158 + row, 11 - row * 2, 1, marker);
      rect(W / 2 - 5 + row, 269 - row, 11 - row * 2, 1, marker);
    }
  }

  function drawBurst(t: number, color: string): void {
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const reach = 40 + (t / 4) * (0.6 + (i % 3) * 0.3);
      if (reach > 340) continue;
      const x = Math.round(W / 2 + Math.cos(angle) * reach);
      const y = Math.round(180 + Math.sin(angle) * reach * 0.6);
      rect(x, y, 4, 4, i % 2 ? color : P.mist);
    }
  }

  function holo(i: number): string {
    return HOLO[((i % HOLO.length) + HOLO.length) % HOLO.length] ?? P.pink;
  }

  function drawRays(t: number): void {
    const spin = calm ? 0 : t / 2600;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 16; i++) {
      const from = spin + (i / 16) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? P.plum : P.grape;
      ctx.beginPath();
      ctx.moveTo(W / 2, 178);
      ctx.arc(W / 2, 178, 420, from, from + Math.PI / 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawConfetti(t: number): void {
    for (let i = 0; i < 70; i++) {
      const speed = 50 + ((i * 31) % 70);
      const y = (((t / 1000) * speed + i * 53) % (H + 20)) - 10;
      const x = ((i * 97) % W) + Math.sin(t / 300 + i) * 6;
      rect(x, y, i % 3 ? 3 : 2, i % 3 ? 3 : 5, holo(i));
    }
  }

  function drawFireworks(t: number): void {
    for (const offset of [0, 350]) {
      const k = Math.floor((t + offset) / 700);
      const age = ((t + offset) % 700) / 700;
      const cx = 70 + ((k * 211 + offset) % 500);
      const cy = 50 + ((k * 127 + offset) % 150);
      const size = age < 0.6 ? 4 : 2;
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const reach = 8 + age * 62;
        const x = Math.round(cx + Math.cos(angle) * reach);
        const y = Math.round(cy + Math.sin(angle) * reach + age * age * 14);
        rect(x, y, size, size, i % 2 ? holo(k) : P.mist);
      }
    }
  }

  function drawHoloBorder(t: number): void {
    const step = Math.floor(t / 160);
    for (let x = 0; x < W; x += 16) {
      rect(x, 0, 16, 4, holo(step + x / 16));
      rect(x, H - 4, 16, 4, holo(step - x / 16));
    }
    for (let y = 0; y < H; y += 16) {
      rect(0, y, 4, 16, holo(step - y / 16));
      rect(W - 4, y, 4, 16, holo(step + y / 16));
    }
  }

  function drawBouncingTitle(title: string, y: number, t: number): void {
    const size = 4;
    const left = Math.round(W / 2 - textWidth(title, size) / 2);
    [...title].forEach((letter, i) => {
      const hop = calm ? 0 : Math.sin(t / 180 + i * 0.7) * 4;
      drawText(ctx, letter, left + i * 6 * size, y + hop, holo(i + Math.floor(t / 200)), size, P.void);
    });
  }

  function drawJackpot(result: CrateResult, t: number): void {
    if (t < JACKPOT_HOLD_MS) {
      const pulse = calm ? 0 : Math.round(Math.sin(t / 60) * 2);
      const w = CARD_W * BIG + pulse * 2;
      const h = CARD_H * BIG + pulse * 2;
      rect(W / 2 - w / 2 - 2, 178 - h / 2 - 2, w + 4, h + 4, holo(Math.floor(t / 100)));
      rect(W / 2 - w / 2, 178 - h / 2, w, h, P.void);
      drawTextCentered(ctx, '?', W / 2, 150, P.mist, 8, P.plum);
      centered('NO WAY...', W / 2, 20, P.mist);
      return;
    }
    const since = t - JACKPOT_HOLD_MS;
    drawRays(since);
    if (!calm) {
      drawFireworks(since);
      drawConfetti(since);
    }
    drawHoloBorder(since);
    const land = Math.min(1, since / 300);
    const pop = BIG * (1 + 0.35 * (1 - land) ** 2);
    ctx.save();
    ctx.translate(W / 2, 178);
    ctx.scale(pop / BIG, pop / BIG);
    bigCard(result.card, (-CARD_W * BIG) / 2, (-CARD_H * BIG) / 2, { t: now, foil: true, stars: result.stars });
    ctx.restore();
    drawBouncingTitle('JACKPOT!', 8, since);
    centered(`FOIL ZERO-DAY: ${result.card.name.toUpperCase()}`, W / 2, 40, P.mist);
    const paid = Math.min(result.bonus, Math.floor(since / 12));
    centered(`BONUS +${paid} COOKIES`, W / 2, 306, P.pink);
    const oneIn = jackpotOneIn(result.crate);
    if (oneIn) centered(`ABOUT 1 IN ${oneIn} FROM THIS CRATE`, W / 2, 322, P.aqua);
    centered('CLICK TO CONTINUE', W / 2, 338, P.steel);
    if (since < FLASH_MS) {
      ctx.globalAlpha = FLASH_ALPHA * (1 - since / FLASH_MS);
      rect(0, 0, W, H, P.mist);
      ctx.globalAlpha = 1;
    }
  }

  function drawResult(result: CrateResult, t: number): void {
    if (result.jackpot) {
      drawJackpot(result, t);
      return;
    }
    const r = rarityOf(result.card);
    const big = isCrateOnly(result.card.rarity);
    if (big) drawBurst(t, r.light);
    const pop = BIG * (t < POP_MS ? 1.15 - 0.15 * (t / POP_MS) : 1);
    ctx.save();
    ctx.translate(W / 2, 178);
    ctx.scale(pop / BIG, pop / BIG);
    bigCard(result.card, (-CARD_W * BIG) / 2, (-CARD_H * BIG) / 2, {
      t: now,
      foil: result.foil,
      stars: result.stars,
    });
    ctx.restore();
    if (big) {
      rect(0, 2, W, 30, P.void);
      rect(0, 4, W, 26, r.color);
      drawTextCentered(ctx, `PLAYER 1 UNBOXED ${result.card.name.toUpperCase()}!`, W / 2, 10, P.void, BIG);
    }
    centered(r.name.toUpperCase(), W / 2, 36, r.light);
    let line = 'NEW CARD!';
    if (result.starUp) line = `DUPLICATE: STAR LEVEL ${result.stars}!`;
    else if (!result.isNew) line = 'DUPLICATE: +1 SHARD';
    if (result.foil) line = `FESTIVE FOIL! ${line}`;
    if (result.pity) line = `PITY PAID OUT. ${line}`;
    centered(line, W / 2, 308, P.mist);
    centered('CLICK TO CONTINUE', W / 2, 328, P.steel);
    if (t < FLASH_MS) {
      ctx.globalAlpha = FLASH_ALPHA * (1 - t / FLASH_MS);
      rect(0, 0, W, H, r.color);
      ctx.globalAlpha = 1;
    }
  }

  function drawReveal(): void {
    if (!reveal) return;
    const { result } = reveal;
    const t = now - reveal.start;
    const resultAt = SHAKE_MS + reelEndsAt(reveal.skippedAt) + REEL_LAND_MS;
    ctx.globalAlpha = 0.92;
    rect(0, 0, W, H, P.void);
    ctx.globalAlpha = 1;
    ctx.save();
    const shakeFrom = resultAt + (result.jackpot ? JACKPOT_HOLD_MS : 0);
    const shakeFor = result.jackpot ? BIG_SHAKE_MS * 2 : BIG_SHAKE_MS;
    const bigShake = !calm && isCrateOnly(result.card.rarity) && t >= shakeFrom && t < shakeFrom + shakeFor;
    if (bigShake) ctx.translate(Math.round(Math.random() * 8 - 4), Math.round(Math.random() * 8 - 4));
    if (t < resultAt) {
      const sprite = CRATE_SPRITES[result.crate.id];
      const shake = t < SHAKE_MS && !calm ? Math.sin(t / 18) * 3 : 0;
      centered(result.crate.name.toUpperCase(), W / 2, 22, P.mist);
      if (sprite) bigSprite(sprite, W / 2 - 48 + shake, 48);
      if (t >= SHAKE_MS) drawReel(result, t - SHAKE_MS, reveal.skippedAt);
      centered('CLICK TO SKIP', W / 2, 290, P.steel);
    } else {
      drawResult(result, t - resultAt);
    }
    ctx.restore();
    zones = [
      {
        x: 0,
        y: 0,
        w: W,
        h: H,
        click: () => {
          if (!reveal || lock.active()) return;
          const at = now - reveal.start;
          if (at >= resultAt) {
            reveal = null;
            duckMusic(false);
          } else if (reveal.skippedAt !== undefined) {
            reveal.start = now - resultAt;
            crateSound?.jump();
          } else if (at < SHAKE_MS) {
            reveal.start = now - SHAKE_MS;
            reveal.skippedAt = 0;
            crateSound?.skip(0);
          } else {
            reveal.skippedAt = at - SHAKE_MS;
            crateSound?.skip(reveal.skippedAt);
          }
        },
      },
    ];
  }

  function click(): void {
    const hit = [...zones].reverse().find((z) => z.click && over(z));
    hit?.click?.();
  }

  let pending = true;
  function firstFrame(): void {
    pending = false;
    if (options.demo) {
      state.cookies = Math.max(state.cookies, 5000);
      shown = state.cookies;
      open(options.demo.open);
    }
    const preset = options.inspect;
    const onShelf = state.shelf.findIndex((c) => c?.id === preset);
    if (onShelf >= 0) slot = onShelf;
    else if (preset && state.owned[preset]) picked = preset;
  }

  return {
    draw(target, timeMs) {
      ctx = target;
      scale = target.getTransform().a;
      now = timeMs;
      if (pending) firstFrame();
      const frozen = options.demo?.at;
      if (frozen !== undefined && reveal) now = reveal.start + frozen;
      zones = [];
      moving = { foil: false, holo: false };
      const step = Math.max(1, Math.ceil(Math.abs(state.cookies - shown) / 8));
      shown += Math.sign(state.cookies - shown) * Math.min(step, Math.abs(state.cookies - shown));

      ctx.imageSmoothingEnabled = false;
      rect(0, 0, W, H, F.surface);
      drawTopBar();
      playShopMusic(tab);
      drawBelt();
      drawStore();
      if (tab === 'market') drawMarket();
      else if (tab === 'crates') drawCrates();
      else drawMyCards();
      drawReveal();
      drawnPose = poseAt(now);
      drawnLock = lock.active();
    },
    // The shop is still between the steps of the merchant's bob, of the crates and of a holo card, and until a line of the merchant ends (D-88).
    // A crate reveal, a foil card and a Cookie count that still runs need every frame.
    needsFrame(timeMs) {
      if (pending || reveal || moving.foil || shown !== state.cookies || lock.active() !== drawnLock) return true;
      return poseAt(timeMs) !== drawnPose;
    },
    pointer(input) {
      mouse = input.kind === 'leave' ? { x: -1, y: -1 } : { x: input.x, y: input.y };
      if (input.kind !== 'move') mouseDown = input.kind === 'down';
      if (input.kind === 'down') {
        keyboard = false;
        row = 'items';
      }
      if (reveal === null && barKeys?.pointer(input)) return;
      if (input.kind === 'down') click();
    },
    key(key) {
      if (ACT_KEYS.has(key) && keyRepeats()) return true;
      if (reveal !== null) {
        if (!['Enter', ' ', 'Escape'].includes(key)) return false;
        mouse = { x: 0, y: 0 };
        click();
        return true;
      }
      const letter = key.toLowerCase();
      if (barKeys && letter === 'd') onDeck?.();
      else if (barKeys && (key === 'Escape' || letter === 'p')) onMenu?.();
      else return focusKey(key);
      return true;
    },
    scroll(input) {
      if (reveal !== null || tab !== 'cards') return false;
      top += Math.sign(input.delta);
      return true;
    },
  };
}
