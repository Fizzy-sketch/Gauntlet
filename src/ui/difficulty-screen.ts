// The difficulty of a new run: three panels with a card, what the mode is like and a key to play it (DESIGN.md, D-102). Owner: Cameron (lead).
import { drawCardAt } from '../cards/card-cache';
import { preloadCards } from '../cards/card-scenes';
import { cardById } from '../combat';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, type DifficultyId } from '../economy/difficulty';
import type { Announcer } from './announcer';
import { createButtonSet } from './buttons';
import { BUTTON_H, drawFocusRing, drawPanel, fillRect } from './components';
import { F } from './fight-theme';
import { contains, type Rect } from './layout';
import type { Screen } from './shell';
import { drawText, lineHeight, wrapText } from './text';

export interface DifficultyOptions {
  readonly announcer: Announcer;
  readonly onPick: (difficulty: DifficultyId) => void;
  readonly onHowToPlay: () => void;
  readonly onCredits?: () => void;
  // One line under the keys.
  readonly note?: string;
}

const COLOR: Record<DifficultyId, string> = { easy: F.cover.base, medium: F.cookies.base, hard: F.damage.base };
const SHOWCASE: Record<DifficultyId, string> = { easy: 'claude-code', medium: 'fancy-bear', hard: 'log4shell' };
const PANEL_W = 188;
const GAP = 14;
const TOP = 44;
const PANEL_H = 262;
const LEFT = (640 - 3 * PANEL_W - 2 * GAP) / 2;
const BODY = lineHeight('body');

const panelOf = (i: number): Rect => ({ x: LEFT + i * (PANEL_W + GAP), y: TOP, w: PANEL_W, h: PANEL_H });

export function createDifficultyScreen(options: DifficultyOptions): Screen {
  const start = Math.max(
    0,
    DIFFICULTIES.findIndex((mode) => mode.id === DEFAULT_DIFFICULTY),
  );
  let drawnReady = false;
  const pictures = preloadCards(Object.values(SHOWCASE), ['scene', 'big']);

  const buttons = createButtonSet(() => [
    ...DIFFICULTIES.map((mode, i) => {
      const panel = panelOf(i);
      return {
        rect: { x: panel.x + 14, y: panel.y + panel.h + 10, w: panel.w - 28, h: BUTTON_H },
        label: `Play ${mode.name}`,
        kind: i === start ? ('confirm' as const) : ('primary' as const),
        act: () => options.onPick(mode.id),
      };
    }),
    { rect: { x: 8, y: 8, w: 110, h: 20 }, label: 'How to play', kind: 'neutral' as const, act: options.onHowToPlay },
    ...(options.onCredits
      ? [{ rect: { x: 522, y: 8, w: 110, h: 20 }, label: 'Credits', kind: 'neutral' as const, act: options.onCredits }]
      : []),
  ]);
  buttons.focus(start);
  options.announcer.say(
    `Choose your difficulty: ${DIFFICULTIES.map((mode) => `${mode.name}, ${mode.tagline}`).join('; ')}.${options.note ? ` ${options.note}` : ''}`,
  );

  return {
    draw(ctx) {
      fillRect(ctx, { x: 0, y: 0, w: 640, h: 360 }, F.sky);
      drawText(ctx, 'CHOOSE YOUR DIFFICULTY', 320, 12, 'label', F.accent, 'center');
      DIFFICULTIES.forEach((mode, i) => {
        const panel = panelOf(i);
        const middle = panel.x + panel.w / 2;
        drawPanel(ctx, panel);
        fillRect(ctx, { x: panel.x, y: panel.y, w: panel.w, h: 4 }, COLOR[mode.id]);
        drawText(ctx, mode.name.toUpperCase(), middle, panel.y + 12, 'label', COLOR[mode.id], 'center');
        drawText(ctx, mode.tagline, middle, panel.y + 28, 'body', F.text, 'center');
        drawCardAt(ctx, cardById(SHOWCASE[mode.id]), middle - 50, panel.y + 48, 1, 2);
        const lines = mode.lines.flatMap((line) => wrapText(`- ${line}`, 'body', panel.w - 20));
        lines.forEach((line, at) => {
          drawText(ctx, line, panel.x + 10, panel.y + 180 + at * BODY, 'body', F.strong);
        });
        if (buttons.focused === i) drawFocusRing(ctx, panel);
      });
      buttons.draw(ctx);
      if (options.note) drawText(ctx, options.note, 320, 345, 'body', F.muted, 'center');
      drawnReady = pictures();
    },
    needsFrame() {
      return !drawnReady;
    },
    pointer(input) {
      if (buttons.pointer(input)) return;
      const over = DIFFICULTIES.findIndex((_, i) => contains(panelOf(i), input.x, input.y));
      const mode = DIFFICULTIES[over];
      if (!mode) return;
      buttons.focus(over);
      if (input.kind === 'up') options.onPick(mode.id);
    },
    key(key) {
      return buttons.key(key);
    },
  };
}
