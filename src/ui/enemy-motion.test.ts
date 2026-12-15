import { describe, expect, it } from 'vitest';
import { ENEMY_ART } from './enemy-art';
import { idleShift, lungeDrop, MOTIONS, motionUnit, SHAKE_MS, shakeShift, swayShift } from './enemy-motion';

const SECONDS = Array.from({ length: 600 }, (_, i) => i / 60);

describe('the motion of an enemy', () => {
  it('has a motion for every enemy picture', () => {
    for (const art of ENEMY_ART) expect(MOTIONS, art.id).toContain(art.motion);
    expect(ENEMY_ART.find((art) => art.id === 'junos-rat')?.motion).toBe('hop');
    expect(ENEMY_ART.find((art) => art.id === 'overwatch')?.motion).toBe('hover');
  });

  it('moves a bigger picture by more dp for each step', () => {
    expect(motionUnit(48)).toBe(1);
    expect(motionUnit(64)).toBe(1);
    expect(motionUnit(96)).toBe(2);
    expect(motionUnit(128)).toBe(2);
    expect(motionUnit(192)).toBe(3);
  });

  it('stays on whole dp and within a few steps of its place', () => {
    for (const motion of MOTIONS) {
      for (const unit of [1, 2]) {
        const shifts = SECONDS.map((t) => idleShift(motion, t, unit));
        for (const shift of shifts) {
          expect(Number.isInteger(shift.x) && Number.isInteger(shift.y)).toBe(true);
          expect(Math.abs(shift.x) + Math.abs(shift.y)).toBeLessThanOrEqual(4 * unit);
        }
        if (motion !== 'sway') expect(shifts.some((shift) => shift.x !== 0 || shift.y !== 0)).toBe(true);
      }
    }
  });

  it('hops up and never below the ground, and hums sideways only', () => {
    expect(SECONDS.every((t) => idleShift('hop', t, 1).y <= 0)).toBe(true);
    expect(SECONDS.every((t) => idleShift('hum', t, 1).y === 0)).toBe(true);
  });

  it('sways at the top and keeps its foot in place', () => {
    expect(SECONDS.every((t) => swayShift(t, 48, 48, 1) === 0)).toBe(true);
    expect(SECONDS.some((t) => swayShift(t, 0, 48, 1) !== 0)).toBe(true);
    expect(swayShift(1, -5, 48, 1)).toBe(swayShift(1, 0, 48, 1));
  });

  it('lunges down and comes back', () => {
    expect(lungeDrop(0, 1)).toBe(0);
    expect(lungeDrop(0.5, 1)).toBe(4);
    expect(lungeDrop(0.5, 2)).toBe(8);
    expect(lungeDrop(1, 2)).toBe(0);
  });

  it('shakes from side to side for a short time after a hit', () => {
    expect(shakeShift(0, 2)).toBe(-2);
    expect(shakeShift(60, 2)).toBe(2);
    expect(shakeShift(SHAKE_MS, 2)).toBe(0);
    expect(shakeShift(-1, 2)).toBe(0);
  });
});
