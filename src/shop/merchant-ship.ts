// The merchant ship on the world map: the way into the shop from the map (DESIGN.md, D-58). Owner: Cameron (aqua).
// The run draws it over the map and opens the shop when the player clicks it.
import { P } from '../cards/palette';
import { drawText, textWidth } from '../cards/pixel-font';
import { COOKIE, drawSprite, flat, Pen, type Sprite, tone } from '../cards/sprites';

// Where the ship sits, in dp of the 640 by 360 screen: the open water in the bottom right of the map.
export const MERCHANT_SHIP = { x: 476, y: 262, w: 44, h: 40 } as const;
const LABEL = 'SHOP';

const SHIP: Sprite = (() => {
  const p = new Pen(MERCHANT_SHIP.w, MERCHANT_SHIP.h);
  const wood = tone(P.orange, P.rust, P.crimson);
  const sail = tone(P.mist, P.lilac, P.lavender);
  p.box(21, 3, 2, 26, P.amber);
  p.tri(23, 5, 23, 22, 38, 22, sail);
  p.tri(20, 8, 20, 22, 8, 22, sail);
  p.tri(23, 1, 23, 5, 31, 3, flat(P.pink));
  p.tri(2, 26, 42, 26, 36, 36, wood);
  p.tri(2, 26, 8, 36, 36, 36, wood);
  p.box(4, 25, 36, 2, P.peach);
  p.box(31, 19, 7, 7, P.rust);
  p.box(30, 18, 9, 2, P.peach);
  p.outline();
  p.box(33, 21, 3, 3, P.lemon);
  for (const x of [10, 16, 22]) p.box(x, 29, 3, 3, P.navy);
  p.line(8, 33, 35, 33, P.crimson);
  return p.done();
})();

export function overMerchantShip(x: number, y: number): boolean {
  const { x: left, y: top, w, h } = MERCHANT_SHIP;
  return x >= left && x < left + w && y >= top && y < top + h;
}

/** Draws the ship on the map. It rocks on the water, and shows its name while the pointer is on it. */
export function drawMerchantShip(ctx: CanvasRenderingContext2D, timeMs: number, hovered: boolean): void {
  const { x, y, w, h } = MERCHANT_SHIP;
  const rock = Math.round(Math.sin(timeMs / 600));
  for (let i = 0; i < 4; i++) {
    const drift = Math.round(Math.sin(timeMs / 900 + i * 1.7) * 2);
    ctx.fillStyle = i % 2 ? P.steel : P.ice;
    ctx.fillRect(x + 2 + i * 10 + drift, y + h - 3 + (i % 2), 7, 1);
  }
  drawSprite(ctx, SHIP, x, y + rock, 1);
  drawSprite(ctx, COOKIE, x + 26, y + 11 + rock, 1);
  if (!hovered) return;
  const wide = textWidth(LABEL) + 8;
  const left = Math.round(x + (w - wide) / 2);
  ctx.fillStyle = P.void;
  ctx.fillRect(left, y - 13, wide, 12);
  ctx.fillStyle = P.gold;
  ctx.fillRect(left, y - 13, wide, 1);
  ctx.fillRect(left, y - 2, wide, 1);
  drawText(ctx, LABEL, left + 4, y - 10, P.gold);
}
