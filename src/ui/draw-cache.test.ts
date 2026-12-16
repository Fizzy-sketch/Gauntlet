// Text, icons and sprites are painted once to a bitmap and copied after that. Owner: Cameron (lead).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawText as pixelText } from '../cards/pixel-font';
import { createShopScreen } from '../shop/shop-screen';
import { drawIcon } from './icons';
import { drawOutlinedText } from './text';

const noop = () => undefined;

function setup() {
  let made = 0;
  const calls: string[] = [];
  const context = () =>
    new Proxy(
      {},
      {
        get: (_target, name: string) => {
          if (name === 'getTransform') return () => ({ a: 2 });
          if (name === 'getImageData') return () => ({ data: [] });
          return (...args: unknown[]) => {
            calls.push(name);
            return noop(...(args as []));
          };
        },
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D;
  const inner = context();
  vi.stubGlobal('document', {
    createElement() {
      made += 1;
      return { width: 0, height: 0, getContext: () => inner };
    },
  });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  return { ctx: context(), calls, made: () => made };
}

afterEach(() => vi.unstubAllGlobals());

describe('drawing from bitmaps', () => {
  it('paints a pixel-font string once and copies it after that', () => {
    const { ctx, calls, made } = setup();
    pixelText(ctx, 'CACHE ME 1', 3, 4, '#fff', 2, '#000');
    expect(made()).toBe(1);
    calls.length = 0;
    pixelText(ctx, 'CACHE ME 1', 30, 40, '#fff', 2, '#000');
    expect(made()).toBe(1);
    expect(calls).toEqual(['drawImage']);
    pixelText(ctx, 'CACHE ME 1', 30, 40, '#f00', 2, '#000');
    expect(made()).toBe(2);
  });

  it('draws no bitmap for an empty string', () => {
    const { ctx, calls, made } = setup();
    pixelText(ctx, '', 0, 0, '#fff');
    expect(made()).toBe(0);
    expect(calls).toEqual([]);
  });

  it('paints an icon once for each color', () => {
    const { ctx, calls, made } = setup();
    drawIcon(ctx, 'cookie', 0, 0, '#abcdef');
    calls.length = 0;
    drawIcon(ctx, 'cookie', 9, 9, '#abcdef');
    expect(made()).toBe(1);
    expect(calls).toEqual(['drawImage']);
    drawIcon(ctx, 'cookie', 9, 9, '#fedcba');
    expect(made()).toBe(2);
  });

  it('bakes outlined text once: one copy a frame and not 13', () => {
    const { ctx, calls, made } = setup();
    drawOutlinedText(ctx, 'PROXY MARSH', 100, 50, 'body', '#fff', 'center');
    const first = made();
    calls.length = 0;
    drawOutlinedText(ctx, 'PROXY MARSH', 100, 50, 'body', '#fff', 'center');
    expect(made()).toBe(first);
    expect(calls).toEqual(['drawImage']);
  });
});

describe('the shop says when its picture is still', () => {
  it('skips most frames on the market, and draws again when a line of the merchant ends', () => {
    const { ctx } = setup();
    const shop = createShopScreen({ seed: 1, cookies: 0, tab: 'market', onLeave: noop });
    let drawn = 0;
    for (let frame = 0; frame < 90; frame += 1) {
      const timeMs = 1000 + frame * 33;
      if (frame > 0 && shop.needsFrame?.(timeMs) === false) continue;
      shop.draw(ctx, timeMs);
      drawn += 1;
    }
    expect(drawn).toBeLessThan(15);
    // A press on a price key without the Cookies makes the merchant say so for 6 seconds. The bubble is still.
    const said = 9425;
    shop.pointer?.({ kind: 'down', x: 80, y: 260 });
    shop.draw(ctx, said);
    expect(shop.needsFrame?.(said + 1)).toBe(false);
    expect(shop.needsFrame?.(said + 6001)).toBe(true);
  });

  it('draws one frame of a tab with a few hundred canvas calls at most', () => {
    for (const tab of ['market', 'crates', 'cards']) {
      const { ctx, calls } = setup();
      const shop = createShopScreen({ seed: 1, cookies: 500, tab, onLeave: noop });
      shop.draw(ctx, 1000);
      calls.length = 0;
      shop.draw(ctx, 1033);
      expect(calls.length, tab).toBeLessThan(400);
    }
  });

  it('draws again when the merchant bobs', () => {
    const { ctx } = setup();
    const shop = createShopScreen({ seed: 1, cookies: 0, tab: 'cards', onLeave: noop });
    shop.draw(ctx, 10000);
    expect(shop.needsFrame?.(10033)).toBe(false);
    expect(shop.needsFrame?.(11000)).toBe(true);
  });
});
