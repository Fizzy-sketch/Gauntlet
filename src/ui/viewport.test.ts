import { describe, expect, it } from 'vitest';
import { fitViewport, GRID_H, GRID_W, needsRotation, toGrid } from './viewport';

describe('fitViewport', () => {
  it('fills the height of a 1366x650 laptop window and draws the frame at the next whole scale up', () => {
    const v = fitViewport(1366, 650, 1);
    expect(v.cssHeight).toBe(650);
    expect(v.cssWidth).toBe(1155);
    expect(v.frameScale).toBe(2);
    expect(v.left).toBe(105);
    expect(v.top).toBe(0);
  });

  it('keeps an exact whole-number fit exact', () => {
    expect(fitViewport(1280, 720, 1)).toMatchObject({ frameScale: 2, cssWidth: 1280, cssHeight: 720, left: 0, top: 0 });
    expect(fitViewport(1920, 1080, 1).frameScale).toBe(2);
  });

  it('uses the device pixels of a phone held sideways', () => {
    const v = fitViewport(844, 390, 3);
    expect(v.cssHeight).toBe(390);
    expect(v.frameScale).toBe(2);
    expect(v.deviceHeight).toBe(1170);
  });

  it('still runs in a window smaller than the design grid', () => {
    const v = fitViewport(320, 200, 1);
    expect(v.frameScale).toBe(1);
    expect(v.cssWidth).toBe(320);
    expect(v.cssHeight).toBe(180);
  });

  it('never asks for a frame larger than scale 2', () => {
    expect(fitViewport(3840, 2160, 1).frameScale).toBe(2);
    expect(fitViewport(7680, 4320, 2).frameScale).toBe(2);
  });
});

describe('needsRotation', () => {
  it('is true only when the window is taller than it is wide', () => {
    expect(needsRotation(390, 844)).toBe(true);
    expect(needsRotation(844, 390)).toBe(false);
    expect(needsRotation(800, 800)).toBe(false);
  });
});

describe('toGrid', () => {
  const v = fitViewport(1366, 650, 1);

  it('maps the middle of the canvas to the middle of the grid', () => {
    const p = toGrid(v, v.cssWidth / 2, v.cssHeight / 2);
    expect(p?.x).toBeCloseTo(GRID_W / 2);
    expect(p?.y).toBeCloseTo(GRID_H / 2);
  });

  it('returns null outside the canvas', () => {
    expect(toGrid(v, -1, 10)).toBeNull();
    expect(toGrid(v, 10, v.cssHeight)).toBeNull();
  });
});
