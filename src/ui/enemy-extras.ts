// The parts of a mini boss that move on their own: eyes that blink, a jaw, loose cables, a scan beam, and the stoop of OverWatch. Ported from the sketch of Cameron (aqua) (docs/VENDORS.md, Animations); the boxes are baked to ./enemy-art/extras.json. Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import extras from './enemy-art/extras.json';
import type { Rect } from './layout';

export interface Face {
  readonly eyes: readonly Rect[];
  readonly lid: string;
  readonly slit: string;
  readonly jaw?: { readonly upper: Rect; readonly lower: Rect; readonly throat: Rect };
  readonly scan?: { readonly x: number; readonly y: number; readonly foot: number; readonly half: number };
  readonly loose?: readonly Rect[];
}

export interface StoopPose {
  readonly grow: number;
  readonly drop: number;
}

export interface StoopSheets {
  readonly normal: CanvasImageSource;
  readonly flash: CanvasImageSource;
  readonly trail: CanvasImageSource;
}

const C = tokens.colors;
const FACES: Readonly<Record<string, Face>> = extras.faces;
const BLINK = { every: 3.2, shut: 0.18 };
const BITE = { every: 2.6, chomp: 0.6, upper: 0.35, lower: 0.6 };
const RATTLE = { every: 3, shake: 0.55, step: 0.06, reach: 4 };
const SCAN = { every: 4, sweep: 1.4, alpha: 0.28 };
// Seconds into the stoop: it charges, dives, strikes, and pulls back up.
const STOOP = { dive: 0.9, strike: 1.15, back: 1.5, end: 2.1, grow: 0.42, rise: 10, fall: 16 };
const TRAILS = [
  { lag: 0.21, alpha: 0.18 },
  { lag: 0.14, alpha: 0.3 },
  { lag: 0.07, alpha: 0.45 },
] as const;
const SLASH = { steps: 60, lanes: [-1, 0, 1], apart: { x: 26, y: 8 }, step: { x: 2, y: 2.4 } } as const;

export const STOOP_STRIKE_MS = STOOP.strike * 1000;

export function faceOf(id: string): Face | undefined {
  return FACES[id];
}

export function stoops(id: string): boolean {
  return extras.stoop.id === id;
}

export function blinking(seconds: number): boolean {
  return seconds % BLINK.every < BLINK.shut;
}

// How far the jaw is shut, from 0 to 1: two chomps, then a rest.
export function biteOf(seconds: number): number {
  const bite = seconds % BITE.every;
  return bite < BITE.chomp ? Math.abs(Math.sin((bite / BITE.chomp) * Math.PI * 2)) : 0;
}

export function rattling(face: Face, seconds: number): boolean {
  return face.loose !== undefined && seconds % RATTLE.every < RATTLE.shake;
}

// How far the scan line is down its beam, from 0 to 1, or -1 between sweeps.
export function scanOf(seconds: number): number {
  const sweep = (seconds % SCAN.every) / SCAN.sweep;
  return sweep < 1 ? sweep : -1;
}

function ease(v: number): number {
  return v * v * (3 - 2 * v);
}

// The size and the drop of OverWatch at a moment of its stoop. The drop is in pixels of the sketch.
export function stoopPose(seconds: number): StoopPose {
  if (seconds < STOOP.dive) return { grow: 1, drop: -STOOP.rise * ease(seconds / STOOP.dive) };
  if (seconds < STOOP.strike) {
    const dive = (seconds - STOOP.dive) / (STOOP.strike - STOOP.dive);
    return { grow: 1 + STOOP.grow * dive, drop: -STOOP.rise + (STOOP.rise + STOOP.fall) * ease(dive) };
  }
  if (seconds < STOOP.back) return { grow: 1 + STOOP.grow, drop: STOOP.fall };
  const back = ease(Math.min(1, (seconds - STOOP.back) / (STOOP.end - STOOP.back)));
  return { grow: 1 + STOOP.grow * (1 - back), drop: STOOP.fall * (1 - back) };
}

