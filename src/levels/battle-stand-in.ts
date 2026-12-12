// A stand-in for a fight. Combat belongs to Cameron (lead) and is not built yet, so this screen lets the run go on. Owner: Tony.
import tokens from '../../design/tokens.json';
import bossFile from '../boss/boss.json';
import {
  BUTTON_H,
  contains,
  drawButton,
  drawFocusRing,
  drawPanel,
  drawText,
  fillRect,
  GRID_H,
  GRID_W,
  lineHeight,
  type Rect,
  type Screen,
} from '../ui';
import { LEVELS, type Stop } from './run';

const C = tokens.colors;
const S = tokens.spacing;
const FIELDS: Record<string, string> = C.field;
const PANEL: Rect = { x: 150, y: 118, w: 340, h: 124 };
const BUTTON_W = 150;
const WIN: Rect = { x: PANEL.x + S.lg, y: PANEL.y + PANEL.h - S.lg - BUTTON_H, w: BUTTON_W, h: BUTTON_H };
const BACK: Rect = { x: PANEL.x + PANEL.w - S.lg - BUTTON_W, y: WIN.y, w: BUTTON_W, h: BUTTON_H };

export interface BattleStandInOptions {
  readonly onWin: () => void;
  readonly onBack: () => void;
}

export function createBattleStandIn(stop: Stop, options: BattleStandInOptions): Screen {
  const level = stop.level === null ? undefined : LEVELS[stop.level - 1];
  const place = (level?.name ?? bossFile.boss.place).toUpperCase();
  const what = stop.kind === 'boss' ? 'WORLD BOSS' : stop.kind === 'mini-boss' ? 'MINI BOSS' : `BATTLE ${stop.battle}`;
  const buttons = [
    { rect: WIN, label: 'Win the fight', kind: 'confirm' as const, act: options.onWin },
    { rect: BACK, label: 'Back to the map', kind: 'neutral' as const, act: options.onBack },
  ];
  let focused = 0;
  let pressed = -1;

  return {
    draw(ctx) {
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, FIELDS[`${stop.field}-dark`] ?? C.surface);
      fillRect(ctx, { x: 0, y: GRID_H / 2, w: GRID_W, h: GRID_H / 2 }, FIELDS[`${stop.field}-light`] ?? C.surface);
      const title = stop.level === null ? place : `LEVEL ${stop.level}: ${place}`;
      drawText(ctx, title, GRID_W / 2, 41, 'display', C.ink, 'center');
      drawText(ctx, title, GRID_W / 2, 40, 'display', C['text-strong'], 'center');
      drawText(ctx, what, GRID_W / 2, 75, 'heading', C.ink, 'center');
      drawText(ctx, what, GRID_W / 2, 74, 'heading', C.text, 'center');

      drawPanel(ctx, PANEL, 'Stand-in');
      const lines = ['Combat is not built yet.', 'This screen stands in for the fight.', stop.name];
      lines.forEach((line, i) => {
        const y = PANEL.y + S.xl + S.sm + i * lineHeight('body');
        drawText(ctx, line, PANEL.x + S.lg, y, 'body', i === 2 ? C['text-muted'] : C.text);
      });
      buttons.forEach((button, i) => {
        drawButton(ctx, button.rect, button.label, button.kind, pressed === i ? 'pressed' : 'idle');
        if (focused === i) drawFocusRing(ctx, button.rect);
      });
    },

    pointer(input) {
      const over = buttons.findIndex((button) => contains(button.rect, input.x, input.y));
      if (input.kind === 'down' && over >= 0) {
        pressed = over;
        focused = over;
      }
      if (input.kind === 'up') {
        const fire = pressed >= 0 && pressed === over ? buttons[pressed] : undefined;
        pressed = -1;
        fire?.act();
      }
      if (input.kind === 'leave') pressed = -1;
    },

    key(key) {
      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Tab') focused = 1 - focused;
      else if (key === 'Enter' || key === ' ') buttons[focused]?.act();
      else if (key === 'Escape') options.onBack();
      else return false;
      return true;
    },
  };
}
