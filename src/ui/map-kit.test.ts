import { describe, expect, it } from 'vitest';
import { drawGroundShadow, drawHereMarker, keyBounds, MARKER_TIP } from './map-kit';

interface Fill {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly alpha: number;
}

function recorder() {
  const fills: Fill[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    fillRect(x: number, y: number, w: number, h: number) {
      fills.push({ x, y, w, h, alpha: ctx.globalAlpha });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills };
}

describe('map-kit', () => {
  it('gives a key its outline on each side and its lip below', () => {
    expect(keyBounds({ x: 10, y: 20, w: 13, h: 12 })).toEqual({ x: 9, y: 19, w: 15, h: 16 });
  });

  it('throws a shadow that starts under the key, ends below it and is partly transparent', () => {
    const { ctx, fills } = recorder();
    const bounds = { x: 9, y: 19, w: 15, h: 16 };
    ctx.globalAlpha = 0.5;
    drawGroundShadow(ctx, bounds);
    expect(Math.min(...fills.map((fill) => fill.y))).toBeGreaterThan(bounds.y);
    expect(Math.max(...fills.map((fill) => fill.y + fill.h))).toBeGreaterThan(bounds.y + bounds.h);
    expect(fills.every((fill) => fill.alpha > 0 && fill.alpha < 0.5)).toBe(true);
    expect(ctx.globalAlpha).toBe(0.5);
  });

  it('draws the marker of the player with its tip on the point', () => {
    const { ctx, fills } = recorder();
    drawHereMarker(ctx, 100, 50);
    const lowest = Math.max(...fills.map((fill) => fill.y));
    expect(lowest).toBe(50);
    expect(fills.filter((fill) => fill.y === lowest).map((fill) => fill.x)).toEqual([100]);
    expect(Math.min(...fills.map((fill) => fill.y))).toBe(50 - MARKER_TIP.y);
  });
});
