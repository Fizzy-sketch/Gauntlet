import { describe, expect, it } from 'vitest';
import { createPressLock } from './press-lock';

describe('createPressLock', () => {
  it('lets the first press act and holds its key until the lock ends', () => {
    let t = 1000;
    const lock = createPressLock(400, () => t);
    expect(lock.press('reroll')).toBe(true);
    expect(lock.held('reroll')).toBe(true);
    expect(lock.held('pane')).toBe(false);
    t += 399;
    expect(lock.active()).toBe(true);
    t += 1;
    expect(lock.active()).toBe(false);
    expect(lock.held('reroll')).toBe(false);
  });

  it('drops quick presses and waits again after each, on the key that acted', () => {
    let t = 0;
    const lock = createPressLock(400, () => t);
    expect(lock.press('reroll')).toBe(true);
    for (let n = 0; n < 5; n += 1) {
      t += 300;
      expect(lock.press(n % 2 ? 'pane' : 'reroll')).toBe(false);
      expect(lock.held('reroll')).toBe(true);
      expect(lock.held('pane')).toBe(false);
    }
    t += 400;
    expect(lock.press('pane')).toBe(true);
    expect(lock.held('pane')).toBe(true);
  });
});
