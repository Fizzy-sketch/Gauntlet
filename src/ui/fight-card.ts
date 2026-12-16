// The compact card of the fight: the frame, picture and colors of the shop card, with only what a turn needs (DESIGN.md, D-16, D-43). Owner: Cameron (lead).

import { COMPACT_SCREEN, drawCompactCard, rarityOf as frameRarityOf, HOLO_STEP_MS } from '../cards/card-art';
import rules from '../cards/card-rules.json';
import { portraitFor, sceneFor } from '../cards/card-scenes';
import { HOLO, P } from '../cards/palette';
import { drawText as pixelText, textWidth as pixelWidth } from '../cards/pixel-font';
import type { Card, Matchup } from '../combat';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE, type IconName } from './icons';
import { FIGHT_CARD } from './layout';

export interface FightCardState {
  readonly cost: number;
  readonly affordable: boolean;
  readonly matchup: Matchup | null;
  readonly timeMs: number;
  // A status card shows a bolt in place of damage. An attack card that waits on the stage shows its place in the queue.
  readonly status?: boolean;
  readonly order?: number;
  // False where there is no enemy to match, as in the shop: the card shows no matchup mark.
  readonly mark?: boolean;
  // What earlier cards set up for this card: a lower cost, and damage on top of its own. Each shows in gold with an arrow.
  readonly cut?: boolean;
  readonly boost?: number;
  // The enemy locked the damage type of this card for the turn.
  readonly locked?: boolean;
}

const { w: W, h: H } = FIGHT_CARD;
const EDGE = 3;
const MARK = 7;
const MARK_BOX = { w: 12, h: 10 };
const ORDER_BOX = 12;
const ARROW = { w: 5, h: 3 };
const LOCKED_DIM = 0.45;
// Portraits carry half-pixel detail, so the body is kept at twice the card. The marks are whole pixels.
const BODY_PIXEL = 2;
const BODY_CAP = 160;
const OVERLAY_CAP = 200;
const OUTLINE = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

const bodies = new Map<string, HTMLCanvasElement>();
const overlays = new Map<string, HTMLCanvasElement>();

const rarityById = new Map(rules.rarities.map((rarity) => [rarity.id, rarity]));

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function rarityOf(card: Card): (typeof rules.rarities)[number] {
  const rarity = rarityById.get(card.rarity);
  if (!rarity) throw new Error(`Unknown rarity "${card.rarity}" on ${card.id}`);
  return rarity;
}

export const MATCHUP_LABEL: Record<Matchup, string> = {
  weak: 'WEAK: DOUBLE',
  resist: 'RESIST: HALF',
  normal: 'NORMAL',
};
export const MATCHUP_UNKNOWN = 'NOT TRIED';

// The rarity, family and specialty of a card for the details popup: on one line where they fit, on two where they do not.
export function tagLines(card: Card, width: number): readonly string[] {
  const tags = `${card.family} ${card.specialty}`;
  const one = `${rarityOf(card).name} ${tags}`;
  return pixelWidth(one) <= width ? [one] : [rarityOf(card).name, tags];
}

export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, matchup: Matchup | null): void {
  if (matchup === null) {
    pixelText(ctx, '?', x + 1, y, F.muted);
    return;
  }
  if (matchup === 'normal') {
    rect(ctx, x, y + 1, MARK, 2, F.text);
    rect(ctx, x, y + 4, MARK, 2, F.text);
    return;
  }
  for (let row = 0; row < 4; row += 1) {
    const w = matchup === 'weak' ? 1 + 2 * row : MARK - 2 * row;
    rect(ctx, x + (MARK - w) / 2, y + 1 + row, w, 1, matchup === 'weak' ? F.cookies.light : F.muted);
  }
}

function outlinedIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, color: string): void {
  for (const [dx, dy] of OUTLINE) drawIcon(ctx, name, x + dx, y + dy, P.void);
  drawIcon(ctx, name, x, y, color);
}

function outlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string): void {
  for (const [dx, dy] of OUTLINE) pixelText(ctx, text, x + dx, y + dy, P.void);
  pixelText(ctx, text, x, y, color);
}

// A small arrow beside a number that an earlier card changed: down for a lower cost, up for more damage.
function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean): void {
  for (let row = 0; row < ARROW.h; row += 1) {
    const w = up ? 1 + 2 * row : ARROW.w - 2 * row;
    rect(ctx, x + (ARROW.w - w) / 2 - 1, y + row - 1, w + 2, 3, P.void);
  }
  for (let row = 0; row < ARROW.h; row += 1) {
    const w = up ? 1 + 2 * row : ARROW.w - 2 * row;
    rect(ctx, x + (ARROW.w - w) / 2, y + row, w, 1, F.cookies.light);
  }
}

interface Overlay {
  readonly cost: number;
  readonly affordable: boolean;
  readonly cut: boolean;
  readonly status: boolean;
  readonly damage: string;
  readonly boosted: boolean;
  readonly matchup: Matchup | null;
  readonly marked: boolean;
  readonly order: number | undefined;
  readonly locked: boolean;
}

