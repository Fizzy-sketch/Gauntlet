// How an enemy move looks when the enemy does it: 14 effects, drawn with rectangles on whole pixels. A proposal for the fight screen. Owner: Cameron (lead).
import tokens from '../../../design/tokens.json';
import { P } from '../../../src/cards/palette';
import { drawText } from '../../../src/cards/pixel-font';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const FX_IDS = [
  'fire',
  'scan',
  'logs',
  'alarm',
  'escalate',
  'lock',
  'wall',
  'packets',
  'sonic',
  'claw',
  'burrow',
  'static',
  'swarm',
  'report',
] as const;
export type FxId = (typeof FX_IDS)[number];
export type MoveKind = 'detect' | 'shield';

export const FX_MOVES: Readonly<Record<FxId, readonly string[]>> = {
  fire: ['Firestorm'],
  scan: ['Scan', 'Scan the air', 'Wide sweep', 'Deep inspection', 'Lock on'],
  logs: [
    'Log the connection',
    'Log the login',
    'Log the session',
    'Pull the logs',
    'Beam the logs',
    'Flag the request',
    'Check the token',
    'Hunt query',
    'Rollback',
  ],
  alarm: ['Alert', 'Alert the SOC', 'Raise an alarm', 'Rogue alert'],
  escalate: ['Escalate to P1'],
  lock: ['Lock the port', 'Lock every account', 'Revoke access'],
  wall: [
    'Seal the gate',
    'Add a block rule',
    'Block the source',
    'Geo-block',
    'Harden',
    'Update the rule set',
    'Containment',
  ],
  packets: ['Coil the cables', 'Kick a client', 'Drop the session', 'Null-route the source', 'Trace the route'],
  sonic: ['Squeal', 'Scream through the Wastes', 'Wail on every port'],
  claw: ['Talon strike', 'Lash out', 'Stoop', 'Hunt from above', 'Coil and strike'],
  burrow: ['Burrow', 'Dig in', 'Wings up', 'Flutter'],
  static: ['White noise'],
  swarm: ['Swarm the signal', 'Call the pack', 'All-hands call'],
  report: ['Publish the report', 'Reverse engineer'],
};

export const MOVE_FX: Readonly<Record<string, FxId>> = Object.fromEntries(
  FX_IDS.flatMap((fx) => FX_MOVES[fx].map((name) => [name, fx])),
);

export const MOVE_FX_MS = 750;
export const MOVE_FX_HIT_MS = 375;
export const MOVE_FX_STILL_MS = 250;

const HIT = MOVE_FX_HIT_MS / MOVE_FX_MS;
const STILL_AT = 0.6;
const FADE = 0.85;

export function fxFor(move: { readonly name: string; readonly kind: MoveKind }): FxId {
  return MOVE_FX[move.name] ?? (move.kind === 'shield' ? 'wall' : 'alarm');
}

interface Look {
  readonly deep: string;
  readonly base: string;
  readonly light: string;
  readonly hot: string;
}

interface Pt {
  readonly x: number;
  readonly y: number;
}

interface Scene {
  readonly ctx: CanvasRenderingContext2D;
  readonly box: Rect;
  readonly target: Rect;
  readonly kind: MoveKind;
  readonly t: number;
  readonly u: number;
  readonly c: Look;
  readonly from: Pt;
  readonly to: Pt;
  readonly mid: Pt;
}

type Draw = (s: Scene) => void;

const LOOKS: Readonly<Record<MoveKind, Look>> = {
  detect: { ...tokens.colors.damage, hot: P.mist },
  shield: { ...tokens.colors.shield, hot: P.ice },
};

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
const ease = (v: number): number => v * v * (3 - 2 * v);
const lerp = (a: number, b: number, v: number): number => a + (b - a) * v;
const blink = (t: number, rate: number): boolean => Math.floor(t * rate) % 2 === 0;

function noise(a: number, b: number): number {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function grow(r: Rect, by: number): Rect {
  return { x: r.x - by, y: r.y - by, w: r.w + 2 * by, h: r.h + 2 * by };
}

function fill(s: Scene, color: string, x: number, y: number, w: number, h: number): void {
  s.ctx.fillStyle = color;
  s.ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function dot(s: Scene, color: string, x: number, y: number, size: number): void {
  fill(s, color, x - size / 2, y - size / 2, size, size);
}

function outline(s: Scene, color: string, r: Rect, th: number): void {
  fill(s, color, r.x, r.y, r.w, th);
  fill(s, color, r.x, r.y + r.h - th, r.w, th);
  fill(s, color, r.x, r.y + th, th, r.h - 2 * th);
  fill(s, color, r.x + r.w - th, r.y + th, th, r.h - 2 * th);
}

function line(s: Scene, color: string, a: Pt, b: Pt, span: readonly [number, number], thick: number, dash = 0): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / thick));
  for (let i = Math.floor(span[0] * n); i <= Math.floor(span[1] * n); i += 1) {
    if (dash && Math.floor(i / dash) % 2 === 1) continue;
    dot(s, color, a.x + (dx * i) / n, a.y + (dy * i) / n, thick);
  }
}

