import { describe, expect, it } from 'vitest';
import { FRAME_MS, frameDue, STILL_MS, stillDue } from './shell';

/** Frames drawn in one second on a display that refreshes `hz` times a second. */
function drawnPerSecond(hz: number): number {
  let last: number | null = null;
  let drawn = 0;
  for (let frame = 0; frame < hz; frame += 1) {
    const timeMs = (frame * 1000) / hz;
    if (!frameDue(timeMs, last)) continue;
    last = timeMs;
    drawn += 1;
  }
  return drawn;
}

describe('frameDue', () => {
  it('draws the first frame', () => {
    expect(frameDue(1234, null)).toBe(true);
  });

  it('draws every second frame at 60 Hz', () => {
    expect(drawnPerSecond(60)).toBe(30);
  });

  it('stays at or under 30 frames a second on faster displays', () => {
    for (const hz of [75, 90, 120, 144, 240]) {
      const drawn = drawnPerSecond(hz);
      expect(drawn).toBeLessThanOrEqual(30);
      expect(drawn).toBeGreaterThanOrEqual(24);
    }
  });

  it('does not slow a 30 Hz display', () => {
    expect(drawnPerSecond(30)).toBe(30);
  });

  it('draws when the clock goes back', () => {
    expect(frameDue(10, 10 + 5 * FRAME_MS)).toBe(true);
  });
});

describe('stillDue', () => {
  it('draws a still screen first, after an input, and when the last frame is old', () => {
    expect(stillDue(0, null, false)).toBe(true);
    expect(stillDue(50, 10, true)).toBe(true);
    expect(stillDue(10 + STILL_MS, 10, false)).toBe(true);
  });

  it('keeps the last frame up between those', () => {
    expect(stillDue(10 + FRAME_MS, 10, false)).toBe(false);
    expect(stillDue(9 + STILL_MS, 10, false)).toBe(false);
  });
});