function drawStats(ctx: CanvasRenderingContext2D, shown: Overlay): void {
  const costColor = !shown.affordable ? F.damage.light : shown.cut ? F.cookies.light : F.bandwidth.light;
  const damageX = W - EDGE - 1 - ICON_SIZE - 2 - pixelWidth(shown.damage);
  const costX = EDGE + ICON_SIZE + 2;
  outlinedIcon(ctx, 'bandwidth', EDGE, EDGE, costColor);
  outlinedText(ctx, `${shown.cost}`, costX, EDGE + 3, costColor);
  if (shown.cut) drawArrow(ctx, costX + pixelWidth(`${shown.cost}`) + 2, EDGE + 5, false);
  if (shown.status) {
    outlinedIcon(ctx, 'bolt', W - EDGE - 1 - ICON_SIZE, EDGE, F.cookies.base);
    return;
  }
  outlinedIcon(ctx, 'damage', damageX, EDGE, F.damage.base);
  outlinedText(ctx, shown.damage, damageX + ICON_SIZE + 2, EDGE + 3, shown.boosted ? F.cookies.light : F.damage.light);
  if (shown.boosted) drawArrow(ctx, damageX - ARROW.w - 2, EDGE + 5, true);
}

function drawOverlay(ctx: CanvasRenderingContext2D, shown: Overlay): void {
  const { x: left, y: top, w: screenW, h: screenH } = COMPACT_SCREEN;
  if (shown.marked) {
    rect(ctx, left + screenW - MARK_BOX.w, top + screenH - MARK_BOX.h, MARK_BOX.w, MARK_BOX.h, P.void);
    drawMark(ctx, left + screenW - MARK_BOX.w + 2, top + screenH - MARK_BOX.h + 2, shown.matchup);
  }
  if (shown.order !== undefined) {
    rect(ctx, left, top + screenH - ORDER_BOX, ORDER_BOX, ORDER_BOX, F.damage.base);
    pixelText(ctx, `${shown.order}`, left + 4, top + screenH - ORDER_BOX + 3, P.void);
  }
  if (!shown.affordable || shown.locked) {
    ctx.globalAlpha = LOCKED_DIM;
    rect(ctx, 0, 0, W, H, P.void);
    ctx.globalAlpha = 1;
  }
  drawStats(ctx, shown);
  // A lock of the enemy is on the damage type: the card cannot be played this turn, whatever the Bandwidth.
  if (shown.locked) {
    outlinedIcon(
      ctx,
      'lock',
      left + Math.round((screenW - ICON_SIZE) / 2),
      top + Math.round((screenH - ICON_SIZE) / 2),
      F.warning.light,
    );
  }
}

// A bitmap drawn once and kept under its key. The one used longest ago goes first when the cache is full.
function bitmap(
  cache: Map<string, HTMLCanvasElement>,
  cap: number,
  key: string,
  pixel: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  let canvas = cache.get(key);
  if (canvas) {
    cache.delete(key);
  } else {
    canvas = document.createElement('canvas');
    canvas.width = W * pixel;
    canvas.height = H * pixel;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.imageSmoothingEnabled = false;
    ctx.scale(pixel, pixel);
    draw(ctx);
    const oldest = cache.size >= cap ? cache.keys().next() : null;
    if (oldest && !oldest.done) cache.delete(oldest.value);
  }
  cache.set(key, canvas);
  return canvas;
}

function bodyBitmap(card: Card, timeMs: number): HTMLCanvasElement {
  const step = 'holo' in frameRarityOf(card) ? Math.floor(timeMs / HOLO_STEP_MS) % HOLO.length : 0;
  const images = `${sceneFor(card.id) ? 's' : ''}${portraitFor(card.id, 'small') ? 'p' : ''}`;
  return bitmap(bodies, BODY_CAP, `${card.id}|${step}|${images}`, BODY_PIXEL, (ctx) =>
    drawCompactCard(ctx, card, 0, 0, { t: step * HOLO_STEP_MS }),
  );
}

function overlayBitmap(shown: Overlay): HTMLCanvasElement {
  const key = [
    shown.cost,
    shown.affordable,
    shown.cut,
    shown.status,
    shown.damage,
    shown.boosted,
    shown.matchup,
    shown.marked,
    shown.order,
    shown.locked,
  ].join('|');
  return bitmap(overlays, OVERLAY_CAP, key, 1, (ctx) => drawOverlay(ctx, shown));
}

// The card is two bitmaps: the body, which depends on the card alone, and the marks of the fight over it.
export function drawFightCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  state: FightCardState,
): void {
  const status = state.status === true;
  const boost = state.boost ?? 0;
  // The extra damage is on the first hit only, so a card that repeats keeps its own numbers.
  const damage = card.turns > 1 ? `${card.damage}×${card.turns}` : `${card.damage + boost}`;
  const shown: Overlay = {
    cost: state.cost,
    affordable: state.affordable,
    cut: state.cut === true,
    status,
    damage: status ? '' : damage,
    boosted: !status && boost > 0,
    matchup: status ? null : state.matchup,
    marked: !status && state.mark !== false,
    order: state.order,
    locked: state.locked === true,
  };
  ctx.drawImage(bodyBitmap(card, state.timeMs), x, y, W, H);
  ctx.drawImage(overlayBitmap(shown), x, y, W, H);
}