function bitmap(
  s: Scene,
  rows: readonly string[],
  x: number,
  y: number,
  scale: number,
  colors: Record<string, string>,
) {
  const cells = (dx: number, dy: number, pick: (ch: string) => string | undefined): void => {
    for (const [row, text] of rows.entries()) {
      for (const [col, ch] of [...text].entries()) {
        const color = pick(ch);
        if (color) fill(s, color, x + col * scale + dx, y + row * scale + dy, scale, scale);
      }
    }
  };
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    cells(dx * s.u, dy * s.u, (ch) => (ch === '.' ? undefined : P.void));
  }
  cells(0, 0, (ch) => colors[ch]);
}

function edgePoint(r: Rect, d: number): Pt {
  const len = 2 * (r.w + r.h);
  const at = ((d % len) + len) % len;
  if (at < r.w) return { x: r.x + at, y: r.y };
  if (at < r.w + r.h) return { x: r.x + r.w, y: r.y + at - r.w };
  if (at < 2 * r.w + r.h) return { x: r.x + r.w - (at - r.w - r.h), y: r.y + r.h };
  return { x: r.x, y: r.y + r.h - (at - 2 * r.w - r.h) };
}

function chevron(s: Scene, color: string, cx: number, y: number, size: number, up: boolean): void {
  for (let i = 0; i < size; i += 1) {
    const off = up ? i : size - 1 - i;
    fill(s, color, cx - (off + 2) * s.u, y + i * s.u, 2 * s.u, s.u);
    fill(s, color, cx + off * s.u, y + i * s.u, 2 * s.u, s.u);
  }
}

function rewind(s: Scene, color: string, x: number, cy: number, size: number): void {
  for (let r = -size; r <= size; r += 1) fill(s, color, x + Math.abs(r) * s.u, cy + r * s.u, 2 * s.u, s.u);
}

function pointer(s: Scene, span: readonly [number, number]): void {
  line(s, s.c.deep, s.from, s.to, span, s.u, 2);
  line(s, s.c.light, s.from, s.to, [span[0], span[1] * 0.9], s.u, 4);
}

function landing(s: Scene, p: number): void {
  const { u, c, target: r } = s;
  const e = ease(seg(p, 0, 0.7));
  if (p < 0.12) {
    s.ctx.globalAlpha = 0.5;
    fill(s, c.hot, r.x, r.y, r.w, r.h);
    s.ctx.globalAlpha = 1;
  }
  if (p < 0.75 && blink(p, 16)) outline(s, c.base, grow(r, 2 * u), u);
  if (p < 0.8) {
    const w = r.w * lerp(0.3, 1.2, e);
    const h = r.h * lerp(0.3, 1.6, e);
    outline(s, p < 0.4 ? c.light : c.base, { x: s.to.x - w / 2, y: s.to.y - h / 2, w, h }, u);
  }
  if (p > 0.85) return;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const far = lerp(3, 22, e) * u;
    dot(s, i % 2 ? c.hot : c.light, s.to.x + Math.cos(angle) * far * 1.4, s.to.y + Math.sin(angle) * far, u * 2);
  }
}

function plate(s: Scene): void {
  const { u, c, t } = s;
  const frame = grow(s.box, 2 * u);
  const length = 2 * (frame.w + frame.h);
  const built = ease(seg(t, 0.05, HIT));
  for (let d = 0; d < built * length; d += u) {
    const p = edgePoint(frame, d);
    dot(s, d > built * length - 10 * u ? c.hot : c.base, p.x, p.y, u);
  }
  if (built < 1) return;
  outline(s, c.base, frame, u);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    dot(s, c.hot, frame.x + dx * frame.w, frame.y + dy * frame.h, 4 * u);
  }
  const sweep = seg(t, HIT, 0.85);
  if (sweep <= 0 || sweep >= 1) return;
  s.ctx.globalAlpha = 0.4;
  const at = frame.x + sweep * (frame.w + frame.h);
  for (let i = 0; i < frame.h; i += u) {
    const x = at - i;
    if (x >= frame.x && x < frame.x + frame.w - 3 * u) fill(s, c.hot, x, frame.y + i, 3 * u, u);
  }
  s.ctx.globalAlpha = 1;
}

