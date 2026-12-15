// How a beaten enemy leaves a fight: a machine powers down, a creature runs off, a mini boss or a mech of level 4 breaks apart, and the final boss crumbles to dust. Ported from the sketch of Cameron (aqua) (docs/VENDORS.md, Animations); the kind of each enemy is baked to ./enemy-art/manifest.json. Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import type { Rect } from './layout';

export const DEFEATS = ['power-down', 'flee', 'break-apart'] as const;
export type Defeat = (typeof DEFEATS)[number];

export interface DefeatSheets {
  readonly normal: CanvasImageSource;
  readonly flash: CanvasImageSource;
  readonly dark: CanvasImageSource;
}

export interface Piece {
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
}

export const DEFEAT_MS = 1800;
export const CRUMBLE_MS = 3000;

const C = tokens.colors;
const DEFEAT_S = DEFEAT_MS / 1000;
// Seconds into the defeat, as in the sketch.
const POWER = { flicker: 0.6, step: 0.05, dim: 0.8, dark: 0.82, sink: 2, puffs: 3 };
const SPARKS = { power: 8, burst: 24, fall: 30 };
const FLEE = { flash: 0.25, step: 0.06, hops: 5, height: 3, past: 40 };
const BREAK = { flash: 0.2, bands: 12, least: 4 };
const CRUMBLE = { flash: 0.4, step: 0.06, fall: 2.6, w: 12, h: 2, drift: 30, drop: 140 };

export function isDefeat(value: string): value is Defeat {
  return DEFEATS.some((defeat) => defeat === value);
}

