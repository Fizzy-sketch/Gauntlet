// What the player reads and clicks on the world map: the stop keys, their shadow on the ground, the marker of the player and the ring of the next fight (DESIGN.md, D-76). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { fillRect } from './components';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE } from './icons';
import { drawKey, type KeyState } from './key-button';
import type { Rect } from './layout';
import { drawText, lineHeight } from './text';

export type StopState = 'locked' | 'current' | 'cleared';
export type StopKeyKind = 'battle' | 'mini-boss';

const LIP = tokens.shadow.lip;
const SHADOW_DROP = 4;
const SHADOW_ALPHA = 0.45;
const RING_COLORS = [F.sand, F.cookies.base, F.ink];
const MARKER_COLORS: Readonly<Record<string, string>> = {
  '#': F.ink,
  l: F.cookies.light,
  g: F.cookies.base,
  a: F.cookies.deep,
};
const KEY_OF: Readonly<Record<StopState, KeyState>> = { locked: 'disabled', current: 'hover', cleared: 'idle' };
const MARK_OF: Readonly<Record<StopState, string>> = {
  locked: F.key.offText,
  current: F.key.text,
  cleared: F.cover.light,
};

// The face of a stop key. The key takes 1 dp more on each side for its outline, and its lip below.
export const STOP_KEY: Readonly<Record<StopKeyKind, { readonly w: number; readonly h: number }>> = {
  battle: { w: 13, h: 12 },
  'mini-boss': { w: 16, h: 16 },
};

// biome-ignore format: pixel rows are laid out by hand
const CHECK = [
  '......#',
  '#....##',
  '##..##.',
  '.####..',
  '..##...',
];

// biome-ignore format: pixel rows are laid out by hand
const MARKER = [
  '..#########..',
  '.#lllllllll#.',
  '#llgggggggga#',
  '#lggg###ggga#',
  '#lggg###ggga#',
  '#lggg###ggga#',
  '#lggggggggga#',
  '.#gggggggga#.',
  '..#gggggga#..',
  '...#gggga#...',
  '....#gga#....',
  '.....#a#.....',
  '......#......',
];
export const MARKER_TIP = { x: 6, y: MARKER.length - 1 };

function drawRows(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  x: number,
  y: number,
  colorOf: (char: string) => string | undefined,
): void {
  rows.forEach((row, dy) => {
    [...row].forEach((char, dx) => {
      const color = colorOf(char);
      if (color) fillRect(ctx, { x: x + dx, y: y + dy, w: 1, h: 1 }, color);
    });
  });
}

// All that a raised key covers: its face, its outline and its lip.
export function keyBounds(face: Rect): Rect {
  return { x: face.x - 1, y: face.y - 1, w: face.w + 2, h: face.h + 2 + LIP };
}

// The shadow that a raised thing throws on the map. It starts under the thing, so a thing that lifts leaves no gap.
export function drawGroundShadow(ctx: CanvasRenderingContext2D, bounds: Rect): void {
  const before = ctx.globalAlpha;
  const foot = bounds.y + bounds.h;
  ctx.globalAlpha = before * SHADOW_ALPHA;
  fillRect(ctx, { x: bounds.x, y: bounds.y + SHADOW_DROP, w: bounds.w, h: bounds.h - 1 }, F.ink);
  fillRect(ctx, { x: bounds.x + 1, y: foot + SHADOW_DROP - 1, w: bounds.w - 2, h: 1 }, F.ink);
  ctx.globalAlpha = before;
}

export function drawStopKey(
  ctx: CanvasRenderingContext2D,
  face: Rect,
  kind: StopKeyKind,
  state: StopState,
  label: string,
): void {
  drawKey(ctx, face, KEY_OF[state]);
  const color = MARK_OF[state];
  const middle = face.x + Math.floor(face.w / 2);
  if (state === 'cleared') {
    const [first = ''] = CHECK;
    const x = middle - Math.floor(first.length / 2);
    const y = face.y + Math.floor((face.h - CHECK.length) / 2);
    drawRows(ctx, CHECK, x, y, (char) => (char === '#' ? color : undefined));
  } else if (kind === 'mini-boss') {
    drawIcon(ctx, 'skull', face.x + (face.w - ICON_SIZE) / 2, face.y + (face.h - ICON_SIZE) / 2, color);
  } else {
    drawText(ctx, label, middle, face.y + Math.round((face.h - lineHeight('body')) / 2), 'body', color, 'center');
  }
}

export function drawHereRing(ctx: CanvasRenderingContext2D, around: Rect, gap: number): void {
  RING_COLORS.forEach((color, i) => {
    const by = gap + i;
    const r = { x: around.x - by, y: around.y - by, w: around.w + 2 * by, h: around.h + 2 * by };
    fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: 1 }, color);
    fillRect(ctx, { x: r.x, y: r.y + r.h - 1, w: r.w, h: 1 }, color);
    fillRect(ctx, { x: r.x, y: r.y, w: 1, h: r.h }, color);
    fillRect(ctx, { x: r.x + r.w - 1, y: r.y, w: 1, h: r.h }, color);
  });
}

let marker: HTMLCanvasElement | null = null;

// The marker of the player. Its tip is at (x, y). It is painted once to a bitmap and copied after that.
export function drawHereMarker(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const left = Math.round(x) - MARKER_TIP.x;
  const top = Math.round(y) - MARKER_TIP.y;
  // Without a page to make a canvas (the tests), the marker is painted pixel by pixel.
  if (typeof document === 'undefined') {
    drawRows(ctx, MARKER, left, top, (char) => MARKER_COLORS[char]);
    return;
  }
  if (!marker) {
    marker = document.createElement('canvas');
    marker.width = MARKER[0]?.length ?? 0;
    marker.height = MARKER.length;
    const own = marker.getContext('2d');
    if (!own) throw new Error('2D canvas unavailable');
    drawRows(own, MARKER, 0, 0, (char) => MARKER_COLORS[char]);
  }
  ctx.drawImage(marker, left, top);
}
