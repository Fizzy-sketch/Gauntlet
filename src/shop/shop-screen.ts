// The shop screen: market shelf, crates, odds and the crate reveal. Owner: Cameron (aqua).
import { ALL_CARDS, CARD_H, CARD_W, type Card, drawCard, drawMiniCard, MINI_W, rarityOf } from '../cards/card-art';
import rules from '../cards/card-rules.json';
import { P } from '../cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../cards/pixel-font';
import { COOKIE, drawSprite } from '../cards/sprites';
import { CRATE_SPRITES } from './crate-art';
import shop from './shop.json';
import {
  buyFromShelf,
  type CrateResult,
  isCrateOnly,
  levelReward,
  marketPrice,
  mulberry32,
  newState,
  openCrate,
  REEL_WIN,
  reroll,
  restock,
  starsFor,
} from './shop-logic';

const W = 640;
const H = 360;
const SHAKE_MS = 400;
const REEL_MS = 1800;
const POP_MS = 200;
const FLASH_MS = 150;
const BIG_SHAKE_MS = 400;
const REEL_STEP = MINI_W + 4;

type Hover = { kind: 'card'; card: Card } | { kind: 'crate'; id: string };

interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
  click?: () => void;
  hover?: Hover;
}

export interface ShopOptions {
  seed?: number;
  scale?: number;
  cookies?: number;
  demo?: { open: string; at: number; show?: string };
}

const ORDERED = [...rules.rarities].sort((a, b) => a.order - b.order);
const rankOf = new Map(ORDERED.map((r) => [r.id, r.order]));

