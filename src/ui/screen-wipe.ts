// The wipe between the map and a fight or the shop: a target frame closes over the old screen, the screens change under it, and it opens on the new one (DESIGN.md, Motion). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { P } from '../cards/palette';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE, type IconName } from './icons';
import { reducedMotion } from './motion';
import { GRID_H, GRID_W, type Point } from './viewport';

export type WipeStage = 'close' | 'open';
export type WipeTone = 'fight' | 'shop' | 'won' | 'lost' | 'left';

export interface WipeLook {
  readonly fill: string;
  readonly lit: string;
  readonly icon?: IconName;
}

export interface WipeOptions {
  readonly look: WipeLook;
  // Where the frame closes on the old screen and where it opens on the new one. The middle, when not given.
  readonly from?: Point;
  readonly to?: Point;
  // Called once, when the cover hides the whole screen: change the screen here.
  change(): void;
}

export interface ScreenWipe {
  start(options: WipeOptions): void;
  active(): boolean;
  skip(): void;
  draw(ctx: CanvasRenderingContext2D, timeMs: number): void;
}

// 900 ms together, by the choice of Cameron (lead): longer than `dramatic`, so a click or a key skips it.
export const WIPE_MS = { close: 325, hold: 250, open: 325 } as const;
const FIELDS: Record<string, string | undefined> = tokens.colors.field;
// The pink of the word SHOP in the top bar of the shop.
const SHOP_LIT = P.pink;
const MIDDLE: Point = { x: GRID_W / 2, y: GRID_H / 2 };
const BRACKET = { arm: 14, w: 2, least: 20 };
const EMBLEM_SCALE = 4;
const EMBLEM_FROM = 0.7;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function wipeLook(tone: WipeTone, field?: string): WipeLook {
  if (tone === 'won') return { fill: F.ink, lit: F.cookies.base, icon: 'trophy' };
  if (tone === 'lost') return { fill: F.ink, lit: F.damage.base, icon: 'skull' };
  if (tone === 'left') return { fill: F.ink, lit: F.muted, icon: 'map' };
  if (tone === 'shop') return { fill: F.raised, lit: SHOP_LIT, icon: 'cookie' };
  return { fill: FIELDS[`${field}-dark`] ?? F.raised, lit: F.strong, icon: 'damage' };
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function lockOn(ctx: CanvasRenderingContext2D, shut: number, look: WipeLook, focus: Point): void {
  const left = Math.round(focus.x * shut);
  const right = Math.round(GRID_W - (GRID_W - focus.x) * shut);
  const top = Math.round(focus.y * shut);
  const bottom = Math.round(GRID_H - (GRID_H - focus.y) * shut);
  bar(ctx, 0, 0, GRID_W, top, look.fill);
  bar(ctx, 0, bottom, GRID_W, GRID_H - bottom, look.fill);
  bar(ctx, 0, top, left, bottom - top, look.fill);
  bar(ctx, right, top, GRID_W - right, bottom - top, look.fill);
  if (right - left < BRACKET.least || bottom - top < BRACKET.least) return;
  const arm = Math.min(BRACKET.arm, Math.floor((right - left) / 2), Math.floor((bottom - top) / 2));
  for (const x of [left, right - arm]) {
    bar(ctx, x, top, arm, BRACKET.w, look.lit);
    bar(ctx, x, bottom - BRACKET.w, arm, BRACKET.w, look.lit);
  }
  for (const x of [left, right - BRACKET.w]) {
    bar(ctx, x, top, BRACKET.w, arm, look.lit);
    bar(ctx, x, bottom - arm, BRACKET.w, arm, look.lit);
  }
}

function emblem(ctx: CanvasRenderingContext2D, icon: IconName, color: string): void {
  const size = ICON_SIZE * EMBLEM_SCALE;
  ctx.save();
  ctx.translate(Math.round((GRID_W - size) / 2), Math.round((GRID_H - size) / 2));
  ctx.scale(EMBLEM_SCALE, EMBLEM_SCALE);
  drawIcon(ctx, icon, 0, 0, color);
  ctx.restore();
}

/** Draws the cover of one moment. `amount` runs from 0 to 1 in each stage. With `fade` (reduced motion) the cover fades and nothing moves. */
export function drawWipe(
  ctx: CanvasRenderingContext2D,
  stage: WipeStage,
  amount: number,
  look: WipeLook,
  focus: Point = MIDDLE,
  fade = false,
): void {
  const at = clamp01(amount);
  const cover = stage === 'close' ? at : 1 - at;
  if (cover <= 0) return;
  if (cover >= 1) bar(ctx, 0, 0, GRID_W, GRID_H, look.fill);
  else if (fade) {
    ctx.globalAlpha = cover;
    bar(ctx, 0, 0, GRID_W, GRID_H, look.fill);
    ctx.globalAlpha = 1;
  } else lockOn(ctx, ease(cover), look, focus);
  if (look.icon && cover >= EMBLEM_FROM) emblem(ctx, look.icon, look.lit);
}

/** The wipe over the screens of a run. Each wipe reads the reduced motion setting when it starts. */
export function createScreenWipe(): ScreenWipe {
  let run: WipeOptions | null = null;
  let fade = false;
  let startMs: number | null = null;
  let openMs: number | null = null;

  function end(): void {
    const ended = run;
    run = null;
    if (ended && openMs === null) ended.change();
  }

  return {
    start(options) {
      end();
      run = options;
      fade = reducedMotion();
      startMs = null;
      openMs = null;
    },
    active: () => run !== null,
    skip: end,
    draw(ctx, timeMs) {
      if (!run) return;
      startMs ??= timeMs;
      if (openMs === null) {
        const closed = (timeMs - startMs) / WIPE_MS.close;
        drawWipe(ctx, 'close', closed, run.look, run.from, fade);
        if (closed < 1) return;
        openMs = timeMs + WIPE_MS.hold;
        run.change();
        return;
      }
      const opened = (timeMs - openMs) / WIPE_MS.open;
      if (opened >= 1) run = null;
      else drawWipe(ctx, 'open', opened, run.look, run.to, fade);
    },
  };
}
