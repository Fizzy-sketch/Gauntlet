// The rooms of the merchant's freighter, seen from the counter (DESIGN.md, D-91, D-94). The store has a steel bulkhead,
// cargo on a shelf and a string of festive lights. The hold, where the crates are sold, is darker: a hazard beam, stacked
// cargo and a crate on a hook. Both have two portholes on the night sea.
// A room is three layers of bitmaps: the room itself, the sea in a porthole at each height, and the bulbs at each step.
// Owner: Cameron (aqua).
import { P } from '../cards/palette';

export const CABIN = { w: 424, h: 86 } as const;

const PANEL_W = 53;
const PORTHOLES = [
  { x: 132, y: 57 },
  { x: 238, y: 57 },
] as const;
const SHELF = { x: 300, y: 68, w: 120 } as const;
const LIGHTS = { top: 8, span: 106, step: 18, sag: 18 } as const;
const BULBS: Readonly<Record<CabinRoom, readonly string[]>> = {
  store: [P.red, P.gold, P.green, P.cyan, P.pink],
  hold: [P.gold, P.orange, P.magenta],
};
const GLOW = 0.22;
const BULB_BAND = 26;
const VIEW = 8;
const HORIZON = 2;
// The colors of the bulbs step one bulb to the right, and the sea rises and falls by a pixel as the ship rolls.
const LIGHT_STEP_MS = 600;
const SWELL_MS = 1000;
const SWELL = 1.4;
const QUESTION = ['###', '..#', '.#.', '...', '.#.'] as const;

export type CabinRoom = 'store' | 'hold';

export interface CabinPose {
  readonly lights: number;
  readonly sea: number;
}

const bitmaps = new Map<string, HTMLCanvasElement>();

/** What moves in the room at a time. With `calm` (reduced motion) nothing moves. */
export function cabinPose(timeMs: number, room: CabinRoom, calm: boolean): CabinPose {
  if (calm) return { lights: 0, sea: 0 };
  return {
    lights: Math.floor(timeMs / LIGHT_STEP_MS) % BULBS[room].length,
    sea: Math.round(Math.sin(timeMs / SWELL_MS) * SWELL),
  };
}

type Ctx = CanvasRenderingContext2D;

function fill(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function disc(ctx: Ctx, cx: number, cy: number, r: number, color: string, from = -r, to = r): void {
  for (let dy = from; dy <= to; dy += 1) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.4);
    fill(ctx, cx - half, cy + dy, 2 * half + 1, 1, color);
  }
}

function porthole(ctx: Ctx, cx: number, cy: number): void {
  disc(ctx, cx, cy, 13, P.void);
  disc(ctx, cx, cy, 12, P.grey);
  disc(ctx, cx, cy, 10, P.graphite);
  disc(ctx, cx, cy, 9, P.void);
  for (const [dx, dy] of [
    [-11, 0],
    [11, 0],
    [0, -11],
    [0, 11],
  ] as const) {
    fill(ctx, cx + dx, cy + dy, 1, 1, P.silver);
  }
}

// One row of the round view, cut to the glass.
function row(ctx: Ctx, dy: number, from: number, to: number, color: string): void {
  if (Math.abs(dy) > VIEW) return;
  const half = Math.floor(Math.sqrt(VIEW * VIEW - dy * dy) + 0.4);
  const left = Math.max(from, -half);
  const right = Math.min(to, half);
  if (right >= left) fill(ctx, VIEW + left, VIEW + dy, right - left + 1, 1, color);
}

function seaView(ctx: Ctx, level: number): void {
  const horizon = HORIZON + level;
  disc(ctx, VIEW, VIEW, VIEW, P.night);
  disc(ctx, VIEW, VIEW, VIEW, P.sapphire, horizon, VIEW);
  row(ctx, horizon, -7, 7, P.sky);
  row(ctx, horizon + 3, -5, -1, P.azure);
  row(ctx, horizon + 5, 0, 3, P.azure);
  fill(ctx, VIEW + 2, VIEW - 6, 3, 3, P.lemon);
  fill(ctx, VIEW - 5, VIEW - 3, 1, 1, P.lilac);
  fill(ctx, VIEW - 2, VIEW - 6, 1, 1, P.lilac);
}

function gift(
  ctx: Ctx,
  x: number,
  floor: number,
  size: { w: number; h: number },
  colors: { face: string; shade: string; ribbon: string },
): void {
  const { w, h } = size;
  const y = floor - h;
  const mid = x + Math.floor(w / 2) - 1;
  fill(ctx, x - 1, y - 1, w + 2, h + 1, P.void);
  fill(ctx, x, y, w, h, colors.face);
  fill(ctx, x + w - 3, y, 3, h, colors.shade);
  fill(ctx, x, y, w, 2, colors.shade);
  fill(ctx, mid, y, 3, h, colors.ribbon);
  fill(ctx, x, y + Math.floor(h / 2), w, 2, colors.ribbon);
  fill(ctx, mid - 3, y - 3, 3, 3, colors.ribbon);
  fill(ctx, mid + 3, y - 3, 3, 3, colors.ribbon);
  fill(ctx, mid, y - 2, 3, 2, P.void);
}

