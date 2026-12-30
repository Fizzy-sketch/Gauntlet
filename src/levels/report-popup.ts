// The popup of the Feedback key on the map, which can also report a bug, and of Report a bug in a fight. The player writes in a real text field over
// the canvas, so a phone shows its keyboard. Owner: Tony.
import type { Announcer, KeyState, PointerInput, Rect, Screen } from '../ui';
import { contains, drawFocusRing, drawText, drawTextKey, fillRect, GRID_H, GRID_W, lineHeight, wrapText } from '../ui';
import { dimRect } from '../ui/components';
import { F } from '../ui/fight-theme';
import { drawIcon, ICON_SIZE } from '../ui/icons';
import { drawPopoutFrame, POPOUT_HEAD, popoutClose } from '../ui/popout';

export type ReportKind = 'feedback' | 'bug';
export type Answer = 'yes' | 'maybe' | 'no';

export interface ReportPopupOptions {
  // What the popup opens with. Feedback has a key that turns it into a bug report.
  readonly kind: ReportKind;
  readonly inFight: boolean;
  readonly announcer: Announcer;
  // Gives true when the report arrived. Feedback is sent on the answer, and again with the note.
  readonly send: (kind: ReportKind, report: { readonly answer?: Answer; readonly note?: string }) => Promise<boolean>;
  readonly onClose: () => void;
}

type Step = 'ask' | 'write' | 'sending' | 'done' | 'failed';
type KeyId = Answer | 'bug' | 'send' | 'skip' | 'back' | 'close';

interface Key {
  readonly id: KeyId;
  readonly rect: Rect;
  readonly label: string;
}

export const NOTE_MAX = 280;
const W = 296;
const PAD = 14;
const KEY_H = 24;
const KEY_W = 130;
const BODY = lineHeight('body');
const SCRIM = 0.6;
const HEIGHT: Readonly<Record<Step, number>> = { ask: 174, write: 200, sending: 200, done: 112, failed: 200 };
// The line under the text field of a bug report is one row longer.
const BUG_EXTRA_H = BODY;
const TOUCH_FONT_PX = 16;
const FIELD_PAD = { x: 5, y: 3 };
const ANSWERS: readonly Answer[] = ['yes', 'maybe', 'no'];

const WORDS = {
  feedback: {
    title: 'FEEDBACK',
    ask: 'Want to tell us why?',
    hint: 'What was fun, or where did you stop?',
    send: 'Send note',
    skip: 'No note',
    extra: 'Please leave out personal details.',
  },
  bug: {
    title: 'REPORT A BUG',
    ask: 'What went wrong?',
    hint: 'What happened, and what did you expect?',
    send: 'Send report',
    skip: 'Cancel',
    extra: 'We also get a picture of the game, your deck and settings, your browser and your screen size.',
  },
} as const;
const FIGHT_EXTRA =
  'We also get a picture of the game, this fight, your deck and settings, your browser and your screen size.';

