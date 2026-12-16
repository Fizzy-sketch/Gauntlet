// Draws cards and sprites from bitmaps rendered once, so screens stay smooth. Owner: Cameron (aqua).
import {
  CARD_H,
  CARD_W,
  type Card,
  type CardLook,
  drawCard,
  drawMiniCard,
  HOLO_STEP_MS,
  MINI_H,
  MINI_W,
  rarityOf,
} from './card-art';
import { portraitFor, sceneFor } from './card-scenes';
import { HOLO } from './palette';
import { drawSprite, type Sprite } from './sprites';

const bitmaps = new Map<string, HTMLCanvasElement>();
const spriteBitmaps = new WeakMap<Sprite, Map<number, HTMLCanvasElement>>();

function render(w: number, h: number, pixel: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * pixel);
  canvas.height = Math.round(h * pixel);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.scale(pixel, pixel);
  draw(ctx);
  return canvas;
}

function holoStep(card: Card, look: CardLook): number {
  return 'holo' in rarityOf(card) ? Math.floor((look.t ?? 0) / HOLO_STEP_MS) % HOLO.length : 0;
}

function cached(
  kind: string,
  card: Card,
  look: CardLook,
  pixel: number,
  w: number,
  h: number,
  draw: typeof drawCard,
): HTMLCanvasElement {
  const step = holoStep(card, look);
  const art = kind === 'card' ? portraitFor(card.id) : portraitFor(card.id, 'mini');
  const scene = `${sceneFor(card.id) ? 's' : ''}${art ? 'p' : ''}`;
  const key = `${kind}|${card.id}|${look.stars ?? 1}|${step}|${pixel}|${scene}`;
  let bitmap = bitmaps.get(key);
  if (!bitmap) {
    bitmap = render(w, h, pixel, (ctx) => draw(ctx, card, 0, 0, { ...look, t: step * HOLO_STEP_MS }));
    bitmaps.set(key, bitmap);
  }
  return bitmap;
}

/**
 * Draws a card `size` times its normal size at (x, y), which may be fractional.
 * `pixel` is how many screen pixels one card pixel covers. Foil cards animate, so they are drawn live.
 */
export function drawCardAt(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  size: number,
  pixel: number,
  look: CardLook = {},
): void {
  if (look.foil) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    drawCard(ctx, card, 0, 0, look);
    ctx.restore();
    return;
  }
  ctx.drawImage(cached('card', card, look, pixel, CARD_W, CARD_H, drawCard), x, y, CARD_W * size, CARD_H * size);
}

export function drawMiniCardAt(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  size: number,
  pixel: number,
  look: CardLook = {},
): void {
  if (look.foil) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    drawMiniCard(ctx, card, 0, 0, look);
    ctx.restore();
    return;
  }
  ctx.drawImage(cached('mini', card, look, pixel, MINI_W, MINI_H, drawMiniCard), x, y, MINI_W * size, MINI_H * size);
}

export function drawSpriteAt(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  size: number,
  pixel: number,
): void {
  const res = sprite.res ?? 1;
  let sizes = spriteBitmaps.get(sprite);
  if (!sizes) {
    sizes = new Map();
    spriteBitmaps.set(sprite, sizes);
  }
  let bitmap = sizes.get(pixel);
  if (!bitmap) {
    bitmap = render(sprite.w / res, sprite.h / res, pixel, (c) => drawSprite(c, sprite, 0, 0));
    sizes.set(pixel, bitmap);
  }
  ctx.drawImage(bitmap, x, y, (sprite.w / res) * size, (sprite.h / res) * size);
}
