// The shop screen: Market, Crates and My Cards tabs, card inspect and the crate reveal. Owner: Cameron (aqua).
// It is a Screen for the UI shell (docs/RUNNING.md): the shell gives it the frame context and the input.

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
import { HOLO, P } from '../cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../cards/pixel-font';
import { COOKIE, type Sprite } from '../cards/sprites';
import economy from '../economy/economy.json';
import type { Screen } from '../ui';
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
// All shop text and cards are drawn at double size so they read from across a room.
const BIG = 2;
const LINE = 16;
const PAGE_SIZE = 30;
// Leaves room for the stand-in Menu button of index.html in the top left corner.
const MENU_GAP = 46;
const SHAKE_MS = 400;
const POP_MS = 200;
// DESIGN.md, Motion: a full-screen flash is at most 40% opacity for 120 ms.
const FLASH_MS = 120;
const FLASH_ALPHA = 0.4;
const JACKPOT_HOLD_MS = 700;
const BIG_SHAKE_MS = 400;
const REEL_STEP = (MINI_W + 4) * BIG;

type Tab = 'market' | 'crates' | 'cards';
type Crate = (typeof shop.crates)[number];

interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
  click?: () => void;
  crate?: string;
}

export interface ShopOptions {
  seed?: number;
  cookies?: number;
  // The run's own Cookies, cards, pity and shelf. Without it the shop keeps a state of its own.
  state?: ShopState;
  // Shown in the top bar, for example "BATTLE 2 WON".
  title?: string;
  // Called by the "BACK TO MAP" button. Without it the shop shows its dev button.
  onLeave?: () => void;
  // Put new cards on the shelf when the shop opens. The run sets it after a battle is won (shop.json, market.restock).
  restock?: boolean;
  tab?: string;
  demo?: { open: string; at?: number; show?: string; foil?: boolean };
  inspect?: string;
}

const ORDERED = [...rules.rarities].sort((a, b) => a.order - b.order);
const rankOf = new Map(ORDERED.map((r) => [r.id, r.order]));
const TABS: readonly { id: Tab; label: string; greeting: string }[] = [
  { id: 'market', label: 'MARKET', greeting: 'FRESH STOCK, FRIEND!' },
  { id: 'crates', label: 'CRATES', greeting: 'FEELING LUCKY?' },
  { id: 'cards', label: 'MY CARDS', greeting: 'NICE COLLECTION!' },
];

