// The panel at the end of a fight. It shows the result in pictures: the turn on a track of bonus rings, where the Cookies came from, and the total. Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { drawText as pixelText, textWidth as pixelWidth } from '../cards/pixel-font';
import { BUTTON_H, drawPanel, fillRect } from './components';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE, ICONS, type IconName, sandIcon } from './icons';
import type { Rect } from './layout';
import { drawText, lineHeight, textWidth } from './text';
import { GRID_H, GRID_W } from './viewport';

export interface Ring {
  readonly under: number;
  readonly amount: number;
}

export interface Tile {
  readonly icon: IconName;
  readonly label: string;
  readonly amount: number;
}

export interface OutcomeView {
  readonly won: boolean;
  readonly outOfCards?: boolean;
  readonly turns: number;
  readonly coverLeft: number;
  readonly coverMost: number;
  readonly enemyName: string;
  readonly hp: number;
  readonly hpMost: number;
  readonly rings: readonly Ring[];
  readonly tiles: readonly Tile[];
  readonly total: number;
  // The part of the amounts that is paid. It is under 1 for a fight the player was already paid for.
  readonly share: number;
  readonly bank: number | null;
  readonly sinceMs: number;
}

const S = tokens.spacing;
const LIP = tokens.shadow.lip;
const PANEL = { fill: F.surface, ink: F.ink };
const W = 340;
const H_WON = 236;
const H_LOST = 150;
const SCRIM = 0.7;
const TITLE = lineHeight('display');
const BODY = lineHeight('body');
const PIXEL_H = 7;
const CELL = { w: 30, h: 16 };
const CELL_GAP = 2;
const RING_GAP = 10;
const MARKER = 5;
const TILE_H = 44;
const TILE_GAP = 6;
const BIG_ICON = 2;
const COUNT_MS = 600;
const HP_BAR = { w: 200, h: 8 };
const RING_COLORS = [F.cookies.light, F.cookies.base, F.cookies.deep];

export function outcomeRect(won: boolean): Rect {
  const h = won ? H_WON : H_LOST;
  return { x: Math.round((GRID_W - W) / 2), y: Math.round((GRID_H - h - LIP) / 2), w: W, h };
}

export function outcomeButtonRects(won: boolean): readonly [Rect, Rect] {
  const panel = outcomeRect(won);
  const w = (panel.w - 3 * S.lg) / 2;
  const first = { x: panel.x + S.lg, y: panel.y + panel.h - S.lg - BUTTON_H, w, h: BUTTON_H };
  return [first, { ...first, x: first.x + w + S.lg }];
}

interface Group {
  readonly amount: number;
  readonly color: string;
  readonly turns: readonly number[];
}

// One group of turns for each ring, then one cell for every slower turn.
function groupsOf(rings: readonly Ring[]): readonly Group[] {
  const groups: Group[] = [];
  let from = 1;
  rings.forEach((ring, i) => {
    const turns = Array.from({ length: Math.max(0, ring.under - from) }, (_, at) => from + at);
    groups.push({ amount: ring.amount, color: RING_COLORS[i] ?? F.cookies.deep, turns });
    from = Math.max(from, ring.under);
  });
  groups.push({ amount: 0, color: F.muted, turns: [from] });
  return groups;
}

function drawAmount(ctx: CanvasRenderingContext2D, amount: number, mid: number, y: number, color: string): void {
  const text = `+${amount}`;
  const w = ICON_SIZE + 2 + textWidth(text, 'body');
  const x = Math.round(mid - w / 2);
  drawIcon(ctx, 'cookie', x, y + 1, color);
  drawText(ctx, text, x + ICON_SIZE + 2, y, 'body', color);
}