function crate(ctx: Ctx, x: number, floor: number, w: number, h: number, marked = false): void {
  const y = floor - h;
  fill(ctx, x - 1, y - 1, w + 2, h + 1, P.void);
  fill(ctx, x, y, w, h, P.rust);
  fill(ctx, x, y, w, 1, P.orange);
  ctx.globalAlpha = 0.35;
  for (let at = 3; at < h; at += 4) fill(ctx, x, y + at, w, 1, P.void);
  ctx.globalAlpha = 1;
  fill(ctx, x, y, 2, h, P.amber);
  fill(ctx, x + w - 2, y, 2, h, P.amber);
  if (!marked) return;
  const left = x + Math.floor(w / 2) - 1;
  const top = y + Math.floor((h - QUESTION.length) / 2);
  fill(ctx, left - 2, top - 2, 7, QUESTION.length + 4, P.void);
  QUESTION.forEach((line, dy) => {
    for (let dx = 0; dx < line.length; dx += 1) {
      if (line[dx] === '#') fill(ctx, left + dx, top + dy, 1, 1, P.gold);
    }
  });
}

function cookieJar(ctx: Ctx, x: number, floor: number): void {
  const y = floor - 16;
  fill(ctx, x - 1, y + 2, 13, 14, P.void);
  fill(ctx, x, y + 3, 11, 13, P.navy);
  fill(ctx, x + 1, y + 4, 1, 10, P.ice);
  fill(ctx, x + 2, y, 7, 3, P.grey);
  fill(ctx, x + 2, y, 7, 1, P.silver);
  for (const [dx, dy] of [
    [3, 12],
    [6, 11],
    [4, 8],
    [7, 7],
    [3, 5],
  ] as const) {
    fill(ctx, x + dx, y + dy, 3, 3, P.gold);
    fill(ctx, x + dx + 1, y + dy + 1, 1, 1, P.amber);
  }
}

function bulkhead(ctx: Ctx): void {
  const { w, h } = CABIN;
  fill(ctx, 0, 0, w, h, P.dusk);
  for (let x = 0; x < w; x += 2) fill(ctx, x, ((x * 7) % 5) * 17 + 9, 1, 1, P.navy);
  for (let x = PANEL_W - 1; x < w; x += PANEL_W) {
    fill(ctx, x, 0, 1, h, P.night);
    fill(ctx, x + 1, 0, 1, h, P.navy);
    for (let y = 12; y < h; y += 12) fill(ctx, x - 2, y, 1, 1, P.slate);
  }
  fill(ctx, 0, 0, w, 5, P.navy);
  fill(ctx, 0, 5, w, 1, P.night);
  for (let x = 4; x < w; x += 8) fill(ctx, x, 2, 1, 1, P.steel);
  fill(ctx, 0, h - 4, w, 4, P.deep);
  fill(ctx, 0, h - 4, w, 1, P.indigo);
}

function shelf(ctx: Ctx): void {
  const { x, y, w } = SHELF;
  fill(ctx, x - 1, y - 1, w + 2, 5, P.void);
  fill(ctx, x, y, w, 3, P.rust);
  fill(ctx, x, y, w, 1, P.orange);
  fill(ctx, x + 8, y + 4, 2, 5, P.graphite);
  fill(ctx, x + w - 10, y + 4, 2, 5, P.graphite);
  crate(ctx, x + 4, y, 20, 13);
  gift(ctx, x + 30, y, { w: 15, h: 12 }, { face: P.green, shade: P.forest, ribbon: P.red });
  cookieJar(ctx, x + 52, y);
  gift(ctx, x + 70, y, { w: 13, h: 16 }, { face: P.amethyst, shade: P.plum, ribbon: P.gold });
  crate(ctx, x + 90, y, 24, 10);
  gift(ctx, x + 96, y - 10, { w: 12, h: 9 }, { face: P.red, shade: P.crimson, ribbon: P.mist });
}

