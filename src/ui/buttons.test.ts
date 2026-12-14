import { describe, expect, it } from 'vitest';
import { type ButtonSpec, createButtonSet } from './buttons';

function make(disabledSecond = false) {
  const fired: string[] = [];
  const specs: ButtonSpec[] = [
    { rect: { x: 0, y: 0, w: 50, h: 24 }, label: 'One', kind: 'confirm', act: () => fired.push('one') },
    {
      rect: { x: 60, y: 0, w: 50, h: 24 },
      label: 'Two',
      kind: 'neutral',
      disabled: disabledSecond,
      act: () => fired.push('two'),
    },
    { rect: { x: 120, y: 0, w: 50, h: 24 }, label: 'Three', kind: 'danger', act: () => fired.push('three') },
  ];
  return { fired, set: createButtonSet(() => specs) };
}

describe('createButtonSet', () => {
  it('fires a button when the press and the release are on it', () => {
    const { fired, set } = make();
    set.pointer({ kind: 'down', x: 70, y: 10 });
    set.pointer({ kind: 'up', x: 70, y: 10 });
    expect(fired).toEqual(['two']);
    expect(set.focused).toBe(1);
  });

  it('does not fire when the release is off the pressed button', () => {
    const { fired, set } = make();
    set.pointer({ kind: 'down', x: 10, y: 10 });
    set.pointer({ kind: 'up', x: 70, y: 10 });
    expect(fired).toEqual([]);
  });

  it('does not fire when a button becomes disabled before release', () => {
    const fired: string[] = [];
    let disabled = false;
    const set = createButtonSet(() => [
      { rect: { x: 0, y: 0, w: 50, h: 24 }, label: 'One', kind: 'confirm', disabled, act: () => fired.push('one') },
    ]);
    set.pointer({ kind: 'down', x: 10, y: 10 });
    disabled = true;
    set.pointer({ kind: 'up', x: 10, y: 10 });
    expect(fired).toEqual([]);
  });

  it('does not fire when the pointer leaves the screen before the release', () => {
    const { fired, set } = make();
    set.pointer({ kind: 'down', x: 10, y: 10 });
    set.pointer({ kind: 'leave', x: -1, y: -1 });
    set.pointer({ kind: 'up', x: 10, y: 10 });
    expect(fired).toEqual([]);
  });

  it('says if the pointer is over a button', () => {
    const { set } = make();
    expect(set.pointer({ kind: 'move', x: 10, y: 10 })).toBe(true);
    expect(set.pointer({ kind: 'move', x: 55, y: 10 })).toBe(false);
  });

  it('moves the focus with the arrow keys and wraps at the ends', () => {
    const { set } = make();
    set.key('ArrowLeft');
    expect(set.focused).toBe(2);
    set.key('ArrowRight');
    expect(set.focused).toBe(0);
  });

  it('fires the focused button with Enter and with Space', () => {
    const { fired, set } = make();
    set.key('ArrowRight');
    set.key('Enter');
    set.key(' ');
    expect(fired).toEqual(['two', 'two']);
  });

  it('skips a disabled button with the keys and ignores a press on it', () => {
    const { fired, set } = make(true);
    set.key('ArrowRight');
    expect(set.focused).toBe(2);
    set.pointer({ kind: 'down', x: 70, y: 10 });
    set.pointer({ kind: 'up', x: 70, y: 10 });
    expect(fired).toEqual([]);
  });

  it('leaves other keys for the screen', () => {
    const { set } = make();
    expect(set.key('Escape')).toBe(false);
  });
});