function fire(s: Scene): void {
  const { u, t, target: r } = s;
  if (t <= HIT) {
    const run = seg(t, 0.05, HIT);
    for (let i = 7; i >= 0; i -= 1) {
      const back = ease(Math.max(0, run - i * 0.05));
      const jitter = (noise(i, Math.floor(t * 24)) - 0.5) * 5 * u;
      const size = (7 - i * 0.7) * u;
      dot(s, i < 3 ? P.orange : s.c.base, lerp(s.from.x, s.to.x, back), lerp(s.from.y, s.to.y, back) + jitter, size);
    }
    const x = lerp(s.from.x, s.to.x, ease(run));
    const y = lerp(s.from.y, s.to.y, ease(run));
    dot(s, s.c.base, x, y, 9 * u);
    dot(s, P.orange, x, y, 6 * u);
    dot(s, P.lemon, x, y, 3 * u);
    return;
  }
  const p = seg(t, HIT, 1);
  const rise = Math.sin(Math.min(1, p * 1.2) * Math.PI);
  const step = 3 * u;
  for (let x = r.x - step; x < r.x + r.w + step; x += step) {
    const h = (0.5 + 0.5 * noise(x, Math.floor(p * 18))) * rise * (r.h + 14 * u);
    if (h < u) continue;
    const base = r.y + r.h + 2 * u;
    fill(s, s.c.base, x, base - h, step, h);
    fill(s, P.orange, x + u / 2, base - h * 0.7, step - u, h * 0.7);
    fill(s, P.lemon, x + u, base - h * 0.4, step - 2 * u, h * 0.4);
  }
}

function scan(s: Scene): void {
  const { u, t, c } = s;
  const dir = Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x);
  const reach = Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);
  const run = seg(t, 0, HIT);
  const at = s.kind === 'shield' ? s.mid : s.from;
  const swing = 0.6 * Math.sin(run * Math.PI * 2.5) * (1 - run);
  for (const [lag, color, len] of [
    [0.3, c.deep, 0.8],
    [0.15, c.base, 0.9],
    [0, c.light, 1],
  ] as const) {
    const a = dir + swing * (1 - lag * 0.6) + lag * Math.sign(swing);
    const far = reach * len * ease(Math.min(1, run * 1.6));
    if (t < HIT)
      line(s, color, at, { x: at.x + Math.cos(a) * far, y: at.y + Math.sin(a) * far }, [0.05, 1], u * 2, lag ? 2 : 0);
  }
  dot(s, c.hot, at.x, at.y, 4 * u);
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  line(s, c.base, s.from, s.to, [0, 1], u * 2);
  const gap = (1 - ease(Math.min(1, p * 2.2))) * 12 * u + u;
  const brackets = grow(s.target, gap + 2 * u);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const x = brackets.x + dx * brackets.w;
    const y = brackets.y + dy * brackets.h;
    const color = p > 0.45 && blink(p, 14) ? c.hot : c.light;
    fill(s, color, dx ? x - 5 * u : x, dy ? y - 2 * u : y, 5 * u, u * 2);
    fill(s, color, dx ? x - 2 * u : x, dy ? y - 5 * u : y, u * 2, 5 * u);
  }
  dot(s, c.hot, s.to.x, s.to.y, 2 * u);
}

function scanShield(s: Scene): void {
  const { u, t, c } = s;
  const p = seg(t, 0, HIT);
  const gap = (1 - ease(p)) * 14 * u + 3 * u;
  const brackets = grow(s.box, gap);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const x = brackets.x + dx * brackets.w;
    const y = brackets.y + dy * brackets.h;
    fill(s, c.light, dx ? x - 8 * u : x, dy ? y - 2 * u : y, 8 * u, 2 * u);
    fill(s, c.light, dx ? x - 2 * u : x, dy ? y - 8 * u : y, 2 * u, 8 * u);
  }
  for (const [k, color] of [
    [0, c.base],
    [1, c.deep],
  ] as const) {
    const q = seg(t, HIT + k * 0.12, 1);
    if (q > 0 && q < 1) outline(s, color, grow(s.box, (3 + q * 18) * u), u);
  }
  plate(s);
}

const ROW_WIDTHS = [9, 6, 11, 7, 10, 5, 8, 11];

function logRows(s: Scene, panel: Rect, scroll: number, count: number, rev: boolean): void {
  const { u, c } = s;
  for (let i = 0; i < count; i += 1) {
    const k = rev ? count - 1 - i : i;
    const w = (ROW_WIDTHS[(k + scroll) % ROW_WIDTHS.length] ?? 6) * u;
    const y = panel.y + u * 2 + i * 3 * u;
    fill(s, i === (rev ? 0 : count - 1) ? c.hot : c.light, panel.x + 2 * u, y, u * 2, u * 2);
    fill(s, i === (rev ? 0 : count - 1) ? c.hot : c.base, panel.x + 6 * u, y, w, u * 2);
  }
}

