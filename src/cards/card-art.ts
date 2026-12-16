// Card rendering: big inspect card and mini card. Owner: Cameron (aqua).
// Everything is drawn in whole "art pixels"; the screen scales the canvas up by a whole number.

import tokens from '../../design/tokens.json';
import { drawIcon, type IconName } from '../ui/icons';
import rules from './card-rules.json';
import { portraitFor, SCENE_H, SCENE_W, sceneFor } from './card-scenes';
import cardsFile from './cards.json';
import { HOLO, P, TYPE_COLORS } from './palette';
import { drawText, drawTextCentered, textWidth, wrap } from './pixel-font';
import { drawSprite, drawSpriteHalf, drawSpriteOutline, SANTA_HAT, spriteFor } from './sprites';
import { TROPHY_RARITY } from './trophy';

export type Card = (typeof cardsFile.cards)[number];
export type Rarity = (typeof rules.rarities)[number];

export const CARD_W = 100;
export const CARD_H = 124;
export const MINI_W = 28;
export const MINI_H = 38;
export const COMPACT_W = 76;
export const COMPACT_H = 96;
/** The screen of the compact card, from its top-left: where a fight can lay its own marks over the picture. */
export const COMPACT_SCREEN = { x: 6, y: 5, w: 64, h: 38 } as const;
export const HOLO_STEP_MS = 110;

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
  const r = card.rarity === TROPHY_RARITY.id ? TROPHY_RARITY : rarityById.get(card.rarity);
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
  return HOLO[(Math.floor(t / HOLO_STEP_MS) + Math.floor(row / 5)) % HOLO.length] ?? r.color;
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: Rarity,
  t: number,
  edge: number,
): void {
  rounded(ctx, x, y, w, h, P.void);
  for (let row = 1; row < h - 1; row++) rect(ctx, x + 1, y + row, w - 2, 1, frameColor(r, row, t));
  rect(ctx, x + 2, y + 1, w - 4, 1, r.light); // lit top edge
  rect(ctx, x + 1, y + 2, 1, h - 4, r.light); // lit left edge
  rect(ctx, x + 2, y + h - 2, w - 4, 1, r.dark); // shaded bottom edge
  rect(ctx, x + w - 2, y + 2, 1, h - 4, r.dark); // shaded right edge
  rounded(ctx, x + edge, y + edge, w - edge * 2, h - edge * 2, P.void);
}

function scanlines(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.globalAlpha = 0.18;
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

const STATUS = new Set<string>(rules.statusAbilities.ids);
/** A status card acts when it is placed and deals no damage, so it shows none. */
export const isStatusCard = (card: Card): boolean => STATUS.has(card.ability.id);

function damageText(card: Card): string {
  if (isStatusCard(card)) return '';
  return card.turns > 1 ? `${card.damage}×${card.turns}` : `${card.damage}`;
}

/** Diamond gem centred on (cx, cy) with a short label: cost or damage. */
// The cost and the damage of a card, as on the compact card of the fight: the icon, and the number under it.
function stat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  icon: IconName,
  label: string,
  colors: { icon: string; text: string },
): void {
  rect(ctx, x, y, STAT_W, STAT_H, P.void);
  rect(ctx, x + 1, y + 1, STAT_W - 2, STAT_H - 2, P.deep);
  rect(ctx, x + 1, y + 1, STAT_W - 2, 1, P.night);
  drawIcon(ctx, icon, x + 2, y + 1, colors.icon);
  drawTextCentered(ctx, label, x + STAT_W / 2, y + 14, colors.text);
}

/** The family tag is left off when the name already says it (FANCY BEAR) or the rarity stripe does (ZERO-DAY). */
const showsFamily = (card: Card): boolean =>
  !card.name.toUpperCase().includes(card.family) && card.family.toLowerCase() !== card.rarity.toLowerCase();

/** Names that are one long word get a break so they fit between the gems. */
const STAT_W = 16;
const STAT_H = 22;
const DAMAGE = tokens.colors.damage;

const NAME_BREAKS: Readonly<Record<string, string>> = { eternalblue: 'ETERNAL BLUE', shinyhunters: 'SHINY HUNTERS' };