function drawTrack(ctx: CanvasRenderingContext2D, view: OutcomeView, mid: number, y: number): void {
  const groups = groupsOf(view.rings);
  const last = groups.at(-1)?.turns[0] ?? 1;
  const widths = groups.map((group) => group.turns.length * (CELL.w + CELL_GAP) - CELL_GAP);
  const total = widths.reduce((sum, w) => sum + w, 0) + (groups.length - 1) * RING_GAP;
  let x = Math.round(mid - total / 2);
  groups.forEach((group, g) => {
    const w = widths[g] ?? 0;
    const open = group.turns[0] === last;
    const earned = group.turns.includes(view.turns) || (open && view.turns >= last);
    group.turns.forEach((turn, i) => {
      const cell = { x: x + i * (CELL.w + CELL_GAP), y: y + MARKER + 2, w: CELL.w, h: CELL.h };
      const here = turn === view.turns || (open && view.turns >= last);
      const passed = turn < view.turns;
      fillRect(ctx, cell, here ? group.color : passed ? F.line : F.ink);
      if (!here && !passed) fillRect(ctx, { x: cell.x, y: cell.y + cell.h - 2, w: cell.w, h: 2 }, group.color);
      const text = open ? (here ? `${view.turns}` : `${turn}+`) : `${turn}`;
      const top = cell.y + Math.round((cell.h - BODY) / 2);
      drawText(ctx, text, cell.x + cell.w / 2, top, 'body', here ? F.ink : passed ? F.text : F.muted, 'center');
      if (!here) return;
      for (let row = 0; row < MARKER; row += 1) {
        const half = MARKER - 1 - row;
        fillRect(ctx, { x: Math.round(cell.x + cell.w / 2) - half, y: y + row, w: 2 * half + 1, h: 1 }, F.strong);
      }
    });
    const line = y + MARKER + 2 + CELL.h + 3;
    const color = earned ? group.color : F.line;
    fillRect(ctx, { x, y: line, w, h: 1 }, color);
    fillRect(ctx, { x, y: line - 2, w: 1, h: 2 }, color);
    fillRect(ctx, { x: x + w - 1, y: line - 2, w: 1, h: 2 }, color);
    drawAmount(ctx, group.amount, x + w / 2, line + 3, earned ? F.cookies.light : F.muted);
    x += w + RING_GAP;
  });
}

const TRACK_H = MARKER + 2 + CELL.h + 3 + 3 + BODY;

function drawTile(ctx: CanvasRenderingContext2D, tile: Tile, r: Rect): void {
  const none = tile.amount <= 0;
  fillRect(ctx, r, F.ink);
  fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: 1 }, none ? F.line : F.cookies.deep);
  const mid = r.x + r.w / 2;
  drawIcon(ctx, tile.icon, Math.round(mid - ICON_SIZE / 2), r.y + 5, none ? F.muted : F.strong);
  drawText(ctx, `+${tile.amount}`, mid, r.y + 5 + ICON_SIZE + 2, 'body', none ? F.muted : F.cookies.light, 'center');
  const label = tile.label.toUpperCase();
  pixelText(ctx, label, Math.round(mid - pixelWidth(label) / 2), r.y + r.h - PIXEL_H - 4, F.muted);
}

function drawBigCookie(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = F.cookies.base;
  ICONS.cookie.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      if (row[dx] === '#') ctx.fillRect(x + dx * BIG_ICON, y + dy * BIG_ICON, BIG_ICON, BIG_ICON);
    }
  });
}

function drawTotal(ctx: CanvasRenderingContext2D, view: OutcomeView, inner: Rect, y: number): void {
  const counted = Math.round(view.total * Math.min(1, Math.max(0, view.sinceMs) / COUNT_MS));
  const text = `+${counted}`;
  const icon = ICON_SIZE * BIG_ICON;
  const w = icon + S.sm + textWidth(`+${view.total}`, 'display');
  const x = Math.round(inner.x + (inner.w - w) / 2);
  drawBigCookie(ctx, x, y + Math.round((TITLE - icon) / 2));
  drawText(ctx, text, x + icon + S.sm, y, 'display', F.cookies.light);
  if (view.share < 1) {
    const replay = `REPLAY ${Math.round(view.share * 100)}%`;
    const chip = {
      x: inner.x,
      y: y + Math.round((TITLE - PIXEL_H - 6) / 2),
      w: pixelWidth(replay) + 8,
      h: PIXEL_H + 6,
    };
    fillRect(ctx, chip, F.warning.deep);
    pixelText(ctx, replay, chip.x + 4, chip.y + 3, F.warning.light);
  }
  if (view.bank === null) return;
  const bank = `${view.bank}`;
  const right = inner.x + inner.w;
  const numberW = textWidth(bank, 'body');
  pixelText(ctx, 'BANK', right - pixelWidth('BANK'), y + 2, F.muted);
  drawText(ctx, bank, right, y + TITLE - BODY, 'body', F.cookies.base, 'right');
  drawIcon(ctx, 'cookie', right - numberW - 2 - ICON_SIZE, y + TITLE - BODY + 1, F.cookies.base);
}

