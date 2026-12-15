// The pause menu, on the map and over a fight: Resume, the strength of the screen glow, Back to map in a fight, and Start over, which asks a second time (DESIGN.md, D-80). Owner: Cameron (lead).
import type { Announcer } from './announcer';
import { dimRect, drawFocusRing, fillRect } from './components';
import { F } from './fight-theme';
import { drawKey, drawTextKey, type KeyState } from './key-button';
import { contains, type Rect } from './layout';
import { drawPopoutFrame, POPOUT_EDGE, POPOUT_HEAD, popoutClose } from './popout';
import type { PointerInput } from './shell';
import { drawText, lineHeight } from './text';
import { GRID_H, GRID_W } from './viewport';

export interface PauseMenuOptions {
  readonly announcer: Announcer;
  // In a fight the menu has the Back to map row, and nothing is dimmed: the paused fight hides its own cards.
  readonly inFight: () => boolean;
  readonly onResume: () => void;
  readonly onMap: () => void;
  readonly onStartOver: () => void;
  // The strength of the screen glow, 0 to 1. With no setGlow the menu has no row for it.
  readonly glow?: number;
  readonly setGlow?: (strength: number) => void;
  readonly dev?: boolean;
}

export interface PauseMenu {
  // Puts the focus back on Resume. Call it each time the menu opens.
  open(): void;
  draw(ctx: CanvasRenderingContext2D): void;
  pointer(input: PointerInput): void;
  key(key: string): boolean;
}

type RowId = 'resume' | 'glow' | 'map' | 'over';
type Target = RowId | 'close' | 'yes' | 'no';

const W = 208;
const PAD = 12;
const ROW_H = 24;
const ROW_STEP = ROW_H + 10;
const GLOW_STEPS = 4;
const SCRIM = 0.6;
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
const ROW_LABEL = { resume: 'Resume', map: 'Back to map', over: 'Start over' } as const;