export function createReportPopup(options: ReportPopupOptions): Screen {
  let kind = options.kind;
  let step: Step = kind === 'feedback' ? 'ask' : 'write';
  let answer: Answer | undefined;
  let answerSent: Promise<boolean> | null = null;
  let focus = 0;
  let closed = false;
  let mouse = { x: -1, y: -1 };
  let pressed: KeyId | null = null;
  const display = document.querySelector<HTMLCanvasElement>('#game');
  const field = makeField();

  function makeField(): HTMLTextAreaElement {
    const made = document.createElement('textarea');
    made.maxLength = NOTE_MAX;
    made.hidden = true;
    Object.assign(made.style, {
      position: 'absolute',
      boxSizing: 'border-box',
      margin: '0',
      border: '0',
      outline: 'none',
      resize: 'none',
      background: 'transparent',
      color: F.strong,
      fontFamily: '"Departure Mono", monospace',
    });
    made.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
      else if (event.key === 'Tab') display?.focus();
      else return;
      event.preventDefault();
    });
    display?.insertAdjacentElement('afterend', made);
    return made;
  }

  function frame(): Rect {
    const h = HEIGHT[step] + (kind === 'bug' && step !== 'done' ? BUG_EXTRA_H : 0);
    return { x: (GRID_W - W) / 2, y: Math.round((GRID_H - h) / 2), w: W, h };
  }

  function fieldRect(): Rect {
    const pop = frame();
    return { x: pop.x + PAD, y: pop.y + 66, w: W - 2 * PAD, h: 62 };
  }

  function keys(): Key[] {
    const pop = frame();
    const close: Key = { id: 'close', rect: popoutClose(pop), label: 'Close' };
    if (step === 'ask') {
      const w = 84;
      const at = (index: number): Rect => ({ x: pop.x + PAD + index * (w + 8), y: pop.y + 66, w, h: 32 });
      const bug = { x: pop.x + PAD, y: pop.y + pop.h - KEY_H - PAD, w: W - 2 * PAD, h: KEY_H };
      return [
        ...ANSWERS.map((id, index) => ({ id, rect: at(index), label: id })),
        { id: 'bug', rect: bug, label: 'Report a bug' },
        close,
      ];
    }
    const y = pop.y + pop.h - KEY_H - PAD;
    if (step === 'done') {
      return [
        {
          id: 'back',
          rect: { x: pop.x + (W - 148) / 2, y, w: 148, h: KEY_H },
          label: options.inFight ? 'Back to menu' : 'Back to map',
        },
        close,
      ];
    }
    const send = step === 'sending' ? 'Sending' : step === 'failed' ? 'Try again' : WORDS[kind].send;
    return [
      { id: 'send', rect: { x: pop.x + PAD, y, w: KEY_W, h: KEY_H }, label: send },
      { id: 'skip', rect: { x: pop.x + W - PAD - KEY_W, y, w: KEY_W, h: KEY_H }, label: WORDS[kind].skip },
      close,
    ];
  }

  function stateOf(id: KeyId, rect: Rect): KeyState {
    if (id === 'send' && step === 'sending') return 'disabled';
    if (pressed === id) return 'pressed';
    return contains(rect, mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  function go(next: Step): void {
    if (closed) return;
    step = next;
    focus = 0;
    if (next === 'write') {
      const { ask, hint } = WORDS[kind];
      field.placeholder = hint;
      field.setAttribute('aria-label', ask);
      options.announcer.say(kind === 'bug' ? ask : `Thank you. ${ask}`);
      placeField();
      field.focus();
    } else if (next === 'done') {
      display?.focus();
      options.announcer.say('Sent. Thank you.');
    } else if (next === 'failed') options.announcer.say('Not sent. Your text is still here.');
  }

  function close(): void {
    if (closed) return;
    closed = true;
    field.remove();
    display?.focus();
    options.onClose();
  }

  async function sendNote(): Promise<void> {
    const note = field.value.trim();
    if (!note) {
      options.announcer.say('Write a few words first.');
      field.focus();
      return;
    }
    go('sending');
    await answerSent;
    go((await options.send(kind, { ...(answer ? { answer } : {}), note })) ? 'done' : 'failed');
  }

  function fire(id: KeyId): void {
    if (id === 'yes' || id === 'maybe' || id === 'no') {
      answer = id;
      answerSent = options.send(kind, { answer });
      go('write');
    } else if (id === 'bug') {
      kind = 'bug';
      go('write');
    } else if (id === 'send') {
      if (step !== 'sending') void sendNote();
    } else close();
  }

  function placeField(): void {
    field.hidden = step === 'ask' || step === 'done';
    field.readOnly = step === 'sending';
    if (field.hidden || !display) return;
    const box = display.getBoundingClientRect();
    const scale = box.width / GRID_W;
    const r = fieldRect();
    // A phone zooms the page into a field with smaller letters than this.
    const font = Math.max(11 * scale, matchMedia('(pointer: coarse)').matches ? TOUCH_FONT_PX : 0);
    Object.assign(field.style, {
      left: `${box.left + window.scrollX + r.x * scale}px`,
      top: `${box.top + window.scrollY + r.y * scale}px`,
      width: `${r.w * scale}px`,
      height: `${r.h * scale}px`,
      padding: `${FIELD_PAD.y * scale}px ${FIELD_PAD.x * scale}px`,
      fontSize: `${font}px`,
      lineHeight: `${BODY / 11}`,
    });
  }

  function drawWriting(ctx: CanvasRenderingContext2D, pop: Rect): void {
    const words = WORDS[kind];
    const x = pop.x + PAD;
    const y = pop.y + POPOUT_HEAD;
    if (answer) {
      drawIcon(ctx, 'check', x, y + 5, F.cover.light);
      drawText(ctx, `Your answer: ${answer}. Thank you.`, x + ICON_SIZE + 6, y + 4, 'body', F.strong);
    }
    drawText(ctx, words.ask, x, y + (answer ? 18 : 12), 'body', answer ? F.text : F.strong);
    const r = fieldRect();
    const writing = document.activeElement === field;
    fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, writing ? F.strong : F.line);
    fillRect(ctx, r, F.ink);
    const failed = step === 'failed';
    const under = failed
      ? 'Not sent. Your text is still here.'
      : kind === 'bug' && options.inFight
        ? FIGHT_EXTRA
        : words.extra;
    wrapText(under, 'body', W - 2 * PAD).forEach((line, index) => {
      drawText(ctx, line, x, r.y + r.h + 3 + index * BODY, 'body', failed ? F.damage.light : F.muted);
    });
  }

  if (step === 'write') go('write');
  else
    options.announcer.say(
      'Would you play Gauntlet again? Yes, maybe or no. There is also a key to report a bug. Escape closes.',
    );

  return {
    draw(ctx) {
      placeField();
      dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
      const pop = frame();
      const list = keys();
      const x = pop.x + PAD;
      const y = pop.y + POPOUT_HEAD;
      drawPopoutFrame(ctx, pop, WORDS[kind].title, 'terminal', stateOf('close', popoutClose(pop)));
      if (step === 'ask') {
        drawText(ctx, 'Would you play Gauntlet again?', x, y + 12, 'body', F.strong);
        drawText(ctx, 'One press is all we need. No account.', x, y + 80, 'body', F.muted);
      } else if (step === 'done') {
        drawIcon(ctx, 'check', x, y + 11, F.cover.light);
        drawText(ctx, 'Sent. Thank you.', x + ICON_SIZE + 6, y + 10, 'body', F.strong);
      } else drawWriting(ctx, pop);
      list.forEach((key, index) => {
        if (key.id !== 'close') drawTextKey(ctx, key.rect, key.label, stateOf(key.id, key.rect));
        if (index === focus && document.activeElement !== field) drawFocusRing(ctx, key.rect);
      });
    },

    pointer(input: PointerInput) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        pressed = null;
        return;
      }
      mouse = { x: input.x, y: input.y };
      const at = keys().find((key) => contains(key.rect, input.x, input.y))?.id ?? null;
      if (input.kind === 'down') pressed = at;
      if (input.kind !== 'up') return;
      const fired = pressed !== null && pressed === at ? pressed : null;
      pressed = null;
      if (fired) fire(fired);
    },

    key(key) {
      const list = keys();
      if (key === 'Escape') close();
      else if (key === 'ArrowRight' || key === 'ArrowDown') focus = (focus + 1) % list.length;
      else if (key === 'ArrowLeft') focus = (focus + list.length - 1) % list.length;
      else if (key === 'ArrowUp') {
        if (field.hidden) focus = (focus + list.length - 1) % list.length;
        else field.focus();
      } else if (key === 'Enter' || key === ' ') {
        const chosen = list[focus];
        if (chosen) fire(chosen.id);
      }
      return key !== 'Tab';
    },
  };
}