/** Draws the full-size card (100x124) with its top-left at (x, y). */
export function drawCard(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, look: CardLook = {}): void {
  const t = look.t ?? 0;
  const r = rarityOf(card);
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };
  const mid = x + CARD_W / 2;

  casing(ctx, x, y, r, t);

  // Name plate, engraved into the casing between the cost and the damage
  const dmg = damageText(card) && `${card.damage}`;
  const nameLeft = x + 20;
  const nameRight = x + CARD_W - (dmg ? 20 : 8);
  rect(ctx, nameLeft - 1, y + 4, nameRight - nameLeft + 2, 20, P.void);
  rect(ctx, nameLeft, y + 5, nameRight - nameLeft, 18, P.deep);
  rect(ctx, nameLeft, y + 5, nameRight - nameLeft, 1, P.night);
  rect(ctx, nameLeft, y + 22, nameRight - nameLeft, 1, P.indigo);
  const lines = wrap(NAME_BREAKS[card.id] ?? card.name.toUpperCase(), nameRight - nameLeft - 2);
  const nameY = lines.length > 1 ? y + 6 : y + 11;
  lines.slice(0, 2).forEach((line, i) => {
    drawTextCentered(ctx, line, (nameLeft + nameRight) / 2, nameY + i * 9, P.mist);
  });

  // The screen: the card's scene, its character, then the CRT glass
  const ax = x + 6;
  const ay = y + 28;
  screen(ctx, card, ax, ay, type.fill, look);
  const typeLabel = card.damageType.toUpperCase();
  const typeWidth = textWidth(typeLabel) + 6;
  rounded(ctx, ax, ay, typeWidth, 9, type.fill);
  drawText(ctx, typeLabel, ax + 3, ay + 1, type.text);
  let turnsRight = ax + SCENE_W;
  if (showsFamily(card)) {
    const tag = card.family;
    const tagWidth = textWidth(tag) + 3;
    const top = typeWidth + tagWidth + 2 <= SCENE_W;
    const tagY = top ? ay : ay + SCENE_H - 9;
    rect(ctx, ax + SCENE_W - tagWidth, tagY, tagWidth, 9, P.void);
    drawText(ctx, tag, ax + SCENE_W - tagWidth + 2, tagY + 1, P.lilac);
    if (!top) turnsRight -= tagWidth + 1;
  }
  const stars = Math.min(look.stars ?? 1, 3);
  if (stars > 1) for (let s = 0; s < stars; s++) star(ctx, ax + 2 + s * 6, ay + SCENE_H - 7, P.pink);
  if (card.turns > 1) {
    const turns = `×${card.turns}`;
    const turnsWidth = textWidth(turns);
    rounded(ctx, turnsRight - turnsWidth - 6, ay + SCENE_H - 9, turnsWidth + 6, 9, P.pink);
    drawText(ctx, turns, turnsRight - turnsWidth - 3, ay + SCENE_H - 8, P.void);
  }

  // Label strip: a grille at each end and the specialty chip
  for (let g = 0; g < 3; g++) {
    rect(ctx, x + 7 + g * 2, y + 81, 1, 7, P.indigo);
    rect(ctx, x + CARD_W - 8 - g * 2, y + 81, 1, 7, P.indigo);
  }
  const spec = (specialtyById.get(card.specialty)?.name ?? card.specialty).toUpperCase();
  const sw = textWidth(spec) + 8;
  rounded(ctx, mid - Math.floor(sw / 2) - 1, y + 79, sw + 2, 11, P.void);
  rounded(ctx, mid - Math.floor(sw / 2), y + 80, sw, 9, P.plum);
  drawTextCentered(ctx, spec, mid, y + 81, P.mist);

  // Ability display, with bracket corners
  const dx = x + 7;
  const dy = y + 92;
  const DW = CARD_W - 14;
  rect(ctx, dx - 1, dy - 1, DW + 2, 19, P.void);
  rect(ctx, dx, dy, DW, 17, P.night);
  brackets(ctx, dx, dy, DW, 17, P.cyan);
  const ability = wrap(card.ability.name.toUpperCase(), DW - 8).slice(0, 2);
  const abilityY = ability.length > 1 ? dy + 1 : dy + 5;
  ability.forEach((line, i) => {
    drawTextCentered(ctx, line, mid, abilityY + i * 9, P.ice);
  });

  // Rarity stripe, hatched at both ends
  rarityStripe(ctx, x + 8, y + 111, CARD_W - 16, r);

  // The corners: the Bandwidth cost on the left and the damage on the right
  if (card.rarity !== TROPHY_RARITY.id) {
    stat(ctx, x + 3, y + 3, 'bandwidth', `${card.cost}`, { icon: P.aqua, text: P.aqua });
    if (dmg) stat(ctx, x + CARD_W - 3 - STAT_W, y + 3, 'damage', dmg, { icon: DAMAGE.base, text: DAMAGE.light });
  }
  if (look.foil) foilShine(ctx, x + 2, y + 2, CARD_W - 4, CARD_H - 4, t);
}

/**
 * Draws the character on a screen whose bottom-left is (left, bottom) and width w: the Higgsfield portrait at half
 * scale once it has loaded, else the pixel sprite. A foil card gets the Santa hat on top.
 */
