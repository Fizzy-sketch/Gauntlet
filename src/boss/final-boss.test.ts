import { describe, expect, it } from 'vitest';
import { laserAt, machineFrame } from './final-boss';

describe('machineFrame', () => {
  it('loops the idle sheet while nothing happens', () => {
    expect(machineFrame(0, 0, -1)).toEqual({ move: 'idle', frame: 0 });
    expect(machineFrame(0.5, 0.5, -1)).toEqual({ move: 'idle', frame: 3 });
    expect(machineFrame(2.56, 1, -1).frame).toBe(0);
  });

  it('plays the hit right after a blow, before anything else', () => {
    expect(machineFrame(5, 2.1, 0.13)).toEqual({ move: 'hit', frame: 2 });
    expect(machineFrame(5, 0.5, 0.5).move).toBe('idle');
  });

  it('charges the eyes before each laser and holds them open while it fires', () => {
    expect(machineFrame(0, 1.7, -1)).toEqual({ move: 'attack', frame: 1 });
    for (const since of [2.1, 2.6, 3.2, 5.5]) {
      expect(laserAt(2, since)).not.toBeNull();
      expect(machineFrame(0, since, -1)).toEqual({ move: 'attack', frame: 4 });
    }
    expect(machineFrame(0, 3.35, -1)).toEqual({ move: 'attack', frame: 8 });
    expect(machineFrame(0, 4, -1).move).toBe('idle');
  });
});