export function createShopScreen(options: ShopOptions = {}): Screen {
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) throw new Error('2D canvas unavailable');
  let ctx: CanvasRenderingContext2D = scratch;
  let scale = 1;

  const rng = mulberry32(options.seed ?? Date.now());
  const state = options.state ?? newState(rng);
  if (options.state && options.restock) restock(state, rng);
  if (options.cookies !== undefined) state.cookies = options.cookies;

  let tab: Tab = TABS.find((t) => t.id === options.tab)?.id ?? 'market';
  let shown = state.cookies;
  let zones: Zone[] = [];
  let mouse = { x: -1, y: -1 };
  let selectedCrate = shop.crates[0]?.id ?? '';
  let toast = { text: '', until: 0 };
  let reveal: { result: CrateResult; start: number; skippedAt?: number } | null = null;
  let crateSound: CrateReveal | undefined;
  let inspect: { card: Card; slot?: number } | null = null;
  let battle = 1;
  let page = 0;
  let stagedOnce = false;
  let now = 0;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const panel = (x: number, y: number, w: number, h: number) => {
    rect(x - 1, y - 1, w + 2, h + 2, P.void);
    rect(x, y, w, h, P.deep);
    rect(x, y, w, 1, P.dusk);
  };
  const text = (s: string, x: number, y: number, c: string) => drawText(ctx, s, x, y, c, BIG, P.void);
  const centered = (s: string, cx: number, y: number, c: string) => drawTextCentered(ctx, s, cx, y, c, BIG, P.void);
  const width = (s: string) => textWidth(s, BIG);
  const over = (x: number, y: number, w: number, h: number) =>
    mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
  // What the last frame drew that moves by itself. `needsFrame` reads it to tell a still picture from a moving one (D-88).
  let moving = { foil: false, holo: false, toast: false };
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
  const merchantBob = (t: number) => (calm ? 0 : Math.round(Math.sin(t / 500)));
  const crateBob = (t: number, i: number) => (calm ? 0 : Math.sin(t / 400 + i));
  // The pose of all that moves by the clock alone. Two moments with the same pose give the same picture.
  // A crate moves by less than a screen pixel between most frames, so its bob counts in screen pixels.
  function poseAt(t: number): string {
    const crates = tab === 'crates' ? shop.crates.map((_, i) => Math.round(crateBob(t, i) * scale)).join() : '';
    return `${merchantBob(t)}|${moving.holo ? Math.floor(t / HOLO_STEP_MS) : 0}|${crates}`;
  }
  const bigSprite = (sprite: Sprite, x: number, y: number) => drawSpriteAt(ctx, sprite, x, y, BIG, BIG * scale);
  const say = (s: string) => {
    toast = { text: s, until: now + 1800 };
  };

  function button(
    x: number,
    y: number,
    w: number,
    label: string,
    enabled: boolean,
    click: () => void,
    price?: number,
  ): void {
    const h = 20;
    const lit = enabled && over(x, y, w, h);
    rect(x - 1, y - 1, w + 2, h + 4, P.void);
    const priced = price !== undefined;
    const face = priced ? (lit ? P.lemon : P.gold) : lit ? P.aqua : P.cyan;
    rect(x, y, w, h, enabled ? face : P.navy);
    rect(x, y + h, w, 2, enabled ? (priced ? P.amber : P.cobalt) : P.deep);
    const ink = enabled ? P.void : P.steel;
    if (price === undefined) {
      drawTextCentered(ctx, label, x + w / 2, y + 3, ink, BIG);
    } else {
      const s = `${label} ${price}`;
      const left = Math.round(x + (w - width(s) - 20) / 2);
      drawText(ctx, s, left, y + 3, ink, BIG);
      bigSprite(COOKIE, left + width(s) + 4, y + 2);
    }
    const short = price === undefined ? 0 : price - state.cookies;
    const refuse = () => say(short > 0 ? `YOU NEED ${short} MORE COOKIES` : 'NOT ENOUGH COOKIES');
    zones.push({ x, y, w, h, click: enabled ? click : refuse });
  }

  function open(crateId: string): void {
    const result = openCrate(state, crateId, rng);
    if (!result) {
      say('NOT ENOUGH COOKIES');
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

  function buy(slot: number): void {
    const gain = buyFromShelf(state, slot);
    if (!gain) return;
    inspect = null;
    say(gain.starUp ? `${gain.card.name} STAR UP!` : `BOUGHT ${gain.card.name}`);
  }

  function drawMerchant(from: number, to: number): void {
    const greeting = TABS.find((t) => t.id === tab)?.greeting ?? '';
    const bob = merchantBob(now);
    const portraitW = Math.ceil(MERCHANT_PORTRAIT.w / 2);
    if (to - from < portraitW + 8 + width(greeting)) return;
    drawSpriteAt(ctx, MERCHANT_PORTRAIT, from, 1 + bob, 1, scale);
    text(greeting, from + portraitW + 8, 6, P.lilac);
  }

  function drawTopBar(): void {
    rect(0, 0, W, 26, P.void);
    rect(0, 26, W, 1, P.plum);
    drawText(ctx, 'SHOP', MENU_GAP, 6, P.pink, BIG, P.plum);
    const title = options.title ?? `BATTLE ${battle} WON`;
    text(title, MENU_GAP + 60, 6, P.steel);
    const amount = `${shown}`;
    const left = W - 10 - width(amount);
    drawMerchant(MENU_GAP + 60 + width(title) + 14, left - 30);
    text(amount, left, 6, P.gold);
    bigSprite(COOKIE, left - 22, 5);
  }

  function drawTabs(): void {
    const total = Object.values(state.owned).reduce((sum, owned) => sum + owned.count, 0);
    TABS.forEach((t, i) => {
      const x = 10 + i * 140;
      const active = tab === t.id;
      const label = t.id === 'cards' ? `${t.label} ${total}` : t.label;
      rect(x - 1, 30, 134, 22, P.void);
      rect(x, 31, 132, 20, active ? P.pink : over(x, 31, 132, 20) ? P.dusk : P.deep);
      drawTextCentered(ctx, label, x + 66, 34, active ? P.void : P.lilac, BIG);
      zones.push({
        x,
        y: 31,
        w: 132,
        h: 20,
        click: () => {
          tab = t.id;
        },
      });
    });
    const leave = options.onLeave;
    if (leave) {
      button(458, 31, 172, 'BACK TO MAP', true, () => {
        stopMusic();
        leave();
      });
    } else {
      button(458, 31, 172, 'DEV: WIN BATTLE', true, () => {
        for (let wave = 0; wave < economy.run.wavesPerBattle; wave++) state.cookies += rollWaveDrop(1, rng);
        state.cookies += winReward('battle', 1, 7);
        battle += 1;
        restock(state, rng);
      });
    }
    rect(0, 54, W, 1, P.pink);
  }

  function drawMarket(): void {
    state.shelf.forEach((card, i) => {
      const x = 10 + i * 210;
      const y = 58;
      const w = CARD_W * BIG;
      const h = CARD_H * BIG;
      if (!card) {
        rect(x, y, w, h, P.deep);
        centered('SOLD', x + w / 2, y + 116, P.steel);
        return;
      }
      bigCard(card, x, over(x, y, w, h) ? y - 2 : y, { t: now });
      zones.push({
        x,
        y,
        w,
        h,
        click: () => {
          inspect = { card, slot: i };
        },
      });
      const price = marketPrice(card) ?? 0;
      button(x + 20, y + h + 4, w - 40, 'BUY', state.cookies >= price, () => buy(i), price);
    });
    text('CLICK A CARD TO READ IT', 10, 341, P.steel);
    const cost = shop.market.reroll.cost;
    button(458, 337, 172, 'REROLL', state.cookies >= cost, () => reroll(state, rng), cost);
  }

  function rareChance(crate: Crate): number {
    const odds: Readonly<Record<string, number>> = crate.odds;
    const total = shop.crateOnlyRarities.reduce((sum, r) => sum + (odds[r] ?? 0), 0);
    return Math.round(total * 10) / 10;
  }

  function drawOdds(crate: Crate): void {
    const odds: Readonly<Record<string, number>> = crate.odds;
    panel(10, 258, 620, 98);
    text(`${crate.name.toUpperCase()} ODDS`, 18, 262, P.pink);
    ORDERED.forEach((r, i) => {
      const x = 18 + Math.floor(i / 3) * 310;
      const y = 282 + (i % 3) * LINE;
      const pct = odds[r.id] ?? 0;
      rect(x, y + 2, 10, 10, pct > 0 ? r.color : P.navy);
      text(r.name.toUpperCase(), x + 16, y, pct > 0 ? r.light : P.steel);
      const label = pct > 0 ? `${pct}%` : '-';
      text(label, x + 290 - width(label), y, pct > 0 ? P.mist : P.steel);
    });
    const left = Math.max(0, shop.unboxing.pity.opensWithoutHit - state.pity);
    const pity = left === 0 ? 'PITY READY: NEXT IS TARGETED OR BETTER' : `PITY: TARGETED OR BETTER IN ${left} OPENS`;
    text(pity, 18, 336, left === 0 ? P.pink : P.steel);
  }

  function drawCrates(): void {
    shop.crates.forEach((crate, i) => {
      const x = 10 + i * 157;
      const y = 60;
      const selected = selectedCrate === crate.id;
      panel(x, y, 150, 192);
      if (selected) rect(x, y, 150, 2, P.pink);
      const sprite = CRATE_SPRITES[crate.id];
      const bob = crateBob(now, i);
      if (sprite) bigSprite(sprite, x + 27, y + 4 + bob);
      wrap(crate.name.toUpperCase(), 146, BIG).forEach((line, n) => {
        centered(line, x + 75, y + 104 + n * LINE, P.mist);
      });
      centered(`RARE ${rareChance(crate)}%`, x + 75, y + 142, P.pink);
      zones.push({ x, y, w: 150, h: 192, crate: crate.id });
      button(x + 8, y + 166, 134, 'OPEN', state.cookies >= crate.price, () => open(crate.id), crate.price);
    });
    const crate = shop.crates.find((c) => c.id === selectedCrate);
    if (crate) drawOdds(crate);
  }

  function sell(card: Card): void {
    const price = sellCard(state, card);
    inspect = state.owned[card.id] ? { card } : null;
    say(`SOLD ${card.name} FOR ${price}`);
  }

  function drawMyCards(): void {
    const owned = ALL_CARDS.filter((c) => state.owned[c.id]).sort(
      (a, b) => (rankOf.get(b.rarity) ?? 0) - (rankOf.get(a.rarity) ?? 0),
    );
    if (!owned.length) {
      centered('NO CARDS YET', W / 2, 150, P.mist);
      centered('BUY ONE IN THE MARKET OR OPEN A CRATE', W / 2, 176, P.steel);
      return;
    }
    const pages = Math.ceil(owned.length / PAGE_SIZE);
    page = Math.min(page, pages - 1);
    owned.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).forEach((card, i) => {
      const x = 12 + (i % 10) * 62;
      const y = 62 + Math.floor(i / 10) * 98;
      const have = state.owned[card.id];
      const count = have?.count ?? 1;
      bigMini(card, x, y, { t: now, foil: have?.foil ?? false });
      const stars = starsFor(count);
      const note = stars > 1 ? '*'.repeat(stars) : count > 1 ? `x${count}` : '';
      if (note) centered(note, x + MINI_W, y + MINI_H * BIG + 2, P.pink);
      zones.push({
        x,
        y,
        w: MINI_W * BIG,
        h: MINI_H * BIG,
        click: () => {
          inspect = { card };
        },
      });
    });
    text(`${owned.length} OF ${ALL_CARDS.length} FOUND. CLICK ONE TO READ OR SELL IT`, 12, 342, P.steel);
    if (pages > 1) {
      button(458, 337, 172, `PAGE ${page + 1} OF ${pages}`, true, () => {
        page = (page + 1) % pages;
      });
    }
  }

  function drawInspect(): void {
    if (!inspect) return;
    const { card, slot } = inspect;
    const r = rarityOf(card);
    ctx.globalAlpha = 0.92;
    rect(0, 0, W, H, P.void);
    ctx.globalAlpha = 1;
    zones = [
      {
        x: 0,
        y: 0,
        w: W,
        h: H,
        click: () => {
          inspect = null;
        },
      },
    ];
    bigCard(card, 14, 20, { t: now, foil: state.owned[card.id]?.foil ?? false });
    const x = 228;
    let y = 22;
    const lines = (s: string, color: string, max: number) => {
      for (const line of wrap(s.toUpperCase(), W - x - 10, BIG).slice(0, max)) {
        text(line, x, y, color);
        y += LINE;
      }
    };
    lines(card.name, P.mist, 2);
    const aka = card.aka[0];
    if (aka) lines(`AKA ${aka}`, P.steel, 1);
    lines(`${r.name} ${card.family}`, r.light, 1);
    const turns = card.turns > 1 ? `x${card.turns}` : '';
    const damage = isStatusCard(card) ? 'STATUS' : `DAMAGE ${card.damage}${turns}`;
    lines(`${card.damageType} - COST ${card.cost} - ${damage}`, P.aqua, 2);
    y += 8;
    lines(card.ability.name, P.pink, 1);
    lines(card.ability.text, P.ice, 6);
    y += 8;
    lines(card.flavor, P.steel, Math.max(0, Math.floor((300 - y) / LINE)));
    if (slot !== undefined && state.shelf[slot]) {
      const price = marketPrice(card) ?? 0;
      button(x, 330, 180, 'BUY', state.cookies >= price, () => buy(slot), price);
      text('OR CLICK TO CLOSE', x + 196, 334, P.steel);
    } else if (tab === 'cards' && state.owned[card.id]) {
      button(x, 330, 180, 'SELL FOR', true, () => sell(card), sellPrice(card));
      text('OR CLICK TO CLOSE', x + 196, 334, P.steel);
    } else {
      text('CLICK TO CLOSE', x, 334, P.steel);
    }
  }

  function drawToast(): void {
    if (now > toast.until) return;
    moving.toast = true;
    const w = width(toast.text) + 24;
    rect(W / 2 - w / 2 - 1, 163, w + 2, 28, P.void);
    rect(W / 2 - w / 2, 164, w, 26, P.magenta);
    drawTextCentered(ctx, toast.text, W / 2, 170, P.void, BIG);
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
          if (!reveal) return;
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
    const hit = [...zones].reverse().find((z) => z.click && over(z.x, z.y, z.w, z.h));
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
    const preset = ALL_CARDS.find((c) => c.id === options.inspect);
    if (preset) inspect = { card: preset };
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
      moving = { foil: false, holo: false, toast: false };
      const step = Math.max(1, Math.ceil(Math.abs(state.cookies - shown) / 8));
      shown += Math.sign(state.cookies - shown) * Math.min(step, Math.abs(state.cookies - shown));

      ctx.imageSmoothingEnabled = false;
      rect(0, 0, W, H, P.night);
      drawTopBar();
      playShopMusic(tab);
      drawTabs();
      if (tab === 'market') drawMarket();
      else if (tab === 'crates') drawCrates();
      else drawMyCards();
      drawInspect();
      drawToast();
      drawReveal();

      const pointed = [...zones].reverse().find((z) => z.crate && over(z.x, z.y, z.w, z.h));
      if (pointed?.crate) selectedCrate = pointed.crate;
      drawnPose = poseAt(now);
    },
    // The shop is still between the steps of the merchant's bob, of the crates and of a holo card (D-88).
    // A crate reveal, a foil card, a toast and a Cookie count that still runs need every frame.
    needsFrame(timeMs) {
      if (pending || reveal || moving.foil || moving.toast || shown !== state.cookies) return true;
      return poseAt(timeMs) !== drawnPose;
    },
    pointer(input) {
      mouse = input.kind === 'leave' ? { x: -1, y: -1 } : { x: input.x, y: input.y };
      if (input.kind === 'down') click();
    },
    key(key) {
      const overlay = reveal !== null || inspect !== null;
      if (!overlay || !['Enter', ' ', 'Escape'].includes(key)) return false;
      mouse = { x: 0, y: 0 };
      click();
      return true;
    },
  };
}
