// Card rendering: big inspect card and mini card. Owner: Cameron (aqua).
// Everything is drawn in whole "art pixels"; the screen scales the canvas up by a whole number.
import cardsFile from './cards.json';
import rules from './card-rules.json';
import { HOLO, P, TYPE_COLORS } from './palette';
import { drawText, drawTextCentered, textWidth, wrap } from './pixel-font';
import { SANTA_HAT, drawSprite, drawSpriteHalf, spriteFor } from './sprites';

export type Card = (typeof cardsFile.cards)[number];
export type Rarity = (typeof rules.rarities)[number];

export const CARD_W = 70;
export const CARD_H = 98;
export const MINI_W = 28;
export const MINI_H = 38;

export interface CardLook {
  /** Time in ms, for holo frames and the foil shine. */
  t?: number;
  foil?: boolean;
  /** Star level from duplicate shards (1 to 3). */
  stars?: number;
}

const rarityById = new Map(rules.rarities.map((r) => [r.id, r]));
const specialtyById = new Map(rules.specialties.map((s) => [s.id, s]));

export function rarityOf(card: Card): Rarity {
  const r = rarityById.get(card.rarity);
  if (!r) throw new Error(`Unknown rarity ${card.rarity}`);
  return r;
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** A rectangle with its four corner pixels cut off. */
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  rect(ctx, x + 1, y, w - 2, h, color);
  rect(ctx, x, y + 1, w, h - 2, color);
}

/** Frame color for row `row` of the card: flat for most rarities, a moving holo band for Zero-Day. */
function frameColor(r: Rarity, row: number, t: number): string {
  if (!('holo' in r)) return r.color;
  return HOLO[(Math.floor(t / 110) + Math.floor(row / 5)) % HOLO.length] ?? r.color;
}

function drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: Rarity, t: number, edge: number): void {
  rounded(ctx, x, y, w, h, P.void);
  for (let row = 1; row < h - 1; row++) rect(ctx, x + 1, y + row, w - 2, 1, frameColor(r, row, t));
  rect(ctx, x + 2, y + 1, w - 4, 1, r.light); // lit top edge
  rect(ctx, x + 1, y + 2, 1, h - 4, r.light); // lit left edge
  rect(ctx, x + 2, y + h - 2, w - 4, 1, r.dark); // shaded bottom edge
  rect(ctx, x + w - 2, y + 2, 1, h - 4, r.dark); // shaded right edge
  rounded(ctx, x + edge, y + edge, w - edge * 2, h - edge * 2, P.void);
}

function scanlines(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.globalAlpha = 0.35;
  for (let yy = 0; yy < h; yy += 2) rect(ctx, x, y + yy, w, 1, P.dusk);
  ctx.globalAlpha = 1;
}

/** Neon perspective grid behind the sprite, tinted by damage type. */
function artWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tint: string): void {
  rect(ctx, x, y, w, h, P.night);
  const horizon = y + Math.floor(h * 0.55);
  ctx.globalAlpha = 0.22;
  rect(ctx, x, horizon, w, y + h - horizon, tint);
  ctx.globalAlpha = 0.55;
  for (let gy = horizon, step = 2; gy < y + h; gy += step, step++) rect(ctx, x, gy, w, 1, tint);
  const cx = x + w / 2;
  for (let i = -4; i <= 4; i++) {
    for (let gy = horizon; gy < y + h; gy++) {
      const gx = Math.round(cx + i * (gy - horizon + 2) * 0.9);
      if (gx >= x && gx < x + w) rect(ctx, gx, gy, 1, 1, tint);
    }
  }
  ctx.globalAlpha = 1;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  rect(ctx, x + 2, y, 1, 5, color);
  rect(ctx, x, y + 2, 5, 1, color);
  rect(ctx, x + 1, y + 1, 3, 3, color);
}

function foilShine(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number): void {
  const travel = w + h;
  const pos = ((t / 12) % (travel + 40)) - 20;
  ctx.globalAlpha = 0.3;
  for (let row = 0; row < h; row++) {
    const sx = Math.round(pos - row * 0.6);
    const x0 = Math.max(x, x + sx);
    const x1 = Math.min(x + w, x + sx + 6);
    if (x1 > x0) rect(ctx, x0, y + row, x1 - x0, 1, P.mist);
  }
  ctx.globalAlpha = 1;
}

function damageText(card: Card): string {
  return card.turns > 1 ? `${card.damage}×${card.turns}` : `${card.damage}`;
}

/** Diamond gem centred on (cx, cy) with a short label: cost or damage. */
function gem(ctx: CanvasRenderingContext2D, cx: number, cy: number, label: string, top: string, bottom: string): void {
  const R = 6;
  const e = label.length > 1 ? 2 : 0; // widen the gem for two digits
  for (let dy = -R; dy <= R; dy++) {
    const half = R - Math.abs(dy) + e;
    rect(ctx, cx - half - 1, cy + dy, half * 2 + 3, 1, P.void);
  }
  for (let dy = -R + 1; dy <= R - 1; dy++) {
    const half = R - 1 - Math.abs(dy) + e;
    rect(ctx, cx - half, cy + dy, half * 2 + 1, 1, dy < 0 ? top : bottom);
  }
  drawTextCentered(ctx, label, cx + 1, cy - 2, P.void);
}