export function createPauseMenu(options: PauseMenuOptions): PauseMenu {
  let row = 0;
  let asking = false;
  let glow = Math.round(Math.max(0, Math.min(1, options.glow ?? 1)) * GLOW_STEPS);
  let mouse = { x: -1, y: -1 };
  let pressed: Target | null = null;

  function rows(): RowId[] {
    const list: RowId[] = ['resume'];
    if (options.setGlow) list.push('glow');
    if (options.inFight()) list.push('map');
    return [...list, 'over'];
  }

  function frame(): Rect {
    const h = POPOUT_HEAD + PAD + rows().length * ROW_STEP + (options.dev ? LABEL + 4 : 0);
    return { x: Math.round((GRID_W - W) / 2), y: Math.round((GRID_H - h) / 2), w: W, h };
  }

  function rowRect(index: number): Rect {
    const pop = frame();
    return { x: pop.x + PAD, y: pop.y + POPOUT_HEAD + PAD + index * ROW_STEP, w: W - 2 * PAD, h: ROW_H };
  }

  function halves(r: Rect): { yes: Rect; no: Rect } {
    const half = Math.floor((r.w - 4) / 2);
    return { yes: { ...r, w: half }, no: { ...r, x: r.x + half + 4, w: half } };
  }

  function rectOf(target: Target): Rect {
    if (target === 'close') return popoutClose(frame());
    const index = rows().indexOf(target === 'yes' || target === 'no' ? 'over' : target);
    const r = rowRect(index);
    return target === 'yes' || target === 'no' ? halves(r)[target] : r;
  }

  function stateOf(target: Target): KeyState {
    if (pressed === target) return 'pressed';
    return contains(rectOf(target), mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  function setGlow(next: number): void {
    glow = Math.max(0, Math.min(GLOW_STEPS, next));
    options.setGlow?.(glow / GLOW_STEPS);
    options.announcer.say(`Screen glow ${glow} of ${GLOW_STEPS}.`);
  }

  function use(id: RowId): void {
    if (id === 'resume') options.onResume();
    else if (id === 'glow') setGlow(glow === GLOW_STEPS ? 0 : glow + 1);
    else if (id === 'map') options.onMap();
    else if (asking) {
      asking = false;
      options.onStartOver();
    } else {
      asking = true;
      options.announcer.say('Erase the run and start from the first fight? Enter erases it. Escape keeps it.');
    }
  }

  function fire(target: Target): void {
    if (target === 'close') options.onResume();
    else if (target === 'no') asking = false;
    else use(target === 'yes' ? 'over' : target);
  }

  function targetAt(x: number, y: number): Target | null {
    if (contains(popoutClose(frame()), x, y)) return 'close';
    const list = rows();
    const index = list.findIndex((_, at) => contains(rowRect(at), x, y));
    const id = list[index];
    if (!id) return contains(frame(), x, y) ? null : 'close';
    if (id !== 'over' || !asking) return id;
    const { yes, no } = halves(rowRect(index));
    return contains(yes, x, y) ? 'yes' : contains(no, x, y) ? 'no' : null;
  }

  function say(): void {
    const id = rows()[row];
    if (id === 'glow') options.announcer.say(`Screen glow ${glow} of ${GLOW_STEPS}. Left and right change it.`);
    else if (id) options.announcer.say(ROW_LABEL[id]);
  }

  return {
    open() {
      row = 0;
      asking = false;
      pressed = null;
      options.announcer.say('Paused. Resume.');
    },

    draw(ctx) {
      const pop = frame();
      if (!options.inFight()) dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
      drawPopoutFrame(ctx, pop, 'PAUSED', 'menu', stateOf('close'));
      rows().forEach((id, index) => {
        const r = rowRect(index);
        if (id === 'glow') {
          fillRect(ctx, r, F.ink);
          drawText(ctx, 'SCREEN GLOW', r.x + 6, r.y + Math.round((r.h - BODY) / 2), 'body', F.text);
          for (let step = 0; step < GLOW_STEPS; step += 1) {
            const cell = { x: r.x + r.w - 6 - (GLOW_STEPS - step) * 12, y: r.y + 7, w: 10, h: 10 };
            fillRect(ctx, cell, step < glow ? F.bandwidth.base : F.line);
          }
        } else if (id === 'over' && asking) {
          const { yes, no } = halves(r);
          const face = drawKey(ctx, yes, stateOf('yes'));
          const top = face.y + Math.round((face.h - BODY) / 2);
          drawText(ctx, 'ERASE RUN', face.x + face.w / 2, top, 'body', F.damage.light, 'center');
          drawTextKey(ctx, no, 'Keep', stateOf('no'));
        } else {
          const face = drawKey(ctx, r, stateOf(id));
          const top = face.y + Math.round((face.h - BODY) / 2);
          const color = id === 'over' ? F.damage.light : F.key.text;
          drawText(ctx, ROW_LABEL[id].toUpperCase(), face.x + face.w / 2, top, 'body', color, 'center');
        }
        if (index === row) drawFocusRing(ctx, id === 'over' && asking ? halves(r).yes : r);
      });
      if (options.dev) {
        const y = pop.y + pop.h - POPOUT_EDGE - LABEL - 2;
        drawText(ctx, 'DEV BUILD', pop.x + pop.w / 2, y, 'label', F.muted, 'center');
      }
    },

    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        pressed = null;
        return;
      }
      mouse = { x: input.x, y: input.y };
      const target = targetAt(input.x, input.y);
      if (input.kind === 'down') {
        pressed = target;
        const index = rows().indexOf(target === 'yes' || target === 'no' ? 'over' : (target as RowId));
        if (index >= 0) row = index;
        if (rows()[row] !== 'over') asking = false;
      }
      if (input.kind === 'up') {
        const fired = pressed !== null && pressed === target ? pressed : null;
        pressed = null;
        if (fired) fire(fired);
      }
    },

    key(key) {
      const list = rows();
      const id = list[row];
      const before = row;
      if (key === 'Escape' && asking) asking = false;
      else if (key === 'Escape' || key.toLowerCase() === 'p') options.onResume();
      else if (key === 'ArrowDown') row = (row + 1) % list.length;
      else if (key === 'ArrowUp') row = (row + list.length - 1) % list.length;
      else if (id === 'glow' && (key === 'ArrowLeft' || key === 'ArrowRight'))
        setGlow(glow + (key === 'ArrowLeft' ? -1 : 1));
      else if ((key === 'Enter' || key === ' ') && id) use(id);
      else return false;
      if (row !== before) {
        asking = false;
        say();
      }
      return true;
    },
  };
}
