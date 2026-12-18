// Checks that a double click or a held key in the shop spends or sells once. Owner: Cameron (lead).
import { afterEach, describe, expect, it, vi } from 'vitest';
import shop from '../shop/shop.json';
import { mulberry32, newState, type ShopState } from '../shop/shop-logic';
import { createShopScreen } from '../shop/shop-screen';

vi.mock('../audio', async (original) => ({
  ...(await original<typeof import('../audio')>()),
  playCrateReveal: () => ({ stop() {}, skip() {}, jump() {} }),
  duckMusic() {},
}));

let onKeydown: ((event: { repeat: boolean }) => void) | undefined;
let clock = 0;

const canvas = () =>
  new Proxy(
    {},
    {
      get: (_target, name: string) => {
        if (name === 'getTransform') return () => ({ a: 1 });
        if (name === 'getImageData') return () => ({ data: [] });
        return () => undefined;
      },
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D;

function shopWith(state: ShopState, tab = 'market') {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: canvas }) });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false }),
    addEventListener: (_: string, listener: (event: { repeat: boolean }) => void) => {
      onKeydown = listener;
    },
  });
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  return createShopScreen({ seed: 7, state, tab });
}

function press(screen: ReturnType<typeof shopWith>, key: string, repeat = false) {
  onKeydown?.({ repeat });
  return screen.key?.(key);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the shop under quick presses', () => {
  it('rerolls once for a double press, and again after a pause', () => {
    clock = 10_000;
    const state = { ...newState(mulberry32(1)), cookies: 100 };
    const screen = shopWith(state);
    const cost = shop.market.reroll.cost;
    press(screen, 'ArrowUp');
    press(screen, 'Enter');
    clock += 120;
    press(screen, 'Enter');
    expect(state.cookies).toBe(100 - cost);
    clock += 300;
    press(screen, 'Enter');
    expect(state.cookies).toBe(100 - cost);
    clock += 1000;
    press(screen, 'Enter');
    expect(state.cookies).toBe(100 - 2 * cost);
  });

  it('never acts on a held Enter', () => {
    clock = 20_000;
    const state = { ...newState(mulberry32(2)), cookies: 100 };
    const screen = shopWith(state);
    press(screen, 'ArrowUp');
    press(screen, 'Enter');
    for (let n = 1; n <= 20; n += 1) {
      clock += 600;
      expect(press(screen, 'Enter', true)).toBe(true);
    }
    expect(state.cookies).toBe(100 - shop.market.reroll.cost);
  });

  it('buys a market card from the key of the pane only', () => {
    clock = 50_000;
    const state = { ...newState(mulberry32(5)), cookies: 5000 };
    const screen = shopWith(state);
    screen.draw(canvas(), 0);
    for (let x = 10; x < 436; x += 6) {
      for (let y = 120; y < 304; y += 6) {
        clock += 1000;
        screen.pointer?.({ kind: 'down', x, y });
        screen.pointer?.({ kind: 'up', x, y });
        screen.draw(canvas(), clock);
      }
    }
    expect(state.cookies).toBe(5000);
    expect(state.shelf.every(Boolean)).toBe(true);
    clock += 1000;
    screen.pointer?.({ kind: 'down', x: 540, y: 282 });
    screen.draw(canvas(), clock);
    clock += 100;
    screen.pointer?.({ kind: 'down', x: 540, y: 282 });
    expect(state.shelf.filter((card) => card === null)).toHaveLength(1);
  });

  it('draws again when the lock of a press ends, so the key comes back up', () => {
    clock = 60_000;
    const state = { ...newState(mulberry32(6)), cookies: 100 };
    const screen = shopWith(state);
    screen.draw(canvas(), clock);
    press(screen, 'ArrowUp');
    press(screen, 'Enter');
    const frame = 2000;
    for (let n = 0; n < 20; n += 1) screen.draw(canvas(), frame);
    expect(state.cookies).toBe(85);
    expect(screen.needsFrame?.(frame)).toBe(false);
    clock += 400;
    expect(screen.needsFrame?.(frame)).toBe(true);
    screen.draw(canvas(), frame);
    expect(screen.needsFrame?.(frame)).toBe(false);
  });

  it('opens a crate from the key of the pane only', () => {
    clock = 40_000;
    const state = { ...newState(mulberry32(4)), cookies: 5000 };
    const screen = shopWith(state, 'crates');
    screen.draw(canvas(), 0);
    for (let x = 10; x < 436; x += 6) {
      for (let y = 32; y < 304; y += 6) {
        clock += 1000;
        screen.pointer?.({ kind: 'down', x, y });
        screen.draw(canvas(), clock);
      }
    }
    expect(state.cookies).toBe(5000);
    clock += 1000;
    screen.pointer?.({ kind: 'down', x: 540, y: 282 });
    clock += 100;
    screen.pointer?.({ kind: 'down', x: 540, y: 282 });
    expect(state.cookies).toBeLessThan(5000);
    expect(Object.values(state.owned).reduce((sum, have) => sum + have.count, 0)).toBe(1);
  });

  it('sells one copy for a double press', () => {
    clock = 30_000;
    const state = newState(mulberry32(3));
    const card = state.shelf[0];
    if (!card) throw new Error('empty shelf');
    state.owned = { [card.id]: { count: 3, foil: false } };
    const screen = shopWith(state, 'cards');
    screen.draw(canvas(), 0);
    press(screen, 'Enter');
    clock += 150;
    press(screen, 'Enter');
    expect(state.owned[card.id]?.count).toBe(2);
  });
});
