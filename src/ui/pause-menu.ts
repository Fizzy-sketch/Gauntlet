// The pause menu, on the map and over a fight: Resume, the music and sound effects sliders, the CRT shader switch, the reduced motion switch, Back to map in a fight, and Reset Data, which both ask in a popup over the menu (DESIGN.md, D-80). Owner: Cameron (lead).
import type { Announcer } from './announcer';
import { dimRect, drawFocusRing, fillPanel, fillRect } from './components';
import { F } from './fight-theme';
import { drawKey, drawTextKey, type KeyState } from './key-button';
import { contains, type Rect } from './layout';
import { reducedMotion, setReducedMotion } from './motion';
import { drawPopoutFrame, POPOUT_EDGE, POPOUT_HEAD, popoutClose } from './popout';
import type { PointerInput } from './shell';
import { drawText, lineHeight, wrapText } from './text';
import { GRID_H, GRID_W } from './viewport';

export interface PauseMenuOptions {
  readonly announcer: Announcer;
  // In a fight the menu has the Back to map row, and nothing is dimmed: the paused fight hides its own cards.
  readonly inFight: () => boolean;
  readonly onResume: () => void;
  readonly onMap: () => void;
  readonly onStartOver: () => void;
  // With this the menu has a Credits row above Reset Data (D-105).
  readonly onCredits?: () => void;
  // With this the menu of a fight has a Report a bug row. It takes the place of Credits, which the map keeps.
  readonly onReport?: () => void;
  // The switch for the play data the game sends. The menu of the map has it.
  readonly playData?: { readonly on: () => boolean; readonly set: (on: boolean) => void };
  // The screen glow, 0 is off and anything above is on. With no setGlow the menu has no row for it.
  readonly glow?: number;
  readonly setGlow?: (strength: 0 | 1) => void;
  // The volume of the music and of the sound effects, 0 to 1. With no sound the menu has no sliders.
  readonly sound?: {
    readonly music: () => number;
    readonly effects: () => number;
    readonly setMusic: (level: number) => void;
    readonly setEffects: (level: number) => void;
  };
  readonly dev?: boolean;
}

export interface PauseMenu {
  // Puts the focus back on Resume. Call it each time the menu opens.
  open(): void;
  draw(ctx: CanvasRenderingContext2D): void;
  pointer(input: PointerInput): void;
  key(key: string): boolean;
}

type RowId = 'resume' | 'music' | 'effects' | 'glow' | 'motion' | 'data' | 'map' | 'report' | 'credits' | 'over';
type Target = RowId | 'close' | 'yes' | 'no';

const W = 208;
const PAD = 12;
const ROW_H = 24;
const ROW_STEP = ROW_H + 10;
const SCRIM = 0.6;
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
// What each question says, and how its Yes key reads. Reset Data and Back to map both ask before they act.
const ASK = {
  over: {
    warning: 'This erases your saved run, your Cookies and your deck. It is permanent and cannot be undone.',
    yes: 'YES, RESET ALL DATA',
    no: 'Your data is kept.',
  },
  map: {
    warning: 'The fight is not saved. If you leave now, you lose its progress and go back to the map.',
    yes: 'YES, LEAVE THE FIGHT',
    no: 'You stay in the fight.',
  },
} as const;
const ASK_LINES = {
  over: wrapText(ASK.over.warning, 'body', W - 2 * PAD),
  map: wrapText(ASK.map.warning, 'body', W - 2 * PAD),
};
const ASK_LONGEST = Math.max(ASK_LINES.over.length, ASK_LINES.map.length);
const VOLUME_STEP = 0.1;
const SLIDER_LABEL_W = 62;
const SLIDER_LABEL = { music: 'MUSIC', effects: 'SFX' } as const;
const SWITCH_LABEL = { glow: 'CRT SHADER', motion: 'REDUCED MOTION', data: 'SEND PLAY DATA' } as const;
const ROW_LABEL = {
  resume: 'Resume',
  music: 'Music',
  effects: 'SFX',
  map: 'Back to map',
  report: 'Report a bug',
  credits: 'Credits',
  over: 'Reset Data',
} as const;