function character(
  ctx: CanvasRenderingContext2D,
  card: Card,
  left: number,
  bottom: number,
  w: number,
  look: CardLook,
  size: 'big' | 'small' | 'mini' = 'big',
): void {
  const portrait = portraitFor(card.id, size);
  if (portrait) {
    const pw = portrait.naturalWidth / 2;
    const ph = portrait.naturalHeight / 2;
    const px = left + Math.round((w - pw) / 2);
    ctx.drawImage(portrait, px, bottom - ph, pw, ph);
    if (look.foil)
      drawSprite(ctx, SANTA_HAT, Math.round(px + pw / 2 - SANTA_HAT.w / (SANTA_HAT.res ?? 1) / 2), bottom - ph - 4);
    return;
  }
  const sprite = spriteFor(card.id);
  const res = sprite.res ?? 1;
  const sx = left + Math.round((w - sprite.w / res) / 2);
  const sy = bottom - Math.round(sprite.h / res);
  if (sceneFor(card.id)) drawSpriteOutline(ctx, sprite, sx, sy, P.void);
  drawSprite(ctx, sprite, sx, sy);
  if (look.foil) drawSprite(ctx, SANTA_HAT, sx + sprite.hat.x, sy + sprite.hat.y);
}

/** The cartridge: rarity trim, a bevelled metal body, two screws and the gold connector. */
function casing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: Rarity,
  t: number,
  w = CARD_W,
  h = CARD_H,
  pins = 15,
): void {
  rounded(ctx, x, y, w, h, P.void);
  for (let row = 1; row < h - 1; row++) rect(ctx, x + 1, y + row, w - 2, 1, frameColor(r, row, t));
  rounded(ctx, x + 2, y + 2, w - 4, h - 4, P.void);
  rect(ctx, x + 3, y + 3, w - 6, h - 6, P.navy);
  rect(ctx, x + 3, y + 3, w - 6, 1, P.slate);
  rect(ctx, x + 3, y + 3, 1, h - 6, P.slate);
  rect(ctx, x + 3, y + h - 4, w - 6, 1, P.deep);
  rect(ctx, x + w - 4, y + 3, 1, h - 6, P.deep);
  screw(ctx, x + 4, y + h - 9);
  screw(ctx, x + w - 9, y + h - 9);
  const px = x + w / 2 - pins;
  rect(ctx, px - 1, y + h - 4, pins * 2 + 2, 3, P.void);
  for (let p = 0; p < pins; p++) rect(ctx, px + p * 2, y + h - 4, 1, 2, p % 2 ? P.amber : P.gold);
}

/**
 * Draws the compact cartridge (76x96) of the fight hand with its top-left at (x, y): the casing, the screen with
 * the scene and character, the damage type, the name plate and the family on the rarity stripe. The top corners
 * are left free for the cost and damage of the fight.
 */
export function drawCompactCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  look: CardLook = {},
): void {
  const t = look.t ?? 0;
  const r = rarityOf(card);
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };
  const mid = x + COMPACT_W / 2;
  casing(ctx, x, y, r, t, COMPACT_W, COMPACT_H, 10);

  const { w: sw, h: sh } = COMPACT_SCREEN;
  const sx = x + COMPACT_SCREEN.x;
  const sy = y + COMPACT_SCREEN.y;
  rounded(ctx, sx - 2, sy - 2, sw + 4, sh + 4, P.void);
  rect(ctx, sx - 1, sy - 1, sw + 2, sh + 2, P.deep);
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx, sy, sw, sh);
  ctx.clip();
  const scene = sceneFor(card.id);
  if (scene) ctx.drawImage(scene, sx - Math.floor((SCENE_W - sw) / 2), sy - (SCENE_H - sh), SCENE_W, SCENE_H);
  else artWindow(ctx, sx, sy, sw, sh, type.fill);
  character(ctx, card, sx, sy + sh, sw, look, 'small');
  ctx.restore();
  scanlines(ctx, sx, sy, sw, sh);

  rounded(ctx, x + 6, y + 46, COMPACT_W - 12, 9, type.fill);
  drawTextCentered(ctx, card.damageType.toUpperCase(), mid, y + 47, type.text);

  const plateW = COMPACT_W - 10;
  rect(ctx, x + 5, y + 56, plateW, 20, P.void);
  rect(ctx, x + 6, y + 57, plateW - 2, 18, P.deep);
  rect(ctx, x + 6, y + 57, plateW - 2, 1, P.night);
  rect(ctx, x + 6, y + 74, plateW - 2, 1, P.indigo);
  const lines = wrap(NAME_BREAKS[card.id] ?? card.name.toUpperCase(), plateW - 4).slice(0, 2);
  lines.forEach((line, i) => {
    drawTextCentered(ctx, line, mid, y + (lines.length > 1 ? 58 : 62) + i * 9, P.mist);
  });

  rarityStripe(ctx, x + 8, y + 77, COMPACT_W - 16, r, card.family);
  if (look.foil) foilShine(ctx, x + 2, y + 2, COMPACT_W - 4, COMPACT_H - 4, t);
}