export function stooping(seconds: number): boolean {
  return seconds >= 0 && seconds <= STOOP.end;
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, box: Rect, color: string): void {
  ctx.fillStyle = color;
  for (let row = 0; row < box.h; row += 1) {
    const half = (box.w / 2) * Math.sqrt(Math.max(0, 1 - ((row + 0.5 - box.h / 2) / (box.h / 2)) ** 2));
    ctx.fillRect(x + Math.round(box.x + box.w / 2 - half), y + box.y + row, Math.round(half * 2), 1);
  }
}

// The picture with its loose parts shaken: each column of a part lifts more the further it is from where the part is fixed.
export function drawRattled(
  ctx: CanvasRenderingContext2D,
  face: Face,
  image: CanvasImageSource,
  body: Rect,
  seconds: number,
): void {
  const loose = face.loose ?? [];
  ctx.save();
  ctx.beginPath();
  ctx.rect(body.x, body.y, body.w, body.h);
  for (const box of loose) ctx.rect(body.x + box.x, body.y + box.y - RATTLE.reach, box.w, box.h + 2 * RATTLE.reach);
  ctx.clip('evenodd');
  ctx.drawImage(image, body.x, body.y);
  ctx.restore();
  const step = Math.floor((seconds % RATTLE.every) / RATTLE.step);
  for (const box of loose) {
    const root = box.x < body.w / 2 ? box.x + box.w : box.x;
    const top = box.y - RATTLE.reach;
    const h = box.h + 2 * RATTLE.reach;
    for (let col = box.x; col < box.x + box.w; col += 1) {
      const reach = Math.abs(col - root) / box.w;
      const lift = Math.round(Math.sin(step * 2.1 + reach * 4) * RATTLE.reach * reach);
      ctx.drawImage(image, col, top, 1, h, body.x + col, body.y + top + lift, 1, h);
    }
  }
}

function drawJaw(ctx: CanvasRenderingContext2D, face: Face, image: CanvasImageSource, body: Rect, shut: number): void {
  if (!face.jaw || shut <= 0) return;
  const { upper, lower, throat } = face.jaw;
  oval(ctx, body.x, body.y, { x: upper.x + 1, y: upper.y + 1, w: upper.w - 2, h: upper.h * 2 }, C.damage.deep);
  ctx.fillRect(body.x + throat.x, body.y + throat.y, throat.w, throat.h);
  const down = Math.round(shut * upper.h * BITE.upper);
  const up = Math.round(shut * lower.h * BITE.lower);
  const teeth = { x: upper.x + 1, w: upper.w - 2 };
  ctx.drawImage(image, teeth.x, upper.y, teeth.w, upper.h, body.x + teeth.x, body.y + upper.y + down, teeth.w, upper.h);
  ctx.drawImage(image, lower.x, lower.y, lower.w, lower.h, body.x + lower.x, body.y + lower.y - up, lower.w, lower.h);
}

