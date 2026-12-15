import { describe, expect, it } from 'vitest';
import { ENEMY_ART } from './enemy-art';
import {
  bandHeight,
  bandStep,
  CRUMBLE_MS,
  crumbFall,
  DEFEAT_MS,
  DEFEATS,
  fleeSide,
  fleeStep,
  isDefeat,
  powerOff,
  sheetOf,
} from './enemy-defeat';

const END = DEFEAT_MS / 1000;
const SECONDS = Array.from({ length: 109 }, (_, i) => (i * END) / 108);

describe('the defeat of an enemy', () => {
  it('has a defeat for every enemy picture, by its kind', () => {
    for (const art of ENEMY_ART) expect(DEFEATS, art.id).toContain(art.defeat);
    const defeatOf = (id: string) => ENEMY_ART.find((art) => art.id === id)?.defeat;
    expect(defeatOf('mx-router')).toBe('power-down');
    expect(defeatOf('junos-rat')).toBe('flee');
    expect(defeatOf('threat-labs')).toBe('break-apart');
    for (const art of ENEMY_ART) {
      if (art.stop.startsWith('level-4') || art.stop.endsWith('mini-boss'))
        expect(art.defeat, art.id).toBe('break-apart');
    }
    expect(isDefeat('melt')).toBe(false);
  });

  it('runs a creature off to one side, on whole dp, until it is past its place and gone', () => {
    for (const side of [1, -1] as const) {
      const steps = SECONDS.map((t) => fleeStep(t, 144, 2, side));
      for (const step of steps) {
        expect(Number.isInteger(step.x) && Number.isInteger(step.y)).toBe(true);
        expect(step.y).toBeLessThanOrEqual(0);
        expect(Math.sign(step.x) === side || step.x === 0).toBe(true);
      }
      expect(steps[0]).toEqual({ x: 0, y: 0, alpha: 1 });
      const last = steps[steps.length - 1];
      expect(Math.abs(last?.x ?? 0)).toBeGreaterThan(144);
      expect(last?.alpha).toBe(0);
    }
    expect(fleeSide('junos-rat')).toBe(fleeSide('junos-rat'));
    expect(new Set(ENEMY_ART.map((art) => fleeSide(art.id))).size).toBe(2);
  });

  it('keeps a machine lit while it flickers, then turns it dark', () => {
    expect(powerOff(0)).toBe(0);
    expect(powerOff(0.6)).toBe(0);
    expect(powerOff(1)).toBeGreaterThan(0);
    expect(powerOff(END)).toBe(1);
    const dark = SECONDS.map(powerOff);
    expect(dark.every((off, i) => off >= (dark[i - 1] ?? 0))).toBe(true);
  });

  it('breaks a big enemy into bands that fall and fade, each its own way', () => {
    for (const size of [144, 192]) {
      const band = bandHeight(size);
      const count = Math.ceil(size / band);
      expect(count).toBeGreaterThanOrEqual(12);
      for (let piece = 0; piece < count; piece += 1) {
        const start = bandStep(0.2, piece, size, size);
        expect([Math.abs(start.x), start.y, start.alpha]).toEqual([0, 0, 1]);
        const drops = SECONDS.map((t) => bandStep(t, piece, size, size).y);
        expect(drops.every((y, i) => y >= (drops[i - 1] ?? 0))).toBe(true);
        expect(bandStep(END, piece, size, size).alpha).toBe(0);
      }
      expect(
        new Set(Array.from({ length: count }, (_, piece) => bandStep(END, piece, size, size).y)).size,
      ).toBeGreaterThan(count / 2);
    }
  });

  it('crumbles the final boss from his foot up, and leaves nothing', () => {
    const size = 192;
    const fallen = (seconds: number, top: number) =>
      Array.from({ length: size / 12 }, (_, i) => crumbFall(seconds, i * 12, top, size)).reduce(
        (sum, go) => sum + go,
        0,
      );
    expect(fallen(0.4, 0) + fallen(0.4, size - 2)).toBe(0);
    expect(fallen(1.8, size - 2)).toBeGreaterThan(fallen(1.8, 0));
    for (let top = 0; top < size; top += 2) expect(fallen(CRUMBLE_MS / 1000, top), `row ${top}`).toBe(size / 12);
  });

  it('has no sheet where there is no browser', () => {
    expect(sheetOf(144, null, () => undefined)).toBeNull();
  });
});
