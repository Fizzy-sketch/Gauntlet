// The merchant ship on the world map: the way into the shop from the map (DESIGN.md, D-58). Owner: Cameron (aqua).
// The run draws it over the map and opens the shop when the player clicks it.
// It is a cargo freighter in the colors of the map (design/tokens.json), so it sits in Tony's picture.
import tokens from '../../design/tokens.json';
import { drawSpriteAt } from '../cards/card-cache';
import { drawText, textWidth } from '../cards/pixel-font';
import { COOKIE, flat, Pen, type Sprite, tone } from '../cards/sprites';
import { MERCHANT_FIGURE } from './merchant-sprites';

const C = tokens.colors;

// The ship's berth, in dp of the 640 by 360 screen: the open water of the bay at the bottom of the map, between the shore of level 1 and the small island. The
// city's landmass now covers the open ocean in the bottom right where it sailed before.
export const MERCHANT_SHIP = { x: 186, y: 269, w: 60, h: 36 } as const;
// The ship rides at anchor in that berth. The loop is off until its route through the map is drawn.
export const SHIP_LOOP = { rx: 0, ry: 0 } as const;
const LAP_MS = 36000;
const LABEL = 'SHOP';
const DECK = { x: 24, y: 24 } as const;
const HOP_MS = 260;
const MAST = { x: 10, top: 1 } as const;
const SIGN = { x: 45, y: 4 } as const;
const WINDOWS = [
  [7, 12],
  [11, 12],
  [7, 16],
  [11, 16],
] as const;

const SHIP: Sprite = (() => {
  const p = new Pen(MERCHANT_SHIP.w, MERCHANT_SHIP.h);
  const hull = tone(C['surface-raised'], C.surface, C.ink);
  p.box(4, 23, 48, 8, C.surface);
  p.tri(52, 23, 59, 23, 52, 31, hull);
  p.tri(4, 23, 0, 23, 4, 29, hull);
  p.box(4, 9, 12, 14, C['surface-raised']);
  p.box(3, 8, 14, 2, C.line);
  p.box(MAST.x, MAST.top + 2, 1, 6, C.line);
  p.box(SIGN.x + 5, SIGN.y + 11, 1, 8, C.line);
  p.box(SIGN.x, SIGN.y, 11, 11, C.ink);
  const crates = [
    [18, 18, C.field['plum-light']],
    [27, 18, C.field['teal-dark']],
    [36, 18, C.field['rust-light']],
    [18, 13, C.field['indigo-light']],
    [27, 13, C.field['moss-light']],
  ] as const;
  for (const [x, y, color] of crates) p.box(x, y, 8, 5, color);
  p.outline(C.ink);
  p.box(0, 23, 59, 1, C['surface-raised']);
  p.box(3, 28, 52, 2, C.field['rust-light']);
  p.box(4, 30, 49, 1, C.field['wine-dark']);
  for (const [x, y] of crates) {
    p.box(x, y, 8, 1, C['text-muted']);
    p.box(x + 2, y + 1, 1, 4, C.ink);
    p.box(x + 5, y + 1, 1, 4, C.ink);
  }
  p.box(5, 10, 10, 1, C.text);
  p.box(20, 25, 2, 2, C.ink);
  p.box(30, 25, 2, 2, C.ink);
  p.box(40, 25, 2, 2, C.ink);
  p.tri(54, 24, 57, 24, 54, 27, flat(C['text-muted']));
  return p.done();
})();

let at: { x: number; y: number } = { x: MERCHANT_SHIP.x, y: MERCHANT_SHIP.y };

/** Where the ship is at a moment, and whether it is sailing left. */
export function shipAt(timeMs: number): { x: number; y: number; left: boolean } {
  const turn = (timeMs / LAP_MS) * Math.PI * 2;
  return {
    x: Math.round(MERCHANT_SHIP.x + Math.cos(turn) * SHIP_LOOP.rx),
    y: Math.round(MERCHANT_SHIP.y + Math.sin(turn) * SHIP_LOOP.ry),
    left: SHIP_LOOP.rx > 0 && Math.sin(turn) > 0,
  };
}

/** The middle of the ship where it was last drawn: where a wipe closes into the shop and opens out of it. */
export function merchantShipSpot(): { x: number; y: number } {
  return { x: at.x + MERCHANT_SHIP.w / 2, y: at.y + MERCHANT_SHIP.h / 2 };
}

