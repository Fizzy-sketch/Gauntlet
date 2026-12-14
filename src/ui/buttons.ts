// A row of canvas buttons with press, focus and keyboard handling, so a screen does not write it again. Owner: Cameron (lead).
import { type ButtonKind, drawButton, drawFocusRing } from './components';
import { contains, type Rect } from './layout';
import type { PointerInput } from './shell';

export interface ButtonSpec {
  readonly rect: Rect;
  readonly label: string;
  readonly kind: ButtonKind;
  readonly disabled?: boolean;
  act(): void;
}

export interface ButtonSet {
  readonly focused: number;
  draw(ctx: CanvasRenderingContext2D, showFocus?: boolean): void;
  pointer(input: PointerInput): boolean;
  key(key: string): boolean;
  focus(index: number): void;
}

export function createButtonSet(specs: () => readonly ButtonSpec[]): ButtonSet {
  let focused = 0;
  let pressed = -1;
  const usable = (index: number) => {
    const spec = specs()[index];
    return spec !== undefined && !spec.disabled;
  };
  const step = (by: number) => {
    const count = specs().length;
    for (let i = 1; i <= count; i += 1) {
      const next = (focused + by * i + count * i) % count;
      if (usable(next)) {
        focused = next;
        return;
      }
    }
  };

  return {
    get focused() {
      return focused;
    },
    draw(ctx, showFocus = true) {
      specs().forEach((spec, i) => {
        const state = spec.disabled ? 'disabled' : pressed === i ? 'pressed' : 'idle';
        drawButton(ctx, spec.rect, spec.label, spec.kind, state);
        if (showFocus && focused === i) drawFocusRing(ctx, spec.rect);
      });
    },
    pointer(input) {
      const over = specs().findIndex((spec) => contains(spec.rect, input.x, input.y));
      if (input.kind === 'leave') pressed = -1;
      if (input.kind === 'down' && usable(over)) {
        pressed = over;
        focused = over;
      }
      if (input.kind === 'up') {
        const fire = pressed >= 0 && pressed === over ? specs()[pressed] : undefined;
        pressed = -1;
        if (fire && !fire.disabled) fire.act();
      }
      return over >= 0;
    },
    key(key) {
      if (key === 'ArrowRight' || key === 'ArrowDown') step(1);
      else if (key === 'ArrowLeft' || key === 'ArrowUp') step(-1);
      else if ((key === 'Enter' || key === ' ') && usable(focused)) specs()[focused]?.act();
      else return false;
      return true;
    },
    focus(index) {
      if (usable(index)) focused = index;
    },
  };
}