export function startShop(screen: HTMLCanvasElement, options: ShopOptions = {}): void {
  const art = document.createElement('canvas');
  art.width = W;
  art.height = H;
  const found = art.getContext('2d');
  const foundOut = screen.getContext('2d');
  if (!found || !foundOut) throw new Error('2D canvas unavailable');
  const ctx: CanvasRenderingContext2D = found;
  const out: CanvasRenderingContext2D = foundOut;

  let scale = 1;
  const resize = () => {
    scale = options.scale ?? Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
    screen.width = W * scale;
    screen.height = H * scale;
  };
  resize();
  window.addEventListener('resize', resize);

  const rng = mulberry32(options.seed ?? Date.now());
  const state = newState(rng);
  if (options.cookies !== undefined) state.cookies = options.cookies;

  let shown = state.cookies;
  let zones: Zone[] = [];
  let mouse = { x: -1, y: -1 };
  let hover: Hover = { kind: 'crate', id: shop.crates[0]?.id ?? '' };
  let toast = { text: '', until: 0 };
  let reveal: { result: CrateResult; start: number } | null = null;
  let level = 1;
  let now = 0;

  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const panel = (x: number, y: number, w: number, h: number) => {
    rect(x - 1, y - 1, w + 2, h + 2, P.void);
    rect(x, y, w, h, P.deep);
    rect(x, y, w, 1, P.dusk);
  };
  const say = (text: string) => {
    toast = { text, until: now + 1600 };
  };

  function button(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    enabled: boolean,
    click: () => void,
    price?: number,
  ): void {
    const over = enabled && mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
    rect(x - 1, y - 1, w + 2, h + 4, P.void);
    rect(x, y, w, h, enabled ? (over ? P.aqua : P.cyan) : P.navy);
    rect(x, y + h, w, 2, enabled ? P.cobalt : P.deep);
    const ink = enabled ? P.void : P.slate;
    const ty = y + Math.floor((h - 7) / 2);
    if (price === undefined) {
      drawTextCentered(ctx, label, x + w / 2, ty, ink);
    } else {
      const text = `${label} ${price}`;
      const left = Math.round(x + (w - textWidth(text) - 11) / 2);
      drawText(ctx, text, left, ty, ink);
      drawSprite(ctx, COOKIE, left + textWidth(text) + 3, ty - 1);
    }
    const short = price === undefined ? 0 : price - state.cookies;
    const refuse = () => say(short > 0 ? `YOU NEED ${short} MORE COOKIES` : 'NOT ENOUGH COOKIES');
    zones.push({ x, y, w, h, click: enabled ? click : refuse });
  }

  function section(x: number, y: number, w: number, h: number, title: string, note: string, color: string): void {
    panel(x, y, w, h);
    rect(x, y, w, 18, P.night);
    rect(x, y + 18, w, 1, color);
    drawText(ctx, title, x + 6, y + 2, color, 2, P.void);
    drawText(ctx, note, x + 14 + textWidth(title, 2), y + 6, P.steel);
  }

  function open(crateId: string): void {
    const result = openCrate(state, crateId, rng);
    if (!result) {
      say('NOT ENOUGH COOKIES');
      return;
    }
    const staged = ALL_CARDS.find((c) => c.id === options.demo?.show);
    if (staged) {
      result.card = staged;
      result.reel[REEL_WIN] = staged;
    }
    reveal = { result, start: now };
  }

  function drawTopBar(): void {
    rect(0, 0, W, 26, P.void);
    rect(0, 26, W, 1, P.plum);
    drawText(ctx, 'SHOP', 10, 6, P.pink, 2, P.plum);
    drawText(ctx, `YOU BEAT LEVEL ${level}`, 72, 10, P.steel);
    button(232, 6, 140, 14, 'DEV: WIN A LEVEL', true, () => {
      state.cookies += levelReward(1, 1, 1, 1);
      level += 1;
      restock(state, rng);
    });
    const amount = `${shown}`;
    const left = W - 10 - textWidth(amount, 2);
    drawText(ctx, amount, left, 6, P.mist, 2, P.plum);
    drawSprite(ctx, COOKIE, left - 22, 5, 2);
    drawText(ctx, 'COOKIES', left - 28 - textWidth('COOKIES'), 10, P.steel);
  }

  function drawMarket(): void {
    section(8, 31, 328, 172, 'MARKET', 'BUY A CARD YOU CAN SEE', P.aqua);
    const cost = shop.market.reroll.cost;
    button(248, 33, 84, 12, 'REROLL', state.cookies >= cost, () => reroll(state, rng), cost);
    state.shelf.forEach((card, i) => {
      const x = 14 + i * (CARD_W + 8);
      const y = 53;
      if (!card) {
        rect(x, y, CARD_W, CARD_H, P.night);
        drawTextCentered(ctx, 'SOLD', x + CARD_W / 2, y + 54, P.slate, 2);
        return;
      }
      const over = mouse.x >= x && mouse.x < x + CARD_W && mouse.y >= y && mouse.y < y + CARD_H;
      drawCard(ctx, card, x, over ? y - 2 : y, { t: now });
      zones.push({ x, y, w: CARD_W, h: CARD_H, hover: { kind: 'card', card } });
      const price = marketPrice(card) ?? 0;
      const buy = () => {
        const gain = buyFromShelf(state, i);
        if (gain) say(gain.starUp ? `${gain.card.name} STAR UP!` : `BOUGHT ${gain.card.name}`);
      };
      button(x + 8, y + CARD_H + 4, CARD_W - 16, 15, 'BUY', state.cookies >= price, buy, price);
    });
  }

  function rareChance(crate: (typeof shop.crates)[number]): number {
    const odds: Readonly<Record<string, number>> = crate.odds;
    const total = shop.crateOnlyRarities.reduce((sum, r) => sum + (odds[r] ?? 0), 0);
    return Math.round(total * 10) / 10;
  }

  function drawCrates(): void {
    section(8, 208, 624, 100, 'CRATES', 'GAMBLE: THE RAREST CARDS ARE ONLY IN CRATES', P.pink);
    shop.crates.forEach((crate, i) => {
      const x = 14 + i * 154;
      const y = 230;
      const selected = hover.kind === 'crate' && hover.id === crate.id;
      rect(x, y, 148, 74, selected ? P.dusk : P.night);
      if (selected) rect(x, y, 148, 1, P.pink);
      const sprite = CRATE_SPRITES[crate.id];
      const bob = Math.round(Math.sin(now / 400 + i));
      if (sprite) drawSprite(ctx, sprite, x + 3, y + 6 + bob);
      wrap(crate.name.toUpperCase(), 90).forEach((line, n) => {
        drawText(ctx, line, x + 54, y + 5 + n * 9, P.mist);
      });
      drawText(ctx, `RARE CARDS ${rareChance(crate)}%`, x + 54, y + 28, P.pink);
      drawText(ctx, 'POINT FOR ODDS', x + 54, y + 39, P.slate);
      zones.push({ x, y, w: 148, h: 74, hover: { kind: 'crate', id: crate.id } });
      button(x + 54, y + 54, 90, 14, 'OPEN', state.cookies >= crate.price, () => open(crate.id), crate.price);
    });
  }

  function drawOdds(x: number, y: number, crateId: string): void {
    const crate = shop.crates.find((c) => c.id === crateId);
    if (!crate) return;
    const odds: Readonly<Record<string, number>> = crate.odds;
    drawText(ctx, crate.name.toUpperCase(), x, y, P.pink);
    drawText(ctx, `${crate.price} COOKIES`, x + 276 - textWidth(`${crate.price} COOKIES`), y, P.mist);
    drawText(ctx, 'ODDS', x, y + 14, P.slate);
    ORDERED.forEach((r, i) => {
      const ry = y + 28 + i * 12;
      const pct = odds[r.id] ?? 0;
      rect(x, ry, 7, 7, pct > 0 ? r.color : P.navy);
      drawText(ctx, r.name.toUpperCase(), x + 12, ry, pct > 0 ? r.light : P.slate);
      const label = pct > 0 ? `${pct}%` : '-';
      drawText(ctx, label, x + 276 - textWidth(label), ry, pct > 0 ? P.mist : P.slate);
      rect(x + 104, ry + 2, Math.round(pct * 1.1), 3, r.color);
    });
    const { opensWithoutHit } = shop.unboxing.pity;
    const left = Math.max(0, opensWithoutHit - state.pity);
    const pity =
      left === 0 ? 'PITY READY: NEXT PULL IS TARGETED OR BETTER' : `PITY: TARGETED OR BETTER IN ${left} OPENS`;
    drawText(ctx, pity, x, y + 106, left === 0 ? P.pink : P.steel);
  }

  function drawCardDetail(x: number, y: number, card: Card): void {
    const r = rarityOf(card);
    drawText(ctx, card.name.toUpperCase(), x, y, P.mist);
    const aka = card.aka[0];
    if (aka) drawText(ctx, `AKA ${aka.toUpperCase()}`.slice(0, 46), x, y + 11, P.slate);
    drawText(ctx, `${r.name} ${card.family} - ${card.damageType}`.toUpperCase(), x, y + 24, r.light);
    drawText(ctx, card.ability.name.toUpperCase(), x, y + 38, P.pink);
    let line = y + 49;
    for (const text of wrap(card.ability.text.toUpperCase(), 276).slice(0, 4)) {
      drawText(ctx, text, x, line, P.ice);
      line += 10;
    }
    line += 4;
    for (const text of wrap(card.flavor.toUpperCase(), 276)) {
      if (line > y + 134) break;
      drawText(ctx, text, x, line, P.steel);
      line += 10;
    }
  }

  function drawDetail(): void {
    const note = 'POINT AT A CARD OR CRATE';
    if (hover.kind === 'card') {
      section(344, 31, 288, 172, 'CARD INFO', note, P.lilac);
      drawCardDetail(350, 56, hover.card);
    } else {
      section(344, 31, 288, 172, 'CRATE ODDS', note, P.pink);
      drawOdds(350, 56, hover.id);
    }
  }

  function drawCollection(): void {
    const owned = ALL_CARDS.filter((c) => state.owned[c.id]).sort(
      (a, b) => (rankOf.get(b.rarity) ?? 0) - (rankOf.get(a.rarity) ?? 0),
    );
    const total = Object.values(state.owned).reduce((sum, o) => sum + o.count, 0);
    drawText(ctx, 'YOUR', 10, 316, P.aqua);
    drawText(ctx, 'CARDS', 10, 326, P.aqua);
    drawText(ctx, `${total}`, 10, 338, P.mist, 2, P.plum);
    owned.slice(0, 18).forEach((card, i) => {
      const x = 56 + i * (MINI_W + 4);
      const have = state.owned[card.id];
      drawMiniCard(ctx, card, x, 314, { t: now, foil: have?.foil ?? false });
      const stars = starsFor(have?.count ?? 1);
      if (stars > 1) drawTextCentered(ctx, '*'.repeat(stars), x + MINI_W / 2, 352, P.pink);
      zones.push({ x, y: 314, w: MINI_W, h: 38, hover: { kind: 'card', card } });
    });
    if (!owned.length) drawText(ctx, 'NOTHING YET. BUY A CARD OR OPEN A CRATE.', 56, 330, P.slate);
  }

  function drawToast(): void {
    if (now > toast.until) return;
    const w = textWidth(toast.text) + 16;
    rect(W / 2 - w / 2 - 1, 170, w + 2, 17, P.void);
    rect(W / 2 - w / 2, 171, w, 15, P.magenta);
    drawTextCentered(ctx, toast.text, W / 2, 175, P.void);
  }

  function drawReel(result: CrateResult, t: number): void {
    const p = Math.min(1, Math.max(0, t / REEL_MS));
    const eased = 1 - (1 - p) ** 4;
    const position = eased * REEL_WIN * REEL_STEP;
    panel(120, 152, 400, 50);
    ctx.save();
    ctx.beginPath();
    ctx.rect(120, 152, 400, 50);
    ctx.clip();
    result.reel.forEach((card, i) => {
      const x = Math.round(W / 2 - MINI_W / 2 + i * REEL_STEP - position);
      if (x > 90 && x < 530) drawMiniCard(ctx, card, x, 158, { t: now });
    });
    ctx.restore();
    rect(W / 2 - 1, 148, 2, 58, P.pink);
  }

  function drawBurst(t: number, color: string): void {
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const reach = 30 + (t / 4) * (0.6 + (i % 3) * 0.3);
      if (reach > 330) continue;
      rect(
        Math.round(W / 2 + Math.cos(angle) * reach),
        Math.round(170 + Math.sin(angle) * reach * 0.6),
        3,
        3,
        i % 2 ? color : P.mist,
      );
    }
  }

  function drawResult(result: CrateResult, t: number): void {
    const r = rarityOf(result.card);
    const big = isCrateOnly(result.card.rarity);
    if (big) drawBurst(t, r.light);
    const pop = t < POP_MS ? 1.15 - 0.15 * (t / POP_MS) : 1;
    ctx.save();
    ctx.translate(W / 2, 170);
    ctx.scale(pop, pop);
    drawCard(ctx, result.card, -CARD_W / 2, -CARD_H / 2, { t: now, foil: result.foil, stars: result.stars });
    ctx.restore();
    drawTextCentered(ctx, r.name.toUpperCase(), W / 2, 78, r.light, 2, P.void);
    let line = 'NEW CARD!';
    if (result.starUp) line = `DUPLICATE: STAR LEVEL ${result.stars}!`;
    else if (!result.isNew) line = 'DUPLICATE: +1 SHARD';
    if (result.foil) line = `FESTIVE FOIL! ${line}`;
    drawTextCentered(ctx, line, W / 2, 242, P.mist);
    if (result.pity) drawTextCentered(ctx, 'PITY TIMER PAID OUT', W / 2, 254, P.pink);
    drawTextCentered(ctx, 'CLICK TO CONTINUE', W / 2, 270, P.slate);
    if (big) {
      const banner = `PLAYER 1 UNBOXED ${result.card.name.toUpperCase()}!`;
      rect(0, 30, W, 26, P.void);
      rect(0, 32, W, 22, r.color);
      drawTextCentered(ctx, banner, W / 2, 36, P.void, 2);
    }
    if (t < FLASH_MS) {
      ctx.globalAlpha = 0.6 * (1 - t / FLASH_MS);
      rect(0, 0, W, H, r.color);
      ctx.globalAlpha = 1;
    }
  }

  function drawReveal(): void {
    if (!reveal) return;
    const { result } = reveal;
    const t = now - reveal.start;
    const resultAt = SHAKE_MS + REEL_MS;
    ctx.globalAlpha = 0.86;
    rect(0, 0, W, H, P.void);
    ctx.globalAlpha = 1;
    ctx.save();
    const bigShake = isCrateOnly(result.card.rarity) && t >= resultAt && t < resultAt + BIG_SHAKE_MS;
    if (bigShake) ctx.translate(Math.round(Math.random() * 8 - 4), Math.round(Math.random() * 8 - 4));
    if (t < resultAt) {
      const sprite = CRATE_SPRITES[result.crate.id];
      const shake = t < SHAKE_MS ? Math.round(Math.sin(t / 18) * 2) : 0;
      if (sprite) drawSprite(ctx, sprite, W / 2 - 48 + shake, 44, 2);
      drawTextCentered(ctx, result.crate.name.toUpperCase(), W / 2, 30, P.mist);
      if (t >= SHAKE_MS) drawReel(result, t - SHAKE_MS);
      drawTextCentered(ctx, 'CLICK TO SKIP', W / 2, 216, P.slate);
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
          if (now - reveal.start < resultAt) reveal.start = now - resultAt;
          else reveal = null;
        },
      },
    ];
  }

  function frame(time: number): void {
    now = options.demo && reveal ? reveal.start + options.demo.at : time;
    zones = [];
    const step = Math.max(1, Math.ceil(Math.abs(state.cookies - shown) / 8));
    shown += Math.sign(state.cookies - shown) * Math.min(step, Math.abs(state.cookies - shown));

    rect(0, 0, W, H, P.night);
    for (let y = 28; y < H; y += 4) rect(0, y, W, 1, P.void);
    drawTopBar();
    drawMarket();
    drawDetail();
    drawCrates();
    drawCollection();
    drawToast();
    drawReveal();

    const under = [...zones]
      .reverse()
      .find((z) => z.hover && mouse.x >= z.x && mouse.x < z.x + z.w && mouse.y >= z.y && mouse.y < z.y + z.h);
    if (under?.hover) hover = under.hover;

    out.imageSmoothingEnabled = false;
    out.drawImage(art, 0, 0, W * scale, H * scale);
    requestAnimationFrame(frame);
  }

  const toArt = (e: MouseEvent) => {
    const box = screen.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H };
  };
  screen.addEventListener('mousemove', (e) => {
    mouse = toArt(e);
  });
  screen.addEventListener('click', (e) => {
    const at = toArt(e);
    const hit = [...zones]
      .reverse()
      .find((z) => z.click && at.x >= z.x && at.x < z.x + z.w && at.y >= z.y && at.y < z.y + z.h);
    hit?.click?.();
  });

  if (options.demo) {
    state.cookies = Math.max(state.cookies, 5000);
    shown = state.cookies;
    open(options.demo.open);
  }
  requestAnimationFrame(frame);
}
