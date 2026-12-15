// A notice for the player that is not part of a fight: a dark band with a few words, in the look of the toasts of the fight (DESIGN.md, D-67, D-77). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { fillRect } from './components';
import { F } from './fight-theme';
import { drawText, lineHeight, wrapText } from './text';

export interface Notice {
  show(text: string): void;
  current(timeMs: number): string | null;
  draw(ctx: CanvasRenderingContext2D, timeMs: number, topRight: { readonly x: number; readonly y: number }): void;
}

export const NOTICE_MS = 8000;
const NOTICE_W = 200;
const NOTICE_ALPHA = 0.85;
const EDGE_W = 2;
const S = tokens.spacing;

export function createNotice(): Notice {
  let text: string | null = null;
  let since: number | null = null;

  function current(timeMs: number): string | null {
    if (text === null) return null;
    since ??= timeMs;
    if (timeMs - since > NOTICE_MS) text = null;
    return text;
  }

  return {
    show(next) {
      text = next;
      since = null;
    },
    current,
    draw(ctx, timeMs, topRight) {
      const shown = current(timeMs);
      if (shown === null) return;
      const line = lineHeight('body');
      const lines = wrapText(shown, 'body', NOTICE_W - EDGE_W - 2 * S.sm);
      const box = { x: topRight.x - NOTICE_W, y: topRight.y, w: NOTICE_W, h: lines.length * line + 2 };
      ctx.globalAlpha = NOTICE_ALPHA;
      fillRect(ctx, box, F.ink);
      ctx.globalAlpha = 1;
      fillRect(ctx, { ...box, w: EDGE_W }, F.warning.base);
      lines.forEach((words, i) => {
        drawText(ctx, words, box.x + EDGE_W + S.sm, box.y + 1 + i * line, 'body', F.strong);
      });
    },
  };
}
