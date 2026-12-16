import { afterEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './motion';
import { createScreenWipe, drawWipe, WIPE_MS, wipeLook } from './screen-wipe';
import { GRID_H, GRID_W } from './viewport';

const STEP = 4;
const COLS = GRID_W / STEP;
const ROWS = GRID_H / STEP;
const LOOK = { fill: '#111111', lit: '#333333' };

afterEach(() => {
  setReducedMotion(null);
  vi.unstubAllGlobals();
});

function recorder() {
  const rects: { x: number; y: number; w: number; h: number; alpha: number }[] = [];
  const state = { fillStyle: '', globalAlpha: 1, imageSmoothingEnabled: false, calls: 0 };
  const ctx = new Proxy(state, {
    get(target, name: string) {
      if (name in target) return target[name as keyof typeof state];
      return (...args: number[]) => {
        target.calls += 1;
        if (name !== 'fillRect') return;
        const [x = 0, y = 0, w = 0, h = 0] = args;
        rects.push({ x, y, w, h, alpha: target.globalAlpha });
      };
    },
  }) as unknown as CanvasRenderingContext2D;
  // The share of the screen that the rectangles hide, sampled every 4 dp.
  const covered = () => {
    const hit = new Uint8Array(COLS * ROWS);
    for (const r of rects) {
      for (let y = Math.ceil(r.y / STEP); y * STEP < r.y + r.h; y += 1) {
        for (let x = Math.ceil(r.x / STEP); x * STEP < r.x + r.w; x += 1) hit[y * COLS + x] = 1;
      }
    }
    return hit.reduce((sum, on) => sum + on, 0) / hit.length;
  };
  return { ctx, rects, state, covered };
}

describe('drawWipe', () => {
  for (const focus of [undefined, { x: 150, y: 165 }, { x: 431, y: 77 }]) {
    it(`closes over more and more of the screen, then opens, around ${focus ? `${focus.x},${focus.y}` : 'the middle'}`, () => {
      const shares = (stage: 'close' | 'open') =>
        [0, 0.2, 0.4, 0.6, 0.8, 1].map((amount) => {
          const { ctx, covered } = recorder();
          drawWipe(ctx, stage, amount, LOOK, focus);
          return covered();
        });
      const closing = shares('close');
      expect(closing[0]).toBe(0);
      expect(closing.at(-1)).toBe(1);
      expect(closing).toEqual([...closing].sort((a, b) => a - b));
      const opening = shares('open');
      expect(opening[0]).toBe(1);
      expect(opening.at(-1)).toBe(0);
      expect(opening).toEqual([...opening].sort((a, b) => b - a));
    });
  }

  it('draws on whole pixels of the screen, in 20 calls at most', () => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => recorder().ctx }) });
    for (const stage of ['close', 'open'] as const) {
      for (let amount = 0.05; amount < 1; amount += 0.05) {
        const { ctx, rects, state } = recorder();
        drawWipe(ctx, stage, amount, { ...LOOK, icon: 'trophy' }, { x: 431, y: 77 });
        expect(state.calls).toBeLessThanOrEqual(20);
        for (const r of rects) {
          expect([r.x, r.y, r.w, r.h].every(Number.isInteger)).toBe(true);
          expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= GRID_W && r.y + r.h <= GRID_H).toBe(true);
        }
      }
    }
  });

  it('fades for reduced motion with one rectangle', () => {
    const { ctx, rects } = recorder();
    drawWipe(ctx, 'close', 0.25, LOOK, undefined, true);
    expect(rects).toEqual([{ x: 0, y: 0, w: GRID_W, h: GRID_H, alpha: 0.25 }]);
  });
});

describe('wipeLook', () => {
  it('takes the colors of the field of the fight, and tells a win from a loss by the icon too', () => {
    expect(wipeLook('fight', 'plum').fill).toBe('#45293f');
    expect(wipeLook('fight', 'nowhere').fill).toBe(wipeLook('fight').fill);
    expect(wipeLook('won').icon).not.toBe(wipeLook('lost').icon);
    expect(wipeLook('won').lit).not.toBe(wipeLook('lost').lit);
    expect(wipeLook('left').icon).toBeUndefined();
    expect(wipeLook('shop').icon).toBe('cookie');
    expect(wipeLook('shop').lit).not.toBe(wipeLook('won').lit);
  });
});

describe('createScreenWipe', () => {
  const total = WIPE_MS.close + WIPE_MS.hold + WIPE_MS.open;
  const options = (change: () => void) => ({ look: LOOK, change });

  it('changes the screen once, under a full cover, and ends in 900 ms', () => {
    const wipe = createScreenWipe();
    let changes = 0;
    wipe.start(options(() => (changes += 1)));
    expect(total).toBe(900);
    for (let t = 1000; t < 1000 + WIPE_MS.close; t += 33) {
      wipe.draw(recorder().ctx, t);
      expect(changes).toBe(0);
    }
    const atCover = recorder();
    wipe.draw(atCover.ctx, 1000 + WIPE_MS.close + 5);
    expect(changes).toBe(1);
    expect(atCover.covered()).toBe(1);
    const held = recorder();
    wipe.draw(held.ctx, 1000 + WIPE_MS.close + 40);
    expect(held.covered()).toBe(1);
    expect(wipe.active()).toBe(true);
    wipe.draw(recorder().ctx, 1000 + total + 10);
    expect(changes).toBe(1);
    expect(wipe.active()).toBe(false);
  });

  it('opens from a full cover even when the frame of the change was late', () => {
    const wipe = createScreenWipe();
    wipe.start(options(() => undefined));
    wipe.draw(recorder().ctx, 0);
    wipe.draw(recorder().ctx, 5000);
    const next = recorder();
    wipe.draw(next.ctx, 5033);
    expect(next.covered()).toBe(1);
  });

  it('changes the screen when it is skipped or replaced before the cover', () => {
    const wipe = createScreenWipe();
    let changes = 0;
    wipe.start(options(() => (changes += 1)));
    wipe.draw(recorder().ctx, 0);
    wipe.skip();
    expect(changes).toBe(1);
    expect(wipe.active()).toBe(false);
    wipe.start(options(() => (changes += 1)));
    wipe.start(options(() => (changes += 1)));
    expect(changes).toBe(2);
    wipe.skip();
    wipe.skip();
    expect(changes).toBe(3);
  });

  it('fades when motion is reduced', () => {
    setReducedMotion(true);
    const wipe = createScreenWipe();
    wipe.start(options(() => undefined));
    wipe.draw(recorder().ctx, 0);
    const half = recorder();
    wipe.draw(half.ctx, WIPE_MS.close / 2);
    expect(half.rects).toEqual([{ x: 0, y: 0, w: GRID_W, h: GRID_H, alpha: 0.5 }]);
  });
});