// The same number for the same two numbers, from 0 to 1: the scatter of the sparks and the pieces.
function noise(a: number, b: number): number {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// The side a creature runs off to: 1 is right and -1 is left. The same enemy always runs the same way.
export function fleeSide(id: string): 1 | -1 {
  return [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 2 === 0 ? 1 : -1;
}

// Where a creature is as it runs off, from its place: it hops, fades, and ends past the edge of its own picture.
export function fleeStep(seconds: number, width: number, unit: number, side: 1 | -1): Piece {
  if (seconds < FLEE.flash) return { x: 0, y: 0, alpha: 1 };
  const run = Math.min(1, (seconds - FLEE.flash) / (DEFEAT_S - FLEE.flash));
  const hop = Math.round(Math.abs(Math.sin(run * Math.PI * FLEE.hops)) * FLEE.height * unit);
  return { x: Math.round(side * run * (width + FLEE.past)), y: -hop, alpha: 1 - run };
}

// How dark a machine has gone, from 0 to 1. It flickers first, and is still lit then.
export function powerOff(seconds: number): number {
  return Math.min(1, Math.max(0, (seconds - POWER.flicker) / POWER.dim));
}

export function bandHeight(height: number): number {
  return Math.max(BREAK.least, Math.round(height / BREAK.bands));
}

// Where a band of a broken enemy is, from its place: each band drifts to a side and falls at its own speed.
export function bandStep(seconds: number, band: number, width: number, height: number): Piece {
  const fall = Math.min(1, Math.max(0, (seconds - BREAK.flash) / (DEFEAT_S - BREAK.flash)));
  return {
    x: Math.round((noise(band, 51) - 0.5) * width * 0.5 * fall),
    y: Math.round(fall * fall * height * (0.4 + noise(band, 52) * 0.6)),
    alpha: Math.max(0, 1 - fall * 1.1),
  };
}

// How far a crumb of the final boss has fallen, from 0 to 1. The crumbs at the foot go first; 1 is gone.
export function crumbFall(seconds: number, left: number, top: number, size: number): number {
  const fall = Math.min(1, Math.max(0, (seconds - CRUMBLE.flash) / CRUMBLE.fall));
  const late = noise(left, top) * 0.6 + (1 - top / size) * 0.3;
  return Math.max(0, (fall - late) / (1 - late));
}

// A picture in one color, or as it is when color is null. Where there is no browser, as in a test, there is none.
export function sheetOf(
  size: number,
  color: string | null,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx);
  if (color === null) return canvas;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function drawSparks(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  reach: number,
  at: number,
  count: number,
): void {
  ctx.globalAlpha = Math.max(0, 1 - at);
  for (let i = 0; i < count; i += 1) {
    const angle = noise(i, 41) * Math.PI * 2;
    const far = reach * at * (0.5 + noise(i, 42) * 0.5);
    ctx.fillStyle = i % 3 ? C.currency.base : C['text-strong'];
    ctx.fillRect(Math.round(cx + Math.cos(angle) * far), Math.round(cy + Math.sin(angle) * far), 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawPowerDown(
  ctx: CanvasRenderingContext2D,
  sheets: DefeatSheets,
  body: Rect,
  seconds: number,
  unit: number,
): void {
  if (seconds < POWER.flicker) {
    const lit = Math.floor(seconds / POWER.step) % 2 === 0;
    ctx.drawImage(lit ? sheets.flash : sheets.normal, body.x + (lit ? unit : 0), body.y, body.w, body.h);
    const from = body.x + body.w * noise(Math.floor(seconds * 10), 7);
    drawSparks(ctx, from, body.y + body.h * 0.4, body.w * 0.4, (seconds % 0.2) / 0.2, SPARKS.power);
    return;
  }
  const off = powerOff(seconds);
  const y = body.y + Math.round(off * POWER.sink * unit);
  ctx.drawImage(sheets.normal, body.x, y, body.w, body.h);
  ctx.globalAlpha = POWER.dark * off;
  ctx.drawImage(sheets.dark, body.x, y, body.w, body.h);
  ctx.fillStyle = C.line;
  for (let puff = 0; puff < POWER.puffs; puff += 1) {
    const rise = ((seconds - POWER.flicker) * 0.8 + puff / POWER.puffs) % 1;
    const size = Math.round((3 + rise * 7) * unit * 0.5);
    ctx.globalAlpha = 0.45 * (1 - rise) * off;
    const x = body.x + body.w * (0.35 + puff * 0.15) - size / 2;
    ctx.fillRect(Math.round(x), Math.round(body.y - rise * body.h * 0.5), size, size);
  }
  ctx.globalAlpha = 1;
}

function drawFlee(
  ctx: CanvasRenderingContext2D,
  sheets: DefeatSheets,
  body: Rect,
  seconds: number,
  unit: number,
  side: 1 | -1,
): void {
  const lit = seconds < FLEE.flash && Math.floor(seconds / FLEE.step) % 2 === 0;
  const step = fleeStep(seconds, body.w, unit, side);
  ctx.globalAlpha = step.alpha;
  ctx.drawImage(lit ? sheets.flash : sheets.normal, body.x + step.x, body.y + step.y, body.w, body.h);
  ctx.globalAlpha = 1;
}

function drawBreakApart(ctx: CanvasRenderingContext2D, sheets: DefeatSheets, body: Rect, seconds: number): void {
  const cx = body.x + body.w / 2;
  const cy = body.y + body.h / 2;
  if (seconds < BREAK.flash) {
    ctx.drawImage(sheets.flash, body.x, body.y, body.w, body.h);
    drawSparks(ctx, cx, cy, body.w * 0.7, seconds / BREAK.flash, SPARKS.burst);
    return;
  }
  const band = bandHeight(body.h);
  for (let top = 0, piece = 0; top < body.h; top += band, piece += 1) {
    const step = bandStep(seconds, piece, body.w, body.h);
    const rows = Math.min(band, body.h - top);
    ctx.globalAlpha = step.alpha;
    ctx.drawImage(sheets.normal, 0, top, body.w, rows, body.x + step.x, body.y + top + step.y, body.w, rows);
  }
  ctx.globalAlpha = 1;
  const fall = (seconds - BREAK.flash) / (DEFEAT_S - BREAK.flash);
  drawSparks(ctx, cx, cy, body.w * 0.9, Math.min(1, fall * 1.5), SPARKS.fall);
}

// The defeat of an enemy, in place of its picture. body is where the picture stood, at the size of its sheets. The caller clips it to the play area.
export function drawDefeat(
  ctx: CanvasRenderingContext2D,
  kind: Defeat,
  sheets: DefeatSheets,
  body: Rect,
  seconds: number,
  unit: number,
  side: 1 | -1,
): void {
  if (seconds < 0 || seconds >= DEFEAT_S) return;
  if (kind === 'power-down') drawPowerDown(ctx, sheets, body, seconds, unit);
  else if (kind === 'flee') drawFlee(ctx, sheets, body, seconds, unit, side);
  else drawBreakApart(ctx, sheets, body, seconds);
}

// The final boss turns to dust: he flashes, then small crumbs of his picture fall away, from his foot up.
export function drawCrumble(
  ctx: CanvasRenderingContext2D,
  sheets: Pick<DefeatSheets, 'normal' | 'flash'>,
  body: Rect,
  seconds: number,
): void {
  if (seconds < 0 || seconds >= CRUMBLE_MS / 1000) return;
  if (seconds < CRUMBLE.flash) {
    ctx.drawImage(Math.floor(seconds / CRUMBLE.step) % 2 ? sheets.normal : sheets.flash, body.x, body.y);
    return;
  }
  for (let top = 0; top < body.h; top += CRUMBLE.h) {
    for (let left = 0; left < body.w; left += CRUMBLE.w) {
      const go = crumbFall(seconds, left, top, body.h);
      if (go >= 1) continue;
      const x = body.x + left + Math.round((noise(top, left) - 0.5) * CRUMBLE.drift * go);
      const y = body.y + top + Math.round(go * go * CRUMBLE.drop);
      ctx.globalAlpha = 1 - go;
      ctx.drawImage(sheets.normal, left, top, CRUMBLE.w, CRUMBLE.h, x, y, CRUMBLE.w, CRUMBLE.h);
    }
  }
  ctx.globalAlpha = 1;
}
