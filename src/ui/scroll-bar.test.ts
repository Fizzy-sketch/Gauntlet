import { describe, expect, it } from 'vitest';
import { clampScroll, maxScroll, scrollAt, scrollBar } from './scroll-bar';

describe('the scroll bar of a list that opens at the bottom', () => {
  it('has no thumb when the whole list fits', () => {
    expect(scrollBar(100, 200, 0, 180)).toBeNull();
    expect(maxScroll(100, 200)).toBe(0);
  });

  it('puts the thumb at the bottom of the track for the newest line and at the top for the oldest', () => {
    const newest = scrollBar(600, 200, 0, 180);
    const oldest = scrollBar(600, 200, 400, 180);
    expect(newest).toEqual({ top: 120, h: 60 });
    expect(oldest).toEqual({ top: 0, h: 60 });
  });

  it('never makes the thumb too small to grab', () => {
    expect(scrollBar(100000, 200, 0, 180)?.h).toBe(12);
  });

  it('keeps the scroll inside the list', () => {
    expect(clampScroll(-20, 600, 200)).toBe(0);
    expect(clampScroll(9999, 600, 200)).toBe(400);
  });

  it('turns a dragged thumb back into the same scroll', () => {
    for (const fromBottom of [0, 100, 400]) {
      const bar = scrollBar(600, 200, fromBottom, 180);
      expect(scrollAt(bar?.top ?? -1, 600, 200, 180)).toBe(fromBottom);
    }
  });
});