function drawScan(ctx: CanvasRenderingContext2D, face: Face, body: Rect, sweep: number): void {
  if (!face.scan || sweep < 0) return;
  const { x, y, foot, half } = face.scan;
  const row = Math.round(y + (foot - y) * sweep);
  const reach = Math.round(half * sweep);
  ctx.fillStyle = C.health.light;
  ctx.globalAlpha = SCAN.alpha;
  for (let r = y; r < row; r += 1) {
    const w = Math.round((half * (r - y)) / (foot - y));
    ctx.fillRect(body.x + x - w, body.y + r, 2 * w, 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillRect(body.x + x - reach, body.y + row, 2 * reach, 2);
  ctx.fillStyle = C['text-strong'];
  ctx.fillRect(body.x + x - reach + 1, body.y + row, Math.max(0, 2 * reach - 2), 1);
}

export function drawFace(
  ctx: CanvasRenderingContext2D,
  face: Face,
  image: CanvasImageSource,
  body: Rect,
  seconds: number,
): void {
  drawJaw(ctx, face, image, body, biteOf(seconds));
  drawScan(ctx, face, body, scanOf(seconds));
  if (!blinking(seconds)) return;
  for (const eye of face.eyes) {
    oval(ctx, body.x, body.y, eye, face.lid);
    ctx.fillStyle = face.slit;
    ctx.fillRect(body.x + eye.x + 3, body.y + Math.round(eye.y + eye.h / 2), eye.w - 6, 1);
  }
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.fillStyle = color;
  for (let row = -radius; row <= radius; row += 1) {
    const half = Math.round(Math.sqrt(radius * radius - row * row));
    ctx.fillRect(x - half, y + row, 2 * half, 1);
  }
}

function drawCharge(ctx: CanvasRenderingContext2D, body: Rect, seconds: number): void {
  const k = extras.stoop.shrink;
  const part = seconds / STOOP.dive;
  const drop = Math.round(stoopPose(seconds).drop * k);
  const pulse = 0.45 + 0.3 * Math.sin(seconds * 30);
  for (const [at, reach] of [
    [extras.stoop.core, 6 + 18 * part],
    [extras.stoop.eye, 3 + 8 * part],
  ] as const) {
    for (const [size, color, alpha] of [
      [1, C.damage.base, pulse * 0.6],
      [0.6, C.damage.light, pulse],
      [0.3, C['text-strong'], 0.9],
    ] as const) {
      ctx.globalAlpha = alpha;
      glow(ctx, body.x + at.x, body.y + at.y + drop, Math.round(reach * size * k), color);
    }
  }
  ctx.globalAlpha = 1;
}

function drawSlashes(ctx: CanvasRenderingContext2D, body: Rect, seconds: number): void {
  const k = extras.stoop.shrink;
  const cut = (seconds - STOOP.strike) / (STOOP.back - STOOP.strike);
  const long = Math.round(Math.min(1, cut * 3) * SLASH.steps);
  ctx.globalAlpha = 1 - cut * 0.7;
  for (const lane of SLASH.lanes) {
    for (let i = 0; i < long; i += 1) {
      const x = Math.round(body.x + body.w * 0.78 + (lane * SLASH.apart.x - i * SLASH.step.x) * k);
      const y = Math.round(body.y + body.h * 0.12 + (lane * SLASH.apart.y + i * SLASH.step.y) * k);
      const wide = Math.round((3 + Math.round(4 * Math.sin((i / SLASH.steps) * Math.PI))) * k);
      ctx.fillStyle = C.damage.base;
      ctx.fillRect(x - 1, y, wide + 2, 2);
      ctx.fillStyle = C['text-strong'];
      ctx.fillRect(x, y, wide, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// The stoop of OverWatch, in place of its picture. The caller clips it to the play area.
export function drawStoop(ctx: CanvasRenderingContext2D, sheets: StoopSheets, body: Rect, seconds: number): void {
  const k = extras.stoop.shrink;
  const place = (sheet: CanvasImageSource, time: number, dx: number) => {
    const pose = stoopPose(time);
    const side = Math.round(body.w * pose.grow);
    const x = Math.round(body.x + (body.w - side) / 2 + dx);
    ctx.drawImage(sheet, x, Math.round(body.y + (body.h - side) / 2 + pose.drop * k), side, side);
  };
  const diving = seconds >= STOOP.dive && seconds < STOOP.back;
  const striking = seconds >= STOOP.strike && seconds < STOOP.back;
  if (diving) {
    for (const trail of TRAILS) {
      ctx.globalAlpha = trail.alpha;
      place(sheets.trail, Math.max(STOOP.dive, Math.min(seconds, STOOP.strike) - trail.lag), 0);
    }
    ctx.globalAlpha = 1;
  }
  const shake = striking ? (Math.floor(seconds / 0.04) % 2 === 1 ? 2 : -2) : 0;
  place(striking && Math.floor(seconds / 0.06) % 2 === 0 ? sheets.flash : sheets.normal, seconds, shake);
  if (seconds < STOOP.dive) drawCharge(ctx, body, seconds);
  if (striking) drawSlashes(ctx, body, seconds);
}