/** Draws the full-size card (70x98) with its top-left at (x, y). */
export function drawCard(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, look: CardLook = {}): void {
  const t = look.t ?? 0;
  const r = rarityOf(card);
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };

  drawFrame(ctx, x, y, CARD_W, CARD_H, r, t, 3);
  rect(ctx, x + 4, y + 4, CARD_W - 8, CARD_H - 8, P.deep);
  scanlines(ctx, x + 4, y + 4, CARD_W - 8, CARD_H - 8);

  // Name plate: one or two lines, kept clear of the two corner gems
  rect(ctx, x + 6, y + 6, 58, 15, P.night);
  const lines = wrap(card.name.toUpperCase(), 44);
  const nameY = lines.length > 1 ? y + 8 : y + 11;
  lines.slice(0, 2).forEach((line, i) => drawTextCentered(ctx, line, x + 36, nameY + i * 6, P.mist, 1, P.void));

  // Art window with family tag, stars and sprite
  const ax = x + 6;
  const ay = y + 23;
  rect(ctx, ax - 1, ay - 1, 60, 42, P.void);
  artWindow(ctx, ax, ay, 58, 40, type.fill);
  const sprite = spriteFor(card.id);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ax, ay, 58, 40);
  ctx.clip();
  drawSprite(ctx, sprite, ax + 5, ay);
  if (look.foil) drawSprite(ctx, SANTA_HAT, ax + 5 + sprite.hat.x, ay + sprite.hat.y);
  ctx.restore();
  const tag = card.family;
  rect(ctx, ax + 58 - textWidth(tag) - 3, ay, textWidth(tag) + 3, 7, P.void);
  drawText(ctx, tag, ax + 58 - textWidth(tag) - 1, ay + 1, P.lilac);
  const stars = Math.min(look.stars ?? 1, 3);
  if (stars > 1) for (let s = 0; s < stars; s++) star(ctx, ax + 2 + s * 6, ay + 2, P.pink);

  // Type chip (bottom-left of the art) and turns chip (bottom-right) for damage over time
  const typeLabel = card.damageType.toUpperCase();
  rounded(ctx, ax, ay + 33, textWidth(typeLabel) + 6, 7, type.fill);
  drawText(ctx, typeLabel, ax + 3, ay + 34, type.text);
  if (card.turns > 1) {
    const turns = `×${card.turns}`;
    rounded(ctx, ax + 58 - textWidth(turns) - 6, ay + 33, textWidth(turns) + 6, 7, P.pink);
    drawText(ctx, turns, ax + 58 - textWidth(turns) - 3, ay + 34, P.void);
  }

  // Specialty chip
  const spec = (specialtyById.get(card.specialty)?.name ?? card.specialty).toUpperCase();
  const sw = textWidth(spec) + 6;
  rounded(ctx, x + 35 - Math.floor(sw / 2), y + 65, sw, 7, P.plum);
  drawTextCentered(ctx, spec, x + 35, y + 66, P.lilac);

  // Ability name
  wrap(card.ability.name.toUpperCase(), 56)
    .slice(0, 2)
    .forEach((line, i) => drawTextCentered(ctx, line, x + 35, y + 73 + i * 6, P.ice));

  // Bottom bar: rarity name
  rect(ctx, x + 6, y + 86, 58, 8, P.night);
  drawTextCentered(ctx, r.name.toUpperCase(), x + 35, y + 87, r.light);

  // Corner gems: cost (cyan, left) and damage (pink, right)
  gem(ctx, x + 7, y + 6, `${card.cost}`, P.aqua, P.cyan);
  gem(ctx, x + 63, y + 6, `${card.damage}`, P.pink, P.orchid);
  if (look.foil) foilShine(ctx, x + 4, y + 4, CARD_W - 8, CARD_H - 8, t);
}

/** Draws the mini card (28x38) used in the reel and the hand fan. */
export function drawMiniCard(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, look: CardLook = {}): void {
  const t = look.t ?? 0;
  const r = rarityOf(card);
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };
  drawFrame(ctx, x, y, MINI_W, MINI_H, r, t, 2);
  rect(ctx, x + 3, y + 3, MINI_W - 6, MINI_H - 6, P.deep);
  artWindow(ctx, x + 3, y + 3, MINI_W - 6, 21, type.fill);
  drawSpriteHalf(ctx, spriteFor(card.id), x + 4, y + 5);
  rect(ctx, x + 3, y + 24, MINI_W - 6, 1, type.fill);
  const dmg = damageText(card);
  drawTextCentered(ctx, dmg, x + 14, y + 28, P.pink, 1, P.void);
  rect(ctx, x + 2, y + 2, 7, 7, P.void);
  drawText(ctx, `${card.cost}`, x + 4, y + 3, P.cyan);
  if (look.foil) foilShine(ctx, x + 3, y + 3, MINI_W - 6, MINI_H - 6, t);
}

export const ALL_CARDS: readonly Card[] = cardsFile.cards;
