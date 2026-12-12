import { describe, expect, it } from 'vitest';
import { staysWithBrowser } from './keys';

const plain = { ctrlKey: false, metaKey: false, altKey: false };

describe('staysWithBrowser', () => {
  it('keeps Tab with the browser, so the player can always leave the game canvas', () => {
    expect(staysWithBrowser({ ...plain, key: 'Tab' })).toBe(true);
  });

  it('keeps browser shortcuts with the browser', () => {
    expect(staysWithBrowser({ ...plain, key: 'r', ctrlKey: true })).toBe(true);
    expect(staysWithBrowser({ ...plain, key: 'ArrowLeft', altKey: true })).toBe(true);
    expect(staysWithBrowser({ ...plain, key: 'F5' })).toBe(true);
  });

  it('gives the game keys to the screen', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape', 'F2', 'e']) {
      expect(staysWithBrowser({ ...plain, key })).toBe(false);
    }
  });
});
