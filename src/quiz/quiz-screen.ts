// The popup of the orb: choose how hard a question you want, answer it, and take what it pays. It is drawn over the world map.

import type { Rng, ShopState } from '../shop';
import type { KeyState } from '../ui';
import {
  BUTTON_H,
  type ButtonSpec,
  contains,
  createButtonSet,
  drawText,
  GRID_H,
  GRID_W,
  lineHeight,
  type Screen,
  wrapText,
} from '../ui';
import { dimRect } from '../ui/components';
import { F } from '../ui/fight-theme';
import { drawIcon, ICON_SIZE } from '../ui/icons';
import { drawPopoutFrame, POPOUT_HEAD, popoutClose } from '../ui/popout';
import { canAsk, drawQuestion, pay, type Question, shuffled, TIERS, type Tier } from './quiz-logic';

export interface QuizOptions {
  readonly state: ShopState;
  readonly rng: Rng;
  readonly used: Set<string>;
  readonly claimed: Set<Tier>;
  // The tiers tried since the last battle. The run empties it when a battle ends.
  readonly tried: Set<Tier>;
  changed(): void;
  readonly say: (words: string) => void;
  onClose(): void;
}

const PANEL = { x: Math.round((GRID_W - 420) / 2), y: 36, w: 420, h: 288 };
const PAD = 16;
const GAP = 8;
const BODY_W = PANEL.w - 2 * PAD;

type Phase =
  | { readonly kind: 'pick' }
  | {
      readonly kind: 'ask';
      readonly tier: Tier;
      readonly question: Question;
      readonly choices: ReturnType<typeof shuffled>;
    }
  | { readonly kind: 'done'; readonly lines: readonly string[]; readonly good: boolean };

