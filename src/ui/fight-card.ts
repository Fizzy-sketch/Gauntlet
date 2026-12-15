// The compact card of the fight: the frame, picture and colors of the shop card, with only what a turn needs (DESIGN.md, D-16, D-43). Owner: Cameron (lead).
import rules from '../cards/card-rules.json';
import { SCENE_H, SCENE_W, sceneFor } from '../cards/card-scenes';
import { HOLO, P, TYPE_COLORS } from '../cards/palette';
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import { drawSprite, drawSpriteOutline, spriteFor } from '../cards/sprites';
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
const INSET = 5;
const INNER_W = W - 2 * INSET;
const ART_H = 38;
const BAND_H = 11;
const FOOT_H = 12;
const LINE = 9;
const NAME_TOP = 58;
const MARK = 7;
const MARK_BOX = { w: 12, h: 10 };
const ORDER_BOX = 12;
const ARROW = { w: 5, h: 3 };
const HOLO_STEP_MS = 110;
const HOLO_BAND = 5;
const LOCKED_DIM = 0.45;
const SPRITE_AT = { x: 13, y: 4 };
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

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  rect(ctx, x + 1, y, w - 2, h, color);
  rect(ctx, x, y + 1, w, h - 2, color);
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

function drawFrame(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, timeMs: number): void {
  const rarity = rarityOf(card);
  rounded(ctx, x, y, W, H, P.void);
  for (let row = 1; row < H - 1; row += 1) {
    const holo = HOLO[(Math.floor(timeMs / HOLO_STEP_MS) + Math.floor(row / HOLO_BAND)) % HOLO.length];
    rect(ctx, x + 1, y + row, W - 2, 1, 'holo' in rarity && holo ? holo : rarity.color);
  }
  rect(ctx, x + 2, y + 1, W - 4, 1, rarity.light);
  rect(ctx, x + 1, y + 2, 1, H - 4, rarity.light);
  rect(ctx, x + 2, y + H - 2, W - 4, 1, rarity.dark);
  rect(ctx, x + W - 2, y + 2, 1, H - 4, rarity.dark);
  rounded(ctx, x + EDGE, y + EDGE, W - 2 * EDGE, H - 2 * EDGE, P.void);
  rect(ctx, x + EDGE + 1, y + EDGE + 1, W - 2 * EDGE - 2, H - 2 * EDGE - 2, P.deep);
}

// The neon grid of the shop card's art window (src/cards/card-art.ts), at the size of this card.
function drawArtWindow(ctx: CanvasRenderingContext2D, x: number, y: number, tint: string): void {
  const horizon = y + Math.floor(ART_H * 0.55);
  const mid = x + INNER_W / 2;
  rect(ctx, x, y, INNER_W, ART_H, P.night);
  ctx.globalAlpha = 0.22;
  rect(ctx, x, horizon, INNER_W, y + ART_H - horizon, tint);
  ctx.globalAlpha = 0.55;
  for (let row = horizon, step = 2; row < y + ART_H; row += step, step += 1) rect(ctx, x, row, INNER_W, 1, tint);
  for (let line = -4; line <= 4; line += 1) {
    for (let row = horizon; row < y + ART_H; row += 1) {
      const at = Math.round(mid + line * (row - horizon + 2) * 0.9);
      if (at >= x && at < x + INNER_W) rect(ctx, at, row, 1, 1, tint);
    }
  }
  ctx.globalAlpha = 0.18;
  for (let row = 0; row < ART_H; row += 2) rect(ctx, x, y + row, INNER_W, 1, P.dusk);
  ctx.globalAlpha = 1;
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
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };
  const left = x + INSET;
  const top = y + INSET;
  const mid = x + W / 2;
  const centered = (text: string, at: number, color: string) =>
    pixelText(ctx, text, Math.round(mid - pixelWidth(text) / 2), at, color);

  drawFrame(ctx, card, x, y, state.timeMs);
  if (!sceneFor(card.id)) drawArtWindow(ctx, left, top, type.fill);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, INNER_W, ART_H);
  ctx.clip();
  // The scene of the cartridge (D-81) is cut to this window with no scaling, so it stays on the pixel grid. The character stands on its floor.
  const scene = sceneFor(card.id);
  if (scene)
    ctx.drawImage(scene, left - Math.floor((SCENE_W - INNER_W) / 2), top - (SCENE_H - ART_H), SCENE_W, SCENE_H);
  const sprite = spriteFor(card.id);
  if (scene) drawSpriteOutline(ctx, sprite, left + SPRITE_AT.x, top + SPRITE_AT.y, P.void, 1);
  drawSprite(ctx, sprite, left + SPRITE_AT.x, top + SPRITE_AT.y);
  ctx.restore();
  if (!state.status) {
    rect(ctx, left + INNER_W - MARK_BOX.w, top + ART_H - MARK_BOX.h, MARK_BOX.w, MARK_BOX.h, P.void);
    drawMark(ctx, left + INNER_W - MARK_BOX.w + 2, top + ART_H - MARK_BOX.h + 2, state.matchup);
  }
  if (state.order !== undefined) {
    rect(ctx, left, top + ART_H - ORDER_BOX, ORDER_BOX, ORDER_BOX, F.damage.base);
    pixelText(ctx, `${state.order}`, left + 4, top + ART_H - ORDER_BOX + 3, P.void);
  }

  rect(ctx, left, top + ART_H + 1, INNER_W, BAND_H, type.fill);
  centered(card.damageType.toUpperCase(), top + ART_H + 3, type.text);
  const lines = wrap(card.name.toUpperCase(), INNER_W).slice(0, 2);
  lines.forEach((line, i) => {
    centered(line, y + NAME_TOP + (lines.length > 1 ? 0 : 4) + i * LINE, P.mist);
  });
  rect(ctx, left, y + H - INSET - FOOT_H, INNER_W, FOOT_H, P.night);
  centered(card.family, y + H - INSET - FOOT_H + 3, rarityOf(card).light);

  if (!state.affordable) {
    ctx.globalAlpha = LOCKED_DIM;
    rect(ctx, x, y, W, H, P.void);
    ctx.globalAlpha = 1;
  }
  drawStats(ctx, card, x, y, state);
}