function hold(ctx: Ctx): void {
  const { w, h } = CABIN;
  fill(ctx, 0, 0, w, h, P.deep);
  for (let x = 0; x < w; x += 2) fill(ctx, x, ((x * 7) % 5) * 17 + 9, 1, 1, P.dusk);
  for (let x = PANEL_W - 2; x < w; x += PANEL_W) {
    fill(ctx, x, 0, 3, h, P.night);
    fill(ctx, x + 3, 0, 1, h, P.dusk);
    for (let y = 12; y < h; y += 12) fill(ctx, x + 1, y, 1, 1, P.graphite);
  }
  fill(ctx, 0, 0, w, 5, P.night);
  for (let x = -5; x < w; x += 12) {
    for (let y = 0; y < 5; y += 1) fill(ctx, x + y, y, 6, 1, P.amber);
  }
  fill(ctx, 0, 5, w, 1, P.void);
  fill(ctx, 0, h - 4, w, 4, P.night);
  fill(ctx, 0, h - 4, w, 1, P.plum);
}

function cargo(ctx: Ctx): void {
  const floor = CABIN.h;
  crate(ctx, 300, floor, 30, 24, true);
  crate(ctx, 332, floor, 26, 18);
  crate(ctx, 360, floor, 34, 28, true);
  crate(ctx, 396, floor, 24, 20);
  crate(ctx, 304, floor - 24, 22, 14);
  gift(ctx, 338, floor - 18, { w: 14, h: 11 }, { face: P.green, shade: P.forest, ribbon: P.red });
  crate(ctx, 366, floor - 28, 22, 13);
  gift(ctx, 401, floor - 20, { w: 13, h: 12 }, { face: P.amethyst, shade: P.plum, ribbon: P.gold });
  const hook = { x: 344, top: 6, crate: 26 };
  for (let y = hook.top; y < hook.crate - 6; y += 2) fill(ctx, hook.x, y, 1, 1, P.grey);
  fill(ctx, hook.x - 1, hook.crate - 6, 3, 2, P.silver);
  for (let step = 0; step < 4; step += 1) {
    fill(ctx, hook.x - 1 - 2 * step, hook.crate - 4 + step, 2, 1, P.graphite);
    fill(ctx, hook.x + 1 + 2 * step, hook.crate - 4 + step, 2, 1, P.graphite);
  }
  crate(ctx, hook.x - 10, hook.crate + 15, 21, 15, true);
}

function wire(ctx: Ctx): void {
  const { top, span, sag } = LIGHTS;
  for (let x = 0; x < CABIN.w; x += 1) {
    const along = (x % span) / span;
    fill(ctx, x, top + Math.round(sag * along * (1 - along)), 1, 1, P.graphite);
    if (x % span === 0) fill(ctx, x - 1, top - 2, 3, 3, P.grey);
  }
}

function bulbs(ctx: Ctx, colors: readonly string[], shift: number): void {
  const { top, span, step, sag } = LIGHTS;
  for (let x = step / 2; x < CABIN.w; x += step) {
    const along = (x % span) / span;
    const y = top + Math.round(sag * along * (1 - along));
    const at = Math.floor(x / step) - shift;
    const color = colors[((at % colors.length) + colors.length) % colors.length] ?? P.gold;
    ctx.globalAlpha = GLOW;
    disc(ctx, x, y + 3, 4, color);
    ctx.globalAlpha = 1;
    fill(ctx, x - 1, y + 1, 3, 4, color);
    fill(ctx, x - 1, y + 1, 1, 1, P.mist);
  }
}

function bitmap(key: string, w: number, h: number, pixel: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const cached = bitmaps.get(`${key}|${pixel}`);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * pixel);
  canvas.height = Math.round(h * pixel);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.scale(pixel, pixel);
  paint(ctx);
  bitmaps.set(`${key}|${pixel}`, canvas);
  return canvas;
}

/** Draws a room with its top-left at (x, y). `pixel` is how many screen pixels one design pixel covers. */
export function drawCabin(ctx: Ctx, x: number, y: number, pixel: number, room: CabinRoom, pose: CabinPose): void {
  const walls = bitmap(room, CABIN.w, CABIN.h, pixel, (layer) => {
    if (room === 'hold') hold(layer);
    else bulkhead(layer);
    for (const at of PORTHOLES) porthole(layer, at.x, at.y);
    if (room === 'hold') cargo(layer);
    else shelf(layer);
    wire(layer);
  });
  const view = 2 * VIEW + 1;
  const sea = bitmap(`sea|${pose.sea}`, view, view, pixel, (layer) => seaView(layer, pose.sea));
  const lit = bitmap(`${room}|lights|${pose.lights}`, CABIN.w, BULB_BAND, pixel, (layer) =>
    bulbs(layer, BULBS[room], pose.lights),
  );
  ctx.drawImage(walls, x, y, CABIN.w, CABIN.h);
  for (const at of PORTHOLES) ctx.drawImage(sea, x + at.x - VIEW, y + at.y - VIEW, view, view);
  ctx.drawImage(lit, x, y, CABIN.w, BULB_BAND);
}
