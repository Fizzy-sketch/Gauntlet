import { describe, expect, it } from 'vitest';
import { ENEMY_ART } from './enemy-art';
import extras from './enemy-art/extras.json';
import {
  biteOf,
  blinking,
  faceOf,
  rattling,
  STOOP_STRIKE_MS,
  scanOf,
  stooping,
  stoopPose,
  stoops,
} from './enemy-extras';

const SECONDS = Array.from({ length: 600 }, (_, i) => i / 60);

describe('the faces of the mini bosses', () => {
  it('belong to an enemy picture, and each box is inside that picture', () => {
    for (const id of Object.keys(extras.faces)) {
      const art = ENEMY_ART.find((entry) => entry.id === id);
      const face = faceOf(id);
      if (!art || !face) throw new Error(`${id} has a face and no picture`);
      const jaw = face.jaw ? [face.jaw.upper, face.jaw.lower, face.jaw.throat] : [];
      for (const box of [...face.eyes, ...jaw, ...(face.loose ?? [])]) {
        expect(box.x, id).toBeGreaterThanOrEqual(0);
        expect(box.y, id).toBeGreaterThanOrEqual(0);
        expect(box.x + box.w, id).toBeLessThanOrEqual(art.size);
        expect(box.y + box.h, id).toBeLessThanOrEqual(art.size);
      }
      if (face.scan) expect(face.scan.foot, id).toBeLessThanOrEqual(art.size);
    }
    expect(faceOf('mx-router')).toBeUndefined();
  });

  it('blink for a moment, and are open most of the time', () => {
    const shut = SECONDS.filter(blinking).length;
    expect(shut).toBeGreaterThan(0);
    expect(shut).toBeLessThan(SECONDS.length / 10);
  });

  it('bite, shake and scan in bursts, with a rest between', () => {
    const threat = faceOf('threat-labs');
    const gate = faceOf('fortiguard-labs');
    if (!threat || !gate) throw new Error('a face is missing');
    expect(SECONDS.some((t) => biteOf(t) > 0.9)).toBe(true);
    expect(SECONDS.some((t) => biteOf(t) === 0)).toBe(true);
    expect(SECONDS.every((t) => biteOf(t) >= 0 && biteOf(t) <= 1)).toBe(true);
    expect(SECONDS.some((t) => rattling(threat, t))).toBe(true);
    expect(SECONDS.some((t) => !rattling(threat, t))).toBe(true);
    expect(SECONDS.some((t) => rattling(gate, t))).toBe(false);
    expect(SECONDS.every((t) => scanOf(t) === -1 || (scanOf(t) >= 0 && scanOf(t) < 1))).toBe(true);
  });
});

describe('the stoop of OverWatch', () => {
  it('belongs to OverWatch only', () => {
    expect(stoops('overwatch')).toBe(true);
    expect(stoops('threat-labs')).toBe(false);
  });

  it('rises, dives to full size at the strike, and ends where it began', () => {
    const strike = STOOP_STRIKE_MS / 1000;
    expect(stoopPose(0)).toEqual({ grow: 1, drop: -0 });
    expect(stoopPose(0.89).drop).toBeLessThan(-9);
    expect(stoopPose(strike).grow).toBeCloseTo(1.42);
    expect(stoopPose(strike).drop).toBe(16);
    expect(stoopPose(2.1).grow).toBeCloseTo(1);
    expect(stoopPose(2.1).drop).toBeCloseTo(0);
    expect(stooping(-0.1)).toBe(false);
    expect(stooping(1)).toBe(true);
    expect(stooping(2.2)).toBe(false);
  });
});