export function createPauseMenu(options: PauseMenuOptions): PauseMenu {
  let row = 0;
  let asking: 'over' | 'map' | null = null;
  let askRow = 1;
  const glowOn = () => (options.glow ?? 1) > 0;
  let mouse = { x: -1, y: -1 };
  let pressed: Target | null = null;
  let dragging: 'music' | 'effects' | null = null;

  function rows(): RowId[] {
    const list: RowId[] = ['resume'];
    if (options.sound) list.push('music', 'effects');
    if (options.setGlow) list.push('glow');
    list.push('motion');
    if (options.playData && !options.inFight()) list.push('data');
    if (options.inFight()) list.push('map');
    if (options.onReport && options.inFight()) list.push('report');
    else if (options.onCredits) list.push('credits');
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

  function sure(): { pop: Rect; yes: Rect; no: Rect } {
    const text = ASK_LONGEST * BODY;
    const h = POPOUT_HEAD + PAD + text + PAD + 2 * ROW_H + 6 + PAD;
    const pop = { x: Math.round((GRID_W - W) / 2), y: Math.round((GRID_H - h) / 2), w: W, h };
    const yes = { x: pop.x + PAD, y: pop.y + POPOUT_HEAD + PAD + text + PAD, w: W - 2 * PAD, h: ROW_H };
    return { pop, yes, no: { ...yes, y: yes.y + ROW_H + 6 } };
  }

  function rectOf(target: Target): Rect {
    if (target === 'yes' || target === 'no') return sure()[target];
    if (target === 'close') return popoutClose(asking ? sure().pop : frame());
    return rowRect(rows().indexOf(target));
  }

  function stateOf(target: Target): KeyState {
    if (pressed === target) return 'pressed';
    return contains(rectOf(target), mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  function levelOf(id: 'music' | 'effects'): number {
    const sound = options.sound;
    return sound ? (id === 'music' ? sound.music() : sound.effects()) : 0;
  }

  function track(id: 'music' | 'effects'): Rect {
    const r = rowRect(rows().indexOf(id));
    return { x: r.x + SLIDER_LABEL_W, y: r.y + Math.round((r.h - 8) / 2), w: r.w - SLIDER_LABEL_W - 8, h: 8 };
  }

  function setLevel(id: 'music' | 'effects', level: number, say = true): void {
    const next = Math.round(Math.min(1, Math.max(0, level)) * 20) / 20;
    if (next === levelOf(id)) return;
    if (id === 'music') options.sound?.setMusic(next);
    else options.sound?.setEffects(next);
    if (say) options.announcer.say(`${ROW_LABEL[id]} ${Math.round(next * 100)} percent.`);
  }

  function dragTo(id: 'music' | 'effects', x: number): void {
    const t = track(id);
    setLevel(id, (x - t.x) / t.w, false);
  }

  function setGlow(next: boolean): void {
    options.setGlow?.(next ? 1 : 0);
    options.announcer.say(`CRT shader ${next ? 'on' : 'off'}.`);
  }

  function setCalm(next: boolean): void {
    setReducedMotion(next);
    options.announcer.say(`Reduced motion ${next ? 'on' : 'off'}.`);
  }

  function setData(next: boolean): void {
    options.playData?.set(next);
    options.announcer.say(`Send play data ${next ? 'on' : 'off'}.`);
  }

  function use(id: RowId): void {
    if (id === 'resume') options.onResume();
    else if (id === 'glow') setGlow(!glowOn());
    else if (id === 'motion') setCalm(!reducedMotion());
    else if (id === 'data') setData(!options.playData?.on());
    else if (id === 'music' || id === 'effects') return;
    else if (id === 'report') options.onReport?.();
    else if (id === 'credits') options.onCredits?.();
    else {
      asking = id;
      askRow = 1;
      options.announcer.say(`Are you sure? ${ASK[id].warning} Nevermind is selected. Escape cancels.`);
    }
  }

  function answer(yes: boolean): void {
    const was = asking;
    asking = null;
    if (!was) return;
    if (!yes) options.announcer.say(`Nevermind. ${ASK[was].no}`);
    else if (was === 'map') options.onMap();
    else options.onStartOver();
  }

  function fire(target: Target): void {
    if (asking) answer(target === 'yes');
    else if (target === 'close') options.onResume();
    else if (target !== 'yes' && target !== 'no') use(target);
  }

  function targetAt(x: number, y: number): Target | null {
    if (asking) {
      const { pop, yes, no } = sure();
      if (contains(popoutClose(pop), x, y)) return 'no';
      return contains(yes, x, y) ? 'yes' : contains(no, x, y) ? 'no' : null;
    }
    if (contains(popoutClose(frame()), x, y)) return 'close';
    const list = rows();
    const index = list.findIndex((_, at) => contains(rowRect(at), x, y));
    const id = list[index];
    if (!id) return contains(frame(), x, y) ? null : 'close';
    return id;
  }

  function say(): void {
    const id = rows()[row];
    if (id === 'music' || id === 'effects')
      options.announcer.say(`${ROW_LABEL[id]} ${Math.round(levelOf(id) * 100)} percent. Left and right change it.`);
    else if (id === 'glow') options.announcer.say(`CRT shader ${glowOn() ? 'on' : 'off'}. Enter switches it.`);
    else if (id === 'motion')
      options.announcer.say(`Reduced motion ${reducedMotion() ? 'on' : 'off'}. Enter switches it.`);
    else if (id === 'data')
      options.announcer.say(`Send play data ${options.playData?.on() ? 'on' : 'off'}. Enter switches it.`);
    else if (id) options.announcer.say(ROW_LABEL[id]);
  }

  return {
    open() {
      row = 0;
      asking = null;
      pressed = null;
      dragging = null;
      options.announcer.say('Paused. Resume.');
    },

    draw(ctx) {
      const pop = frame();
      if (!options.inFight()) dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
      drawPopoutFrame(ctx, pop, 'PAUSED', 'menu', stateOf('close'));
      rows().forEach((id, index) => {
        const r = rowRect(index);
        if (id === 'music' || id === 'effects') {
          const top = r.y + Math.round((r.h - BODY) / 2);
          const t = track(id);
          fillRect(ctx, r, F.ink);
          drawText(ctx, SLIDER_LABEL[id], r.x + 6, top, 'body', F.text);
          fillRect(ctx, t, F.surface);
          const level = levelOf(id);
          if (level > 0) fillRect(ctx, { ...t, w: Math.max(2, Math.round(t.w * level)) }, F.bandwidth.base);
          const knob = t.x + Math.round(t.w * level);
          fillRect(ctx, { x: Math.min(knob, t.x + t.w - 2) - 1, y: t.y - 3, w: 4, h: t.h + 6 }, F.text);
        } else if (id === 'glow' || id === 'motion' || id === 'data') {
          const on = id === 'glow' ? glowOn() : id === 'motion' ? reducedMotion() : options.playData?.on() === true;
          const top = r.y + Math.round((r.h - BODY) / 2);
          fillRect(ctx, r, F.ink);
          drawText(ctx, SWITCH_LABEL[id], r.x + 6, top, 'body', F.text);
          drawText(ctx, on ? 'ON' : 'OFF', r.x + r.w - 6, top, 'body', on ? F.bandwidth.base : F.muted, 'right');
        } else {
          const face = drawKey(ctx, r, stateOf(id));
          const top = face.y + Math.round((face.h - BODY) / 2);
          const color = id === 'over' ? F.damage.light : F.key.text;
          drawText(ctx, ROW_LABEL[id].toUpperCase(), face.x + face.w / 2, top, 'body', color, 'center');
        }
        if (index === row && !asking) drawFocusRing(ctx, r);
      });
      if (options.dev) {
        const y = pop.y + pop.h - POPOUT_EDGE - LABEL - 2;
        drawText(ctx, 'DEV BUILD', pop.x + pop.w / 2, y, 'label', F.muted, 'center');
      }
      if (asking) {
        const { pop: ask, yes, no } = sure();
        dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
        fillPanel(ctx, ask, F.surface);
        drawPopoutFrame(ctx, ask, 'ARE YOU SURE?', 'menu', stateOf('close'));
        ASK_LINES[asking].forEach((line, at) => {
          drawText(ctx, line, ask.x + PAD, ask.y + POPOUT_HEAD + PAD + at * BODY, 'body', F.text);
        });
        const face = drawKey(ctx, yes, stateOf('yes'));
        const top = face.y + Math.round((face.h - BODY) / 2);
        drawText(ctx, ASK[asking].yes, face.x + face.w / 2, top, 'body', F.damage.light, 'center');
        drawTextKey(ctx, no, 'Nevermind', stateOf('no'));
        drawFocusRing(ctx, askRow === 0 ? yes : no);
      }
    },

    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        pressed = null;
        dragging = null;
        return;
      }
      mouse = { x: input.x, y: input.y };
      if (dragging) {
        dragTo(dragging, input.x);
        if (input.kind === 'up') {
          dragging = null;
          pressed = null;
        }
        return;
      }
      const target = targetAt(input.x, input.y);
      if (input.kind === 'down' && !asking && (target === 'music' || target === 'effects')) {
        row = rows().indexOf(target);
        dragging = target;
        dragTo(target, input.x);
        return;
      }
      if (input.kind === 'down') {
        pressed = target;
        if (asking) {
          if (target === 'yes') askRow = 0;
          else if (target === 'no') askRow = 1;
        } else {
          const index = rows().indexOf(target as RowId);
          if (index >= 0) row = index;
        }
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
      if (asking) {
        if (key === 'Escape') answer(false);
        else if (key === 'ArrowDown' || key === 'ArrowUp') askRow = 1 - askRow;
        else if (key === 'Enter' || key === ' ') answer(askRow === 0);
        else return false;
        return true;
      }
      if (key === 'Escape' || key.toLowerCase() === 'p') options.onResume();
      else if (key === 'ArrowDown') row = (row + 1) % list.length;
      else if (key === 'ArrowUp') row = (row + list.length - 1) % list.length;
      else if ((id === 'music' || id === 'effects') && (key === 'ArrowLeft' || key === 'ArrowRight'))
        setLevel(id, levelOf(id) + (key === 'ArrowRight' ? VOLUME_STEP : -VOLUME_STEP));
      else if (id === 'glow' && (key === 'ArrowLeft' || key === 'ArrowRight')) setGlow(key === 'ArrowRight');
      else if (id === 'data' && (key === 'ArrowLeft' || key === 'ArrowRight')) setData(key === 'ArrowRight');
      else if (id === 'motion' && (key === 'ArrowLeft' || key === 'ArrowRight')) setCalm(key === 'ArrowRight');
      else if ((key === 'Enter' || key === ' ') && id && id !== 'music' && id !== 'effects') use(id);
      else return false;
      if (row !== before) say();
      return true;
    },
  };
}