function drawCover(ctx: CanvasRenderingContext2D, view: OutcomeView, right: number, y: number): number {
  const text = `${view.coverLeft}`;
  const color = view.coverLeft > 0 ? F.cover.light : F.damage.light;
  const x = right - textWidth(text, 'body') - 2 - ICON_SIZE;
  drawIcon(ctx, 'hourglass', x, y + 1, color);
  drawIcon(ctx, sandIcon(view.coverLeft, view.coverMost), x, y + 1, F.sand);
  drawText(ctx, text, right, y, 'body', color, 'right');
  return x;
}

// The deck at nothing, beside the Cover that was left: what ran out in this loss.
function drawNoCards(ctx: CanvasRenderingContext2D, right: number, y: number): void {
  drawText(ctx, '0', right, y, 'body', F.damage.light, 'right');
  drawIcon(ctx, 'card', right - textWidth('0', 'body') - 2 - ICON_SIZE, y + 1, F.damage.light);
}

function drawWon(ctx: CanvasRenderingContext2D, view: OutcomeView, inner: Rect): void {
  let y = inner.y + TITLE + S.md;
  drawTrack(ctx, view, inner.x + inner.w / 2, y);
  y += TRACK_H + S.md;
  const count = Math.max(1, view.tiles.length);
  const tileW = Math.floor((inner.w - (count - 1) * TILE_GAP) / count);
  view.tiles.forEach((tile, i) => {
    drawTile(ctx, tile, { x: inner.x + i * (tileW + TILE_GAP), y, w: tileW, h: TILE_H });
  });
  y += TILE_H + S.md;
  drawTotal(ctx, view, inner, y);
}

function drawLost(ctx: CanvasRenderingContext2D, view: OutcomeView, inner: Rect): void {
  const mid = inner.x + inner.w / 2;
  let y = inner.y + TITLE + S.md;
  drawText(ctx, view.enemyName.toUpperCase(), mid, y, 'label', F.strong, 'center');
  y += lineHeight('label') + S.xs;
  const bar = { x: Math.round(mid - HP_BAR.w / 2), y, w: HP_BAR.w, h: HP_BAR.h };
  fillRect(ctx, { x: bar.x - 1, y: bar.y - 1, w: bar.w + 2, h: bar.h + 2 }, F.ink);
  fillRect(ctx, bar, F.off);
  fillRect(ctx, { ...bar, w: Math.round((bar.w * view.hp) / Math.max(1, view.hpMost)) }, F.damage.base);
  y += HP_BAR.h + S.sm;
  drawText(ctx, `${view.hp}/${view.hpMost}`, mid, y, 'body', F.damage.light, 'center');
}

export function drawOutcomePanel(ctx: CanvasRenderingContext2D, view: OutcomeView): void {
  const panel = outcomeRect(view.won);
  const inner = { x: panel.x + S.lg, y: panel.y + S.md, w: panel.w - 2 * S.lg, h: panel.h - S.md - S.lg };
  ctx.globalAlpha = SCRIM;
  fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, F.ink);
  ctx.globalAlpha = 1;
  drawPanel(ctx, panel, undefined, PANEL);
  const title = view.won ? 'BREACHED' : view.outOfCards ? 'OUT OF CARDS' : 'CAUGHT';
  const mid = inner.x + inner.w / 2;
  drawText(ctx, title, mid, inner.y, 'display', view.won ? F.cookies.light : F.damage.light, 'center');
  const chipY = inner.y + Math.round((TITLE - BODY) / 2);
  drawText(ctx, `TURN ${view.turns}`, inner.x, chipY, 'label', F.muted);
  const coverX = drawCover(ctx, view, inner.x + inner.w, chipY);
  if (!view.won && view.outOfCards) drawNoCards(ctx, coverX - S.md, chipY);
  if (view.won) drawWon(ctx, view, inner);
  else drawLost(ctx, view, inner);
}