const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function createQuizPopup(options: QuizOptions): Screen {
  let phase: Phase = { kind: 'pick' };
  let mouse = { x: -1, y: -1 };
  let pressedClose = false;
  const closeState = (): KeyState =>
    pressedClose ? 'pressed' : contains(popoutClose(PANEL), mouse.x, mouse.y) ? 'hover' : 'idle';

  const row = (index: number, count: number) => ({
    x: PANEL.x + PAD,
    y: PANEL.y + PANEL.h - PAD - (count - index) * (BUTTON_H + GAP) + GAP,
    w: BODY_W,
    h: BUTTON_H,
  });

  const open = (tier: Tier) => canAsk(tier, options.claimed, options.tried);

  function choose(tier: Tier): void {
    if (!open(tier)) return;
    const question = drawQuestion(tier, options.used, options.rng);
    if (!question) {
      phase = { kind: 'done', good: false, lines: ['The orb is quiet.', `It has no more ${tier} questions for you.`] };
      options.say('The orb has no more questions of that level.');
      return;
    }
    // The try is spent when the question is shown, so closing the orb or the page does not give it back.
    options.used.add(question.id);
    options.tried.add(tier);
    options.changed();
    phase = { kind: 'ask', tier, question, choices: shuffled(question, options.rng) };
    options.say(question.ask);
  }

  function answer(right: boolean, tier: Tier): void {
    if (!right) {
      phase = { kind: 'done', good: false, lines: ['Wrong.', 'The orb dims until your next battle.'] };
      options.say('Wrong answer. You can try this difficulty again after your next battle.');
      return;
    }
    options.claimed.add(tier);
    const paid = pay(options.state, tier, options.rng);
    options.changed();
    const lines = ['Right!', `+${paid.cookies} Cookies`];
    if (paid.gain) lines.push(`+ card: ${paid.gain.card.name}${paid.gain.isNew ? ' (new)' : ''}`);
    phase = { kind: 'done', good: true, lines };
    options.say(`Right answer. ${lines.slice(1).join(', ')}.`);
  }

  const buttons = createButtonSet((): readonly ButtonSpec[] => {
    if (phase.kind === 'pick') {
      const count = TIERS.length + 1;
      return [
        ...TIERS.map(
          (tier, i): ButtonSpec => ({
            rect: row(i, count),
            label: cap(tier),
            disabled: !open(tier),
            kind: tier === 'hard' ? 'danger' : tier === 'medium' ? 'primary' : 'confirm',
            act: () => choose(tier),
          }),
        ),
        { rect: row(TIERS.length, count), label: 'Leave', kind: 'neutral', act: options.onClose },
      ];
    }
    if (phase.kind === 'ask') {
      const { choices, tier } = phase;
      return choices.map(
        (choice, i): ButtonSpec => ({
          rect: row(i, choices.length),
          label: choice.text,
          kind: 'neutral',
          act: () => answer(choice.right, tier),
        }),
      );
    }
    return [{ rect: row(0, 1), label: 'Close', kind: 'neutral', act: options.onClose }];
  });

  const firstOpen = TIERS.findIndex(open);
  buttons.focus(firstOpen < 0 ? TIERS.length : firstOpen);

  return {
    draw(ctx) {
      dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, 0.6);
      drawPopoutFrame(ctx, PANEL, 'THE ORB', 'detect', closeState());
      const top = PANEL.y + POPOUT_HEAD + 10;
      const line = lineHeight('body');
      const write = (text: string, y: number, color: string) =>
        wrapText(text, 'body', BODY_W).forEach((words, i) => {
          drawText(ctx, words, PANEL.x + PAD, y + i * line, 'body', color);
        });
      if (phase.kind === 'pick') {
        const spent = options.claimed.size === TIERS.length;
        const middle = PANEL.x + PANEL.w / 2;
        const resting = !spent && !TIERS.some(open);
        const title = spent ? 'The orb is spent.' : resting ? 'The orb rests.' : 'The orb hums.';
        drawText(ctx, title, middle, top, 'heading', F.strong, 'center');
        wrapText(
          spent
            ? 'It has nothing more to give you.'
            : resting
              ? 'It will ask again after your next battle.'
              : 'One try at each difficulty between battles. A right answer is paid once. A wrong answer pays nothing.',
          'body',
          BODY_W,
        ).forEach((words, i) => {
          drawText(ctx, words, middle, top + lineHeight('heading') + 6 + i * line, 'body', F.text, 'center');
        });
      } else if (phase.kind === 'ask') {
        write(`${cap(phase.tier)} question`, top, F.muted);
        write(phase.question.ask, top + line + 4, F.strong);
      } else {
        phase.lines.forEach((text, i) => {
          drawText(
            ctx,
            text,
            PANEL.x + PAD,
            top + (i === 0 ? 0 : lineHeight('heading') + 4 + (i - 1) * (line + 4)),
            i === 0 ? 'heading' : 'body',
            phase.kind === 'done' && phase.good ? (i === 0 ? F.cover.light : F.cookies.light) : F.muted,
          );
        });
      }
      buttons.draw(ctx);
      // A check on a tier that was paid, a lock on one that waits for the next battle.
      if (phase.kind === 'pick') {
        TIERS.forEach((tier, i) => {
          const face = row(i, TIERS.length + 1);
          const x = face.x + face.w - PAD - ICON_SIZE;
          const y = face.y + Math.round((face.h - ICON_SIZE) / 2);
          if (options.claimed.has(tier)) drawIcon(ctx, 'check', x, y, F.cover.light);
          else if (options.tried.has(tier)) drawIcon(ctx, 'lock', x, y, F.muted);
        });
      }
    },
    pointer(input) {
      if (input.kind === 'leave') {
        mouse = { x: -1, y: -1 };
        pressedClose = false;
      } else {
        mouse = { x: input.x, y: input.y };
        const onClose = contains(popoutClose(PANEL), input.x, input.y);
        if (input.kind === 'down' && onClose) pressedClose = true;
        if (input.kind === 'up') {
          const fire = pressedClose && onClose;
          pressedClose = false;
          if (fire) return options.onClose();
        }
        if (pressedClose) return;
      }
      buttons.pointer(input);
    },
    key(key) {
      if (key === 'Escape') {
        options.onClose();
        return true;
      }
      return buttons.key(key);
    },
  };
}
