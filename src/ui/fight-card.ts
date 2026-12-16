// The compact card of the fight: the frame, picture and colors of the shop card, with only what a turn needs (DESIGN.md, D-16, D-43). Owner: Cameron (lead).

import { COMPACT_SCREEN, drawCompactCard } from '../cards/card-art';
import rules from '../cards/card-rules.json';
import { P } from '../cards/palette';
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
  // What earlier cards set up for this card: a lower cost, and damage on top of its own. Each shows in gold with an arrow.
  readonly cut?: boolean;
  readonly boost?: number;
}

const { w: W, h: H } = FIGHT_CARD;
const EDGE = 3;
const MARK = 7;
const MARK_BOX = { w: 12, h: 10 };
const ORDER_BOX = 12;
const ARROW = { w: 5, h: 3 };
const LOCKED_DIM = 0.45;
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

function drawStats(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, state: FightCardState): void {
  const cut = state.cut === true;
  const boost = state.boost ?? 0;
  const costColor = !state.affordable ? F.damage.light : cut ? F.cookies.light : F.bandwidth.light;
  // The extra damage is on the first hit only, so a card that repeats keeps its own numbers.
  const damage = card.turns > 1 ? `${card.damage}×${card.turns}` : `${card.damage + boost}`;
  const damageX = x + W - EDGE - 1 - ICON_SIZE - 2 - pixelWidth(damage);
  const costX = x + EDGE + ICON_SIZE + 2;
  outlinedIcon(ctx, 'bandwidth', x + EDGE, y + EDGE, costColor);
  outlinedText(ctx, `${state.cost}`, costX, y + EDGE + 3, costColor);
  if (cut) drawArrow(ctx, costX + pixelWidth(`${state.cost}`) + 2, y + EDGE + 5, false);
  if (state.status) {
    outlinedIcon(ctx, 'bolt', x + W - EDGE - 1 - ICON_SIZE, y + EDGE, F.cookies.base);
    return;
  }
  outlinedIcon(ctx, 'damage', damageX, y + EDGE, F.damage.base);
  outlinedText(ctx, damage, damageX + ICON_SIZE + 2, y + EDGE + 3, boost > 0 ? F.cookies.light : F.damage.light);
  if (boost > 0) drawArrow(ctx, damageX - ARROW.w - 2, y + EDGE + 5, true);
}

export function drawFightCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  state: FightCardState,
): void {
  drawCompactCard(ctx, card, x, y, { t: state.timeMs });
  const left = x + COMPACT_SCREEN.x;
  const top = y + COMPACT_SCREEN.y;
  const { w: screenW, h: screenH } = COMPACT_SCREEN;
  if (!state.status) {
    rect(ctx, left + screenW - MARK_BOX.w, top + screenH - MARK_BOX.h, MARK_BOX.w, MARK_BOX.h, P.void);
    drawMark(ctx, left + screenW - MARK_BOX.w + 2, top + screenH - MARK_BOX.h + 2, state.matchup);
  }
  if (state.order !== undefined) {
    rect(ctx, left, top + screenH - ORDER_BOX, ORDER_BOX, ORDER_BOX, F.damage.base);
    pixelText(ctx, `${state.order}`, left + 4, top + screenH - ORDER_BOX + 3, P.void);
  }

  if (!state.affordable) {
    ctx.globalAlpha = LOCKED_DIM;
    rect(ctx, x, y, W, H, P.void);
    ctx.globalAlpha = 1;
  }
  drawStats(ctx, card, x, y, state);
}
