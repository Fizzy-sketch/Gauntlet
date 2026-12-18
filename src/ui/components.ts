// Shared UI pieces drawn on the frame canvas (DESIGN.md, Components and Elevation). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import type { Rect } from './layout';
import { drawText, lineHeight } from './text';

const C = tokens.colors;
const LIP = tokens.shadow.lip;
export const DIM_UNSELECTED = 0.35;
const MORE_TAB = { w: 28, h: 20 };

export interface LayoutProbe {
  container(r: Rect): void;
}

let probe: LayoutProbe | null = null;
export const BUTTON_H = tokens.components['button-primary'].height;

export type ButtonKind = 'primary' | 'confirm' | 'buy' | 'danger' | 'neutral';

export interface ButtonLook {
  readonly fill: string;
  readonly lip: string;
  readonly text: string;
  readonly off?: string;
  readonly offText?: string;
}

export interface PanelLook {
  readonly fill: string;
  readonly ink: string;
}

const BUTTON_LOOK: Record<ButtonKind, ButtonLook> = {
  primary: { fill: C.primary, lip: C.shield.deep, text: C.ink },
  confirm: { fill: C.health.base, lip: C.health.deep, text: C.ink },
  buy: { fill: C.currency.base, lip: C.currency.deep, text: C.ink },
  danger: { fill: C.damage.deep, lip: C.ink, text: C['text-strong'] },
  neutral: { fill: C['surface-raised'], lip: C.ink, text: C['text-strong'] },
};

// A stepped corner: the 2 dp chamfer of DESIGN.md, Shapes, drawn as a cross of two rectangles.
function slab(ctx: CanvasRenderingContext2D, r: Rect, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(r.x + 1, r.y, r.w - 2, r.h);
  ctx.fillRect(r.x, r.y + 1, r.w, r.h - 2);
}

function grow(r: Rect, by: number): Rect {
  return { x: r.x - by, y: r.y - by, w: r.w + 2 * by, h: r.h + 2 * by };
}

export function fillRect(ctx: CanvasRenderingContext2D, r: Rect, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

export function dimRect(ctx: CanvasRenderingContext2D, r: Rect, amount: number = DIM_UNSELECTED): void {
  ctx.globalAlpha = amount;
  fillRect(ctx, r, C.ink);
  ctx.globalAlpha = 1;
}

export function setLayoutProbe(next: LayoutProbe | null): void {
  probe = next;
}

export function fillPanel(ctx: CanvasRenderingContext2D, r: Rect, color: string): void {
  probe?.container(r);
  fillRect(ctx, r, color);
}

export function clipTo(ctx: CanvasRenderingContext2D, r: Rect, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  draw();
  ctx.restore();
}

export function drawMoreTabs(ctx: CanvasRenderingContext2D, area: Rect, left: number, right: number): void {
  const y = area.y + Math.round((area.h - MORE_TAB.h) / 2);
  const tabs = [
    { count: left, x: area.x, text: `< ${left}` },
    { count: right, x: area.x + area.w - MORE_TAB.w, text: `${right} >` },
  ];
  for (const tab of tabs) {
    if (tab.count <= 0) continue;
    const r = { x: tab.x, y, w: MORE_TAB.w, h: MORE_TAB.h };
    slab(ctx, grow(r, 1), C['text-strong']);
    probe?.container(r);
    slab(ctx, r, C.ink);
    const top = r.y + Math.round((r.h - lineHeight('label')) / 2);
    drawText(ctx, tab.text, r.x + r.w / 2, top, 'label', C['text-strong'], 'center');
  }
}

export function drawPanel(ctx: CanvasRenderingContext2D, r: Rect, title?: string, look?: PanelLook): void {
  slab(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 + LIP }, look?.ink ?? C.ink);
  probe?.container(r);
  slab(ctx, r, look?.fill ?? C.surface);
  if (title)
    drawText(ctx, title.toUpperCase(), r.x + tokens.spacing.md, r.y + tokens.spacing.sm, 'label', C['text-muted']);
}

export function drawWell(ctx: CanvasRenderingContext2D, r: Rect, value: string, color: string): void {
  fillPanel(ctx, r, C.ink);
  const top = r.y + Math.round((r.h - lineHeight('heading')) / 2);
  drawText(ctx, value, r.x + r.w - tokens.spacing.sm, top, 'heading', color, 'right');
}

// A held button is still down and greyed out: a second press on it does nothing yet.
const HELD_WASH = 0.55;

export function washHeld(ctx: CanvasRenderingContext2D, face: Rect): void {
  ctx.globalAlpha = HELD_WASH;
  slab(ctx, face, C['text-muted']);
  ctx.globalAlpha = 1;
}

// Returns the face, which moves down by the lip while the button is pressed or held.
export function drawButton(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  label: string,
  kind: ButtonKind,
  state: 'idle' | 'pressed' | 'held' | 'disabled' = 'idle',
  custom?: ButtonLook,
): Rect {
  const look = custom ?? BUTTON_LOOK[kind];
  const down = state === 'pressed' || state === 'held' ? LIP : 0;
  const face = { x: r.x, y: r.y + down, w: r.w, h: r.h };
  const disabled = state === 'disabled';
  slab(ctx, { ...grow(face, 1), h: face.h + 2 + (down || disabled ? 0 : LIP) }, C.ink);
  if (!down && !disabled) slab(ctx, { ...face, y: face.y + LIP }, look.lip);
  probe?.container(face);
  slab(ctx, face, disabled ? (look.off ?? C.surface) : look.fill);
  const top = face.y + Math.round((face.h - lineHeight('label')) / 2);
  drawText(
    ctx,
    label.toUpperCase(),
    face.x + face.w / 2,
    top,
    'label',
    disabled ? (look.offText ?? C.line) : look.text,
    'center',
  );
  if (state === 'held') washHeld(ctx, face);
  return face;
}

export function drawFocusRing(ctx: CanvasRenderingContext2D, r: Rect): void {
  ctx.fillStyle = C['text-strong'];
  for (const edge of edges(grow(r, 2))) ctx.fillRect(edge.x, edge.y, edge.w, edge.h);
  ctx.fillStyle = C.ink;
  for (const edge of edges(grow(r, 1))) ctx.fillRect(edge.x, edge.y, edge.w, edge.h);
}

function edges(r: Rect): readonly Rect[] {
  return [
    { x: r.x, y: r.y, w: r.w, h: 1 },
    { x: r.x, y: r.y + r.h - 1, w: r.w, h: 1 },
    { x: r.x, y: r.y, w: 1, h: r.h },
    { x: r.x + r.w - 1, y: r.y, w: 1, h: r.h },
  ];
}

export function drawBanner(ctx: CanvasRenderingContext2D, area: Rect, text: string): void {
  const h = lineHeight('display') + 2 * tokens.spacing.sm;
  const band = { x: area.x, y: area.y + Math.round((area.h - h) / 2), w: area.w, h };
  fillPanel(ctx, band, C.ink);
  drawText(
    ctx,
    text.toUpperCase(),
    band.x + band.w / 2,
    band.y + tokens.spacing.sm,
    'display',
    C['text-strong'],
    'center',
  );
}
