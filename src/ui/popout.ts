// The frame of a popout that is not part of a fight (the deck of the run, the pause menu), in the look of the popouts of the fight, and the menu icon (DESIGN.md, D-80). Owner: Cameron (lead).
import { fillRect } from './components';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE, type IconName } from './icons';
import { drawKey, type KeyState } from './key-button';
import type { Rect } from './layout';
import { drawText, lineHeight } from './text';

export const POPOUT_HEAD = 30;
export const POPOUT_EDGE = 2;
const PAD = 8;
const CLOSE = { w: 28, h: 22 };
// biome-ignore format: pixel rows are laid out by hand
const MENU_ICON = [
  '............',
  '.##########.',
  '.##########.',
  '............',
  '............',
  '.##########.',
  '.##########.',
  '............',
  '............',
  '.##########.',
  '.##########.',
  '............',
];

export function drawMenuIcon(ctx: CanvasRenderingContext2D, face: Rect, color: string = F.strong): void {
  const x = face.x + Math.round((face.w - ICON_SIZE) / 2);
  const y = face.y + Math.round((face.h - ICON_SIZE) / 2);
  ctx.fillStyle = color;
  MENU_ICON.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) if (row[dx] === '#') ctx.fillRect(x + dx, y + dy, 1, 1);
  });
}

export function popoutClose(pop: Rect): Rect {
  return { x: pop.x + pop.w - POPOUT_EDGE - 4 - CLOSE.w, y: pop.y + POPOUT_EDGE + 2, ...CLOSE };
}

export function drawPopoutFrame(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  title: string,
  icon: IconName | 'menu',
  close: KeyState,
): void {
  fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, F.ink);
  fillRect(ctx, r, F.surface);
  fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: POPOUT_EDGE }, F.frame.lit);
  fillRect(ctx, { x: r.x, y: r.y, w: POPOUT_EDGE, h: r.h }, F.frame.lit);
  fillRect(ctx, { x: r.x, y: r.y + r.h - POPOUT_EDGE, w: r.w, h: POPOUT_EDGE }, F.frame.edge);
  fillRect(ctx, { x: r.x + r.w - POPOUT_EDGE, y: r.y, w: POPOUT_EDGE, h: r.h }, F.frame.edge);
  const head = { x: r.x + POPOUT_EDGE, y: r.y + POPOUT_EDGE, w: r.w - 2 * POPOUT_EDGE, h: POPOUT_HEAD - POPOUT_EDGE };
  fillRect(ctx, head, F.ink);
  const mark = { x: head.x + PAD, y: head.y + Math.round((head.h - ICON_SIZE) / 2), w: ICON_SIZE, h: ICON_SIZE };
  if (icon === 'menu') drawMenuIcon(ctx, mark);
  else drawIcon(ctx, icon, mark.x, mark.y, F.bandwidth.light);
  const top = head.y + Math.round((head.h - lineHeight('label')) / 2);
  drawText(ctx, title, mark.x + ICON_SIZE + PAD, top, 'label', F.strong);
  const face = drawKey(ctx, popoutClose(r), close);
  drawIcon(ctx, 'close', face.x + (face.w - ICON_SIZE) / 2, face.y + (face.h - ICON_SIZE) / 2, F.strong);
}