/** True when (x, y) is on the ship where it was last drawn. */
export function overMerchantShip(x: number, y: number): boolean {
  const { w, h } = MERCHANT_SHIP;
  return x >= at.x && x < at.x + w && y >= at.y && y < at.y + h;
}

/** Draws the ship on the map. It sails its loop, rocks on the water, its lights blink, and it shows its name under the pointer. */
export function drawMerchantShip(ctx: CanvasRenderingContext2D, timeMs: number, hovered: boolean): void {
  const { w, h } = MERCHANT_SHIP;
  const ship = shipAt(timeMs);
  at = { x: ship.x, y: ship.y };
  const { x, y } = ship;
  const rock = Math.round(Math.sin(timeMs / 700));
  const top = y + rock;
  const stern = ship.left ? x + w : x;
  const back = ship.left ? 1 : -1;
  for (let i = 0; i < 4; i++) {
    const spread = i * 2 + Math.round(Math.sin(timeMs / 300 + i));
    ctx.fillStyle = i % 2 ? C.shield.deep : C.field['indigo-light'];
    ctx.fillRect(stern + back * (2 + i * 5) - (back < 0 ? 4 : 0), y + h - 4 - spread, 4, 1);
    ctx.fillRect(stern + back * (2 + i * 5) - (back < 0 ? 4 : 0), y + h - 2 + Math.floor(spread / 2), 4, 1);
  }
  for (let i = 0; i < 5; i++) {
    const drift = Math.round(Math.sin(timeMs / 900 + i * 1.7) * 2);
    ctx.fillStyle = i % 2 ? C.shield.deep : C.field['indigo-light'];
    ctx.fillRect(x - 4 + i * 13 + drift, y + h - 3 + (i % 2), 9, 1);
  }
  // The sprites are bitmaps made once for the size of the frame; the rock and the hop only move them.
  const pixel = Math.abs(ctx.getTransform().a);
  ctx.save();
  if (ship.left) {
    ctx.translate(2 * x + w, 0);
    ctx.scale(-1, 1);
  }
  drawSpriteAt(ctx, SHIP, x, top, 1, pixel);
  const hop = hovered && Math.floor(timeMs / HOP_MS) % 2 ? 1 : 0;
  drawSpriteAt(ctx, MERCHANT_FIGURE, x + DECK.x, top + DECK.y - MERCHANT_FIGURE.h - hop, 1, pixel);
  const lit = Math.floor(timeMs / 400);
  WINDOWS.forEach(([wx, wy], i) => {
    ctx.fillStyle = (lit + i * 3) % 7 === 0 ? C.line : C.warning.light;
    ctx.fillRect(x + wx, top + wy, 2, 2);
  });
  ctx.fillStyle = Math.floor(timeMs / 600) % 2 ? C.energy.base : C.energy.deep;
  ctx.fillRect(x + MAST.x - 1, top + MAST.top, 3, 2);
  ctx.fillStyle = hovered || Math.floor(timeMs / 500) % 2 ? C.status.light : C.status.base;
  ctx.fillRect(x + SIGN.x, top + SIGN.y, 11, 1);
  ctx.fillRect(x + SIGN.x, top + SIGN.y + 10, 11, 1);
  ctx.fillRect(x + SIGN.x, top + SIGN.y, 1, 11);
  ctx.fillRect(x + SIGN.x + 10, top + SIGN.y, 1, 11);
  ctx.restore();
  const signX = ship.left ? x + w - SIGN.x - 11 : x + SIGN.x;
  drawSpriteAt(ctx, COOKIE, signX + 1, top + SIGN.y + 1, 1, pixel);
  if (!hovered) return;
  const wide = textWidth(LABEL) + 8;
  const left = ship.left ? x - wide - 3 : x + w + 3;
  const labelTop = y + 10;
  ctx.fillStyle = C.ink;
  ctx.fillRect(left, labelTop, wide, 12);
  ctx.fillStyle = C.currency.base;
  ctx.fillRect(left, labelTop, wide, 1);
  ctx.fillRect(left, labelTop + 11, wide, 1);
  drawText(ctx, LABEL, left + 4, labelTop + 3, C.currency.base);
}