function logs(s: Scene): void {
  const { u, t, c } = s;
  const panel = { x: s.from.x - 20 * u, y: s.from.y - 9 * u, w: 20 * u, h: 18 * u };
  const open = ease(seg(t, 0, 0.12));
  if (t < 0.7) {
    fill(s, P.void, panel.x - u, panel.y - u, panel.w + 2 * u, (panel.h + 2 * u) * open);
    if (open > 0.9) {
      outline(s, c.deep, panel, u);
      logRows(s, panel, Math.floor(t * 16), 5, false);
    }
  }
  for (let k = 0; k < 5; k += 1) {
    const q = seg(t, 0.15 + k * 0.05, 0.15 + k * 0.05 + 0.35);
    if (q <= 0 || q >= 1) continue;
    const row = {
      x: lerp(s.from.x, s.to.x, ease(q)) - 6 * u,
      y: lerp(s.from.y - 6 * u + k * 3 * u, s.to.y - 4 * u + k * 2 * u, ease(q)),
    };
    fill(s, c.deep, row.x - 3 * u, row.y, 3 * u, u);
    fill(s, k % 2 ? c.base : c.light, row.x, row.y, (ROW_WIDTHS[k] ?? 6) * 1.6 * u, 2 * u);
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  const list = { x: s.target.x + 2 * u, y: s.target.y + 2 * u, w: s.target.w - 4 * u, h: s.target.h - 4 * u };
  fill(s, P.void, list.x, list.y, list.w, list.h);
  outline(s, c.base, grow(s.target, u), u);
  logRows(s, list, Math.floor(p * 18), Math.min(Math.floor((list.h - u) / (3 * u)), 1 + Math.floor(p * 12)), false);
}

function logsShield(s: Scene): void {
  const { u, t, c } = s;
  plate(s);
  const column = { x: s.box.x + s.box.w - 22 * u, y: s.box.y + 6 * u, w: 20 * u, h: s.box.h - 12 * u };
  const q = ease(seg(t, 0.1, 0.3));
  if (q < 1) return;
  fill(s, P.void, column.x, column.y, column.w, column.h);
  outline(s, c.deep, column, u);
  logRows(s, column, Math.floor(-t * 14 + 40), Math.floor((column.h - 2 * u) / (3 * u)), true);
  if (t > 0.3 && t < 0.85) {
    const x = column.x - 14 * u;
    rewind(s, c.light, x, column.y + column.h / 2, 4);
    rewind(s, c.hot, x + 6 * u, column.y + column.h / 2, 4);
  }
}

function alarm(s: Scene): void {
  const { u, t, c } = s;
  const top = { x: s.mid.x, y: s.box.y + 6 * u };
  const on = blink(t, 14);
  if (t < HIT) outline(s, on ? c.base : c.deep, grow(s.box, 2 * u), u);
  fill(s, P.graphite, top.x - 7 * u, top.y, 14 * u, 2 * u);
  fill(s, P.void, top.x - 6 * u, top.y - 7 * u, 12 * u, 7 * u);
  fill(s, on ? c.base : c.deep, top.x - 5 * u, top.y - 6 * u, 10 * u, 6 * u);
  fill(s, on ? c.hot : c.light, top.x - 3 * u, top.y - 5 * u, 3 * u, 3 * u);
  if (t < 0.7) {
    const reach = (on ? 15 : 11) * u;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + (on ? 0 : Math.PI / 4);
      line(
        s,
        c.light,
        { x: top.x, y: top.y - 4 * u },
        { x: top.x + Math.cos(a) * reach, y: top.y - 4 * u + Math.sin(a) * reach },
        [0.35, 1],
        u * 2,
      );
    }
  }
  const run = seg(t, 0.15, HIT);
  const bang = { x: lerp(top.x, s.to.x, ease(run)), y: lerp(top.y - 4 * u, s.to.y, ease(run)) };
  const size = 2 * u;
  if (run > 0 && t < HIT + 0.02) {
    drawText(s.ctx, '!', bang.x - 3 * size, bang.y - 3.5 * size, c.hot, size, P.void);
    return;
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  landing(s, p);
  if (blink(p, 12)) drawText(s.ctx, '!', s.to.x - 2.5 * 3 * u, s.to.y - 3.5 * 3 * u, c.hot, 3 * u, P.void);
}

function escalate(s: Scene): void {
  const { u, t, c } = s;
  const on = blink(t, 12);
  if (t < 0.7) outline(s, on ? c.base : c.deep, grow(s.box, 2 * u), 2 * u);
  for (let k = 0; k < 3; k += 1) {
    if (t < k * 0.12) continue;
    const y = s.box.y + 22 * u - k * 8 * u;
    chevron(s, [c.deep, c.base, c.hot][k] ?? c.base, s.mid.x, y, 6, true);
  }
  const run = seg(t, 0.3, HIT);
  if (run > 0 && run < 1) {
    line(s, c.deep, s.from, s.to, [0, run], 4 * u);
    line(s, c.base, s.from, s.to, [0, run], 2 * u);
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  line(s, c.deep, s.from, s.to, [0, 1], 4 * u);
  line(s, c.base, s.from, s.to, [0, 1], 2 * u);
  landing(s, p);
  if (blink(p, 10)) drawText(s.ctx, 'P1', s.to.x - 5.5 * 2 * u, s.to.y - 3.5 * 2 * u, c.hot, 2 * u, P.void);
}

const LOCK = [
  '...SSSSSS...',
  '..SS....SS..',
  '..S......S..',
  '..S......S..',
  '..S......S..',
  'LLLLLLLLLLLL',
  'BBBBBBBBBBBB',
  'BBBBKKKKBBBB',
  'BBBBKKKKBBBB',
  'BBBBBKKBBBBB',
  'BBBBBKKBBBBB',
  'BBBBBBBBBBBB',
  'DDDDDDDDDDDD',
] as const;

function lockAt(s: Scene, at: Pt): void {
  const { u, t, c } = s;
  const scale = 2 * u;
  const fall = ease(seg(t, 0.05, HIT));
  const settle = seg(t, HIT, 0.7);
  const bounce = settle > 0 && settle < 1 ? Math.sin(settle * Math.PI) * 3 * u : 0;
  const y = at.y - 6.5 * scale - (1 - fall * fall) * 26 * u - bounce;
  const x = at.x - 6 * scale;
  if (t < HIT) line(s, c.deep, { x: at.x, y: y - 14 * u }, { x: at.x, y }, [0, 1], u, 3);
  bitmap(s, LOCK, x, y, scale, { S: c.hot, L: c.light, B: c.base, D: c.deep, K: P.void });
  if (t < HIT || t > 0.8) return;
  const q = seg(t, HIT, 0.8);
  const floor = at.y + 6.5 * scale - 2 * u;
  for (const side of [-1, 1]) {
    const reach = (8 + q * 16) * u;
    fill(s, c.light, at.x + side * reach - (side < 0 ? 5 * u : 0), floor - q * 6 * u, 5 * u, u * 2);
    fill(s, c.hot, at.x + side * reach * 0.6 - (side < 0 ? 3 * u : 0), floor, 3 * u, u * 2);
  }
}

function lock(s: Scene): void {
  lockAt(s, s.to);
  landing(s, seg(s.t, HIT, 1) * 0.5);
}

function lockShield(s: Scene): void {
  plate(s);
  lockAt(s, s.mid);
}

function wallBars(s: Scene, region: Rect, start: number): void {
  const { u, t, c } = s;
  const gap = 7 * u;
  const count = Math.max(3, Math.floor(region.w / gap));
  const step = region.w / count;
  for (let i = 0; i < count; i += 1) {
    const q = ease(seg(t, start + (i / count) * 0.22, start + (i / count) * 0.22 + 0.2));
    if (q <= 0) continue;
    const h = region.h * q;
    const x = region.x + i * step + step / 2 - 1.5 * u;
    fill(s, c.base, x, region.y, 3 * u, h);
    fill(s, c.light, x, region.y, u, h);
    fill(s, c.hot, x - u, region.y + h - 2 * u, 5 * u, 2 * u);
  }
  const bar = ease(seg(t, start + 0.28, start + 0.4));
  if (bar <= 0) return;
  for (const y of [region.y + 2 * u, region.y + region.h / 2, region.y + region.h - 3 * u]) {
    fill(s, c.deep, region.x, y, region.w * bar, 2 * u);
    fill(s, c.light, region.x, y, region.w * bar, u);
  }
  if (t > HIT && t < HIT + 0.1) outline(s, c.hot, grow(region, u), u);
}

function wall(s: Scene): void {
  pointer(s, [0, Math.min(1, seg(s.t, 0, 0.3) * 1.2)]);
  wallBars(s, grow(s.target, 2 * s.u), 0.1);
  landing(s, seg(s.t, HIT, 1) * 0.5);
}

function wallShield(s: Scene): void {
  wallBars(s, grow(s.box, 2 * s.u), 0);
  if (s.t > 0.4 && s.t < 0.8) {
    s.ctx.globalAlpha = 0.35;
    const q = seg(s.t, 0.4, 0.8);
    fill(s, s.c.hot, s.box.x + q * s.box.w, s.box.y, 4 * s.u, s.box.h);
    s.ctx.globalAlpha = 1;
  }
}

function cablePath(a: Pt, b: Pt, d: number): Pt {
  const across = Math.abs(b.x - a.x);
  if (d <= across) return { x: a.x + Math.sign(b.x - a.x) * d, y: a.y };
  return { x: b.x, y: a.y + Math.sign(b.y - a.y) * (d - across) };
}

function packetAt(s: Scene, p: Pt): void {
  const { u, c } = s;
  fill(s, P.void, p.x - 3 * u, p.y - 3 * u, 6 * u, 6 * u);
  fill(s, c.base, p.x - 2 * u, p.y - 2 * u, 4 * u, 4 * u);
  fill(s, c.hot, p.x - 2 * u, p.y - 2 * u, 4 * u, u);
}

function packets(s: Scene): void {
  const { u, t, c } = s;
  const total = Math.abs(s.to.x - s.from.x) + Math.abs(s.to.y - s.from.y);
  const drawn = ease(seg(t, 0, 0.4)) * total;
  for (let d = 0; d < drawn; d += u) {
    const p = cablePath(s.from, s.to, d);
    dot(s, c.deep, p.x, p.y, 2 * u);
    if (Math.floor(d / u) % 3 === 0) dot(s, c.light, p.x, p.y, u);
  }
  for (let k = 0; k < 5; k += 1) {
    const d = seg(t, 0.12 + k * 0.03, HIT + k * 0.03) ** 1.2 * total;
    if (d > 0 && d < total - 2 * u) packetAt(s, cablePath(s.from, s.to, d));
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  for (let k = 0; k < 4; k += 1) {
    const pile = { x: s.to.x + (k % 2 ? 5 : -5) * u, y: s.to.y + (k < 2 ? -4 : 4) * u };
    if (p > k * 0.06) packetAt(s, pile);
  }
  landing(s, p * 0.7);
}

function packetsShield(s: Scene): void {
  const { u, t, c } = s;
  const frame = grow(s.box, 3 * u);
  const length = 2 * (frame.w + frame.h);
  const drawn = ease(seg(t, 0, 0.45)) * length;
  for (let d = 0; d < drawn; d += u) {
    const p = edgePoint(frame, d);
    dot(s, c.deep, p.x, p.y, 2 * u);
    if (Math.floor(d / u) % 3 === 0) dot(s, c.light, p.x, p.y, u);
  }
  if (t > 0.3) {
    for (let k = 0; k < 6; k += 1) packetAt(s, edgePoint(frame, (k / 6) * length + (t - 0.3) * length * 0.7));
  }
  if (t > HIT) {
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      dot(s, c.hot, frame.x + dx * frame.w, frame.y + dy * frame.h, 4 * u);
    }
  }
}

function arc(s: Scene, color: string, center: Pt, radius: number, dir: number, half: number, th: number): void {
  const n = Math.max(6, Math.floor((radius * 2 * half) / th));
  for (let i = 0; i <= n; i += 1) {
    const a = dir - half + (2 * half * i) / n;
    dot(s, color, center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius, th);
  }
}

function sonic(s: Scene): void {
  const { u, t, c } = s;
  const dir = Math.atan2(s.to.y - s.from.y, s.to.x - s.from.x);
  const reach = Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);
  for (let k = 0; k < 4; k += 1) {
    const q = seg(t, k * 0.09, k * 0.09 + 0.45);
    if (q <= 0 || q >= 1) continue;
    arc(s, [c.hot, c.light, c.base, c.deep][k] ?? c.base, s.from, 5 * u + q * reach, dir, 0.55, 2 * u);
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  const jitter = blink(p, 20) ? u : -u;
  outline(s, c.base, { ...grow(s.target, 2 * u), x: s.target.x - 2 * u + jitter }, u);
  outline(s, c.light, { ...grow(s.target, 5 * u), y: s.target.y - 5 * u - jitter }, u);
  for (let k = 0; k < 2; k += 1) {
    const q = seg(p, k * 0.15, 0.6 + k * 0.15);
    if (q > 0 && q < 1) arc(s, k ? c.base : c.hot, s.to, (1 - q) * 22 * u + 4 * u, Math.PI, Math.PI, 2 * u);
  }
}

function slash(s: Scene, k: number, q: number): void {
  const { u, c } = s;
  const off = (k - 1) * 9 * u;
  const a = { x: s.to.x - 6 * u + off, y: s.to.y - 15 * u };
  const b = { x: s.to.x + 6 * u + off, y: s.to.y + 15 * u };
  const n = 40;
  for (let i = 0; i <= q * n; i += 1) {
    const bulge = Math.sin((i / n) * Math.PI);
    const x = lerp(a.x, b.x, i / n);
    const y = lerp(a.y, b.y, i / n);
    dot(s, c.base, x, y, Math.max(1, Math.round(bulge * 3 * u)));
    if (bulge > 0.4) dot(s, c.hot, x, y, Math.max(1, Math.round(bulge * u)));
  }
}

function claw(s: Scene): void {
  const { u, t, c } = s;
  if (t < HIT) {
    const run = seg(t, 0.05, 0.4);
    if (run > 0 && run < 1) {
      line(s, c.deep, s.from, s.to, [Math.max(0, run - 0.3), run], 2 * u);
      line(s, c.hot, s.from, s.to, [Math.max(0, run - 0.1), run], u);
    }
  }
  for (let k = 0; k < 3; k += 1) {
    const q = seg(t, 0.38 + k * 0.08, 0.38 + k * 0.08 + 0.12);
    if (q > 0) slash(s, k, q);
  }
  const p = seg(t, HIT, 1);
  if (p > 0) landing(s, p * 0.35);
}

function dust(s: Scene, at: Pt, wide: number, p: number): void {
  const { u, c } = s;
  for (let i = 0; i < 10; i += 1) {
    const side = i % 2 ? 1 : -1;
    const q = seg(p, (i >> 1) * 0.05, 0.8 + (i >> 1) * 0.04);
    if (q <= 0 || q >= 1) continue;
    const size = Math.round(Math.sin(q * Math.PI) * 5 * u) + u;
    const x = at.x + side * (2 + (i >> 1) * 0.2) * wide * 0.2 * q * (1 + noise(i, 3));
    const y = at.y - q * 10 * u * (0.5 + noise(i, 4));
    fill(s, [c.light, c.base, c.deep][i % 3] ?? c.base, x - size / 2, y - size, size, size);
  }
  for (let i = 0; i < 8; i += 1) {
    const q = seg(p, 0.05, 0.9);
    if (q <= 0 || q >= 1) continue;
    const vx = (noise(i, 8) - 0.5) * wide * 0.9;
    const vy = (0.5 + noise(i, 9)) * 22 * u;
    dot(s, i % 2 ? c.hot : c.light, at.x + vx * q, at.y - vy * q + 28 * u * q * q, 2 * u);
  }
}

function burrow(s: Scene): void {
  const { u, t, c } = s;
  const ground = { x: s.mid.x, y: s.box.y + s.box.h - 2 * u };
  const run = seg(t, 0, HIT);
  for (let i = 0; i < 6; i += 1) {
    const q = seg(t, i * 0.03, 0.5 + i * 0.03);
    if (q <= 0 || q >= 1) continue;
    const side = i % 2 ? 1 : -1;
    const y = s.box.y + s.box.h * (0.25 + 0.1 * (i >> 1));
    const start = s.mid.x + side * s.box.w * 0.5;
    const x = start + side * q * 14 * u;
    line(s, c.light, { x, y }, { x: x + side * 10 * u * (1 - q * 0.4), y }, [0, 1], u, 1);
  }
  dust(s, ground, s.box.w, seg(t, 0.05, 1));
  const half = s.box.w * 0.62;
  const centre = { x: s.mid.x, y: s.box.y + s.box.h * 0.8 };
  const dome = ease(seg(t, 0.2, 0.65));
  if (dome > 0) arc(s, c.base, centre, half, -Math.PI / 2, (Math.PI / 2) * dome, 2 * u);
  if (run > 0.6 && t < 0.85) arc(s, c.hot, centre, half + 3 * u, -Math.PI / 2, (Math.PI / 2) * dome, u);
}

function burrowDetect(s: Scene): void {
  const { u, t, c } = s;
  for (let i = 0; i < 6; i += 1) {
    const q = seg(t, i * 0.04, HIT + i * 0.02);
    if (q <= 0 || q >= 1) continue;
    const y = lerp(s.from.y, s.to.y, q) - Math.sin(q * Math.PI) * 26 * u;
    dot(s, i % 2 ? c.base : c.light, lerp(s.from.x, s.to.x, q), y, 4 * u);
  }
  const p = seg(t, HIT, 1);
  if (p <= 0) return;
  dust(s, { x: s.to.x, y: s.target.y + s.target.h }, s.target.w, p);
  landing(s, p * 0.6);
}

const GREYS = [P.mist, P.silver, P.grey, P.void];

function noiseCells(s: Scene, area: Rect, frame: number, density: number): void {
  const cell = 2 * s.u;
  for (let y = area.y; y < area.y + area.h; y += cell) {
    for (let x = area.x; x < area.x + area.w; x += cell) {
      const v = noise(x / cell + frame * 17, y / cell + frame * 5);
      if (v > density) continue;
      fill(s, v < density * 0.18 ? s.c.base : (GREYS[Math.floor(v * 40) % 4] ?? P.mist), x, y, cell, cell);
    }
  }
}

function staticFx(s: Scene): void {
  const { u, t, target: r } = s;
  const frame = Math.floor(t * 20);
  const run = ease(seg(t, 0.05, HIT));
  const patch = { x: 0, y: 0, w: 22 * u, h: 14 * u };
  if (t < HIT) {
    noiseCells(
      s,
      {
        ...patch,
        x: Math.round(lerp(s.from.x, s.to.x, run) - patch.w / 2),
        y: Math.round(lerp(s.from.y, s.to.y, run) - patch.h / 2),
      },
      frame,
      0.6,
    );
    return;
  }
  const p = seg(t, HIT, 1);
  const area = grow(r, 2 * u);
  noiseCells(s, area, frame, p < 0.7 ? 0.62 : 0.3);
  for (let k = 0; k < 3; k += 1) {
    const y = area.y + Math.floor(noise(k, frame) * area.h);
    fill(s, s.c.hot, area.x - 4 * u, y, area.w + 8 * u, u);
  }
  outline(s, s.c.base, area, u);
}

function swarmDots(s: Scene, total: number): void {
  const { u, t, c } = s;
  for (let i = 0; i < total; i += 1) {
    const q = seg(t, i * 0.018, i * 0.018 + 0.42);
    if (q <= 0) continue;
    const goal = {
      x: s.target.x + noise(i, 1) * s.target.w,
      y: s.target.y + noise(i, 2) * s.target.h,
    };
    const start = { x: s.from.x + (noise(i, 3) - 0.5) * 10 * u, y: s.from.y + (noise(i, 4) - 0.5) * 24 * u };
    const wobble = Math.sin(q * Math.PI * 3 + i) * 7 * u * (1 - q);
    const jitter = q >= 1 ? Math.floor(t * 14 + i) % 3 : 0;
    dot(
      s,
      [c.light, c.base, c.hot, c.deep][i % 4] ?? c.base,
      lerp(start.x, goal.x, ease(q)) + jitter * u,
      lerp(start.y, goal.y, ease(q)) + wobble,
      3 * u,
    );
  }
}

function swarm(s: Scene): void {
  swarmDots(s, 20);
  const p = seg(s.t, 0.5, 1);
  if (p > 0 && p < 0.5) outline(s, s.c.base, grow(s.target, 2 * s.u), s.u);
}

function swarmShield(s: Scene): void {
  const { u, t, c } = s;
  plate(s);
  const frame = grow(s.box, 2 * u);
  const length = 2 * (frame.w + frame.h);
  for (let i = 0; i < 16; i += 1) {
    const q = ease(seg(t, i * 0.015, i * 0.015 + 0.4));
    if (q <= 0) continue;
    const slot = edgePoint(frame, (i / 16) * length + (t > 0.4 ? (t - 0.4) * length * 0.25 : 0));
    const angle = (i / 16) * Math.PI * 2;
    const out = (1 - q) * 46 * u;
    dot(
      s,
      [c.light, c.base, c.hot, c.deep][i % 4] ?? c.base,
      slot.x + Math.cos(angle) * out,
      slot.y + Math.sin(angle) * out,
      3 * u,
    );
  }
}

function sheet(s: Scene, x: number, y: number, flip: number): void {
  const { u, c } = s;
  const w = Math.max(2 * u, Math.round(10 * u * Math.abs(flip)));
  const h = 13 * u;
  fill(s, P.void, x - w / 2 - u, y - h / 2 - u, w + 2 * u, h + 2 * u);
  fill(s, P.mist, x - w / 2, y - h / 2, w, h);
  if (w < 6 * u) return;
  fill(s, c.base, x - w / 2, y - h / 2, w, 3 * u);
  for (const [dy, len] of [
    [5, 6],
    [7, 6],
    [9, 4],
  ] as const) {
    fill(s, P.grey, x - w / 2 + 2 * u, y - h / 2 + dy * u, Math.min(len * u, w - 4 * u), u);
  }
}

function report(s: Scene): void {
  const { u, t, c } = s;
  for (let k = 2; k >= 0; k -= 1) {
    const q = seg(t, 0.05 + k * 0.08, 0.45 + k * 0.08);
    if (q <= 0) continue;
    const e = ease(q);
    const lift = Math.sin(q * Math.PI) * 16 * u;
    const landed = q >= 1;
    const x = lerp(s.from.x, s.to.x + (k - 1) * 3 * u, e);
    const y = lerp(s.from.y - 2 * u, s.to.y + (k - 1) * 2 * u, e) - lift;
    sheet(s, x, y, landed ? 1 : Math.cos(q * Math.PI * 3));
  }
  const p = seg(t, 0.62, 1);
  if (p <= 0) return;
  const stamp = { x: s.to.x - 9 * u, y: s.to.y - 5 * u, w: 18 * u, h: 10 * u };
  if (blink(p, 14) || p > 0.5) {
    fill(s, P.void, stamp.x - u, stamp.y - u, stamp.w + 2 * u, stamp.h + 2 * u);
    fill(s, c.base, stamp.x, stamp.y, stamp.w, stamp.h);
    const [l, r] = [stamp.x + 5 * u, stamp.x + stamp.w - 5 * u];
    line(s, c.hot, { x: l, y: stamp.y + 2 * u }, { x: r, y: stamp.y + stamp.h - 2 * u }, [0, 1], 2 * u);
    line(s, c.hot, { x: r, y: stamp.y + 2 * u }, { x: l, y: stamp.y + stamp.h - 2 * u }, [0, 1], 2 * u);
  }
}

const DETECT: Readonly<Record<FxId, Draw>> = {
  fire,
  scan,
  logs,
  alarm,
  escalate,
  lock,
  wall,
  packets,
  sonic,
  claw,
  burrow: burrowDetect,
  static: staticFx,
  swarm,
  report,
};

const SHIELD: Readonly<Partial<Record<FxId, Draw>>> = {
  scan: scanShield,
  logs: logsShield,
  lock: lockShield,
  wall: wallShield,
  packets: packetsShield,
  burrow,
  swarm: swarmShield,
};

export function drawMoveFx(
  ctx: CanvasRenderingContext2D,
  fx: FxId,
  kind: MoveKind,
  box: Rect,
  target: Rect,
  t: number,
): void {
  if (!(t >= 0 && t < 1)) return;
  if (t > FADE && Math.floor((t - FADE) * 60) % 2 === 1) return;
  const u = Math.max(1, Math.round(box.w / 72));
  const mid = { x: Math.round(box.x + box.w / 2), y: Math.round(box.y + box.h / 2) };
  const s: Scene = {
    ctx,
    box,
    target,
    t,
    u,
    c: LOOKS[kind],
    kind,
    mid,
    from: { x: Math.round(box.x + box.w * 0.15), y: Math.round(box.y + box.h * 0.45) },
    to: { x: Math.round(target.x + target.w / 2), y: Math.round(target.y + target.h / 2) },
  };
  const draw = kind === 'shield' ? (SHIELD[fx] ?? plate) : DETECT[fx];
  draw(s);
  ctx.globalAlpha = 1;
}

export function drawMoveFxStill(
  ctx: CanvasRenderingContext2D,
  fx: FxId,
  kind: MoveKind,
  box: Rect,
  target: Rect,
): void {
  drawMoveFx(ctx, fx, kind, box, target, STILL_AT);
}
