// Run path checks. Owner: Tony.
import { describe, expect, it } from 'vitest';
import { nextStop, runPath } from './index';

const path = runPath();
const count = (kind: string): number => path.filter((stop) => stop.kind === kind).length;

describe('runPath', () => {
  it('is 21 stops: 16 battles, 4 mini bosses and 1 boss', () => {
    expect(path.length).toBe(21);
    expect([count('battle'), count('mini-boss'), count('boss')]).toEqual([16, 4, 1]);
  });

  it('is one path with no stop on it twice', () => {
    expect(new Set(path.map((stop) => stop.id)).size).toBe(path.length);
  });

  it('goes through the levels in order, battle 1 to 5 in each', () => {
    const battles = path.slice(0, -1);
    expect(battles.map((stop) => [stop.level, stop.battle])).toEqual(
      [1, 2, 3, 4].flatMap((level) => [1, 2, 3, 4, 5].map((battle) => [level, battle])),
    );
  });

  it('ends every level on its mini boss', () => {
    for (const stop of path.filter((entry) => entry.battle === 5)) expect(stop.kind, stop.id).toBe('mini-boss');
  });

  it('ends at the world boss, on a field that no level uses', () => {
    const boss = path[path.length - 1];
    expect(boss?.kind).toBe('boss');
    expect(path.slice(0, -1).map((stop) => stop.field)).not.toContain(boss?.field);
  });

  it('keeps one field for all five battles of a level', () => {
    for (const level of [1, 2, 3, 4]) {
      const fields = path.filter((stop) => stop.level === level).map((stop) => stop.field);
      expect(new Set(fields).size, `level ${level}`).toBe(1);
    }
  });
});

describe('nextStop', () => {
  it('walks the whole path from the first battle to the boss, then stops', () => {
    const walked = [path[0]?.id];
    for (let stop = nextStop(path[0]?.id ?? ''); stop; stop = nextStop(stop.id)) walked.push(stop.id);
    expect(walked).toEqual(path.map((stop) => stop.id));
  });

  it('moves from the mini boss of level 4 to the boss', () => {
    expect(nextStop('level-4-mini-boss')?.kind).toBe('boss');
  });

  it('throws on a stop that is not on the path', () => {
    expect(() => nextStop('level-9-battle-1')).toThrow('Unknown stop');
  });
});