function screw(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  rounded(ctx, x, y, 5, 5, P.void);
  rect(ctx, x + 1, y + 1, 3, 3, P.grey);
  rect(ctx, x + 1, y + 1, 2, 1, P.silver);
  rect(ctx, x + 1, y + 2, 3, 1, P.graphite);
}

function brackets(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  for (const [cx, cy, sx, sy] of [
    [x, y, 1, 1],
    [x + w - 1, y, -1, 1],
    [x, y + h - 1, 1, -1],
    [x + w - 1, y + h - 1, -1, -1],
  ] as const) {
    rect(ctx, Math.min(cx, cx + sx * 2), cy, 3, 1, color);
    rect(ctx, cx, Math.min(cy, cy + sy * 2), 1, 3, color);
  }
}

function rarityStripe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, r: Rarity, label = r.name): void {
  rect(ctx, x - 1, y - 1, w + 2, 11, P.void);
  rect(ctx, x, y, w, 9, r.dark);
  for (let k = 0; k < 4; k++) {
    for (let row = 0; row < 9; row++) {
      rect(ctx, x + 2 + k * 4 + (8 - row) / 2, y + row, 2, 1, r.color);
      rect(ctx, x + w - 16 + k * 4 + (8 - row) / 2, y + row, 2, 1, r.color);
    }
  }
  const name = label.toUpperCase();
  const nw = textWidth(name) + 6;
  rect(ctx, x + (w - nw) / 2, y, nw, 9, P.void);
  drawTextCentered(ctx, name, x + w / 2, y + 1, r.light);
}

/** The screen of the cartridge: a bezel, the card's scene (or the neon grid until it loads), the character and scanlines. */
function screen(ctx: CanvasRenderingContext2D, card: Card, x: number, y: number, tint: string, look: CardLook): void {
  rounded(ctx, x - 2, y - 2, SCENE_W + 4, SCENE_H + 4, P.void);
  rect(ctx, x - 1, y - 1, SCENE_W + 2, SCENE_H + 2, P.deep);
  rect(ctx, x + 10, y - 2, 12, 1, P.cyan);
  rect(ctx, x + SCENE_W - 22, y - 2, 12, 1, P.cyan);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, SCENE_W, SCENE_H);
  ctx.clip();
  const scene = sceneFor(card.id);
  if (scene) ctx.drawImage(scene, x, y, SCENE_W, SCENE_H);
  else artWindow(ctx, x, y, SCENE_W, SCENE_H, tint);
  character(ctx, card, x, y + SCENE_H, SCENE_W, look);
  ctx.restore();
  scanlines(ctx, x, y, SCENE_W, SCENE_H);
  for (const [cx, cy] of [
    [x, y],
    [x + SCENE_W - 1, y],
    [x, y + SCENE_H - 1],
    [x + SCENE_W - 1, y + SCENE_H - 1],
  ] as const)
    rect(ctx, cx, cy, 1, 1, P.deep);
}

/** Draws the mini card (28x38) used in the reel and the hand fan. */
export function drawMiniCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  look: CardLook = {},
): void {
  const t = look.t ?? 0;
  const r = rarityOf(card);
  const type = TYPE_COLORS[card.damageType] ?? { fill: P.steel, text: P.void };
  drawFrame(ctx, x, y, MINI_W, MINI_H, r, t, 2);
  rect(ctx, x + 3, y + 3, MINI_W - 6, MINI_H - 6, P.deep);
  const scene = sceneFor(card.id);
  if (portraitFor(card.id, 'mini') && scene) {
    const ww = MINI_W - 6;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, ww, 21);
    ctx.clip();
    ctx.drawImage(scene, x + 3 - Math.floor((SCENE_W - ww) / 2), y + 24 - SCENE_H, SCENE_W, SCENE_H);
    character(ctx, card, x + 3, y + 24, ww, look, 'mini');
    ctx.restore();
  } else {
    artWindow(ctx, x + 3, y + 3, MINI_W - 6, 21, type.fill);
    drawSpriteHalf(ctx, spriteFor(card.id), x + 4, y + 5);
  }
  rect(ctx, x + 3, y + 24, MINI_W - 6, 1, type.fill);
  drawTextCentered(ctx, damageText(card), x + 14, y + 27, P.pink);
  if (look.foil) foilShine(ctx, x + 3, y + 3, MINI_W - 6, MINI_H - 6, t);
}

export const ALL_CARDS: readonly Card[] = cardsFile.cards;
