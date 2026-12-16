// Checks the round that is planned for a roamer. Owner: Tony.
import { describe, expect, it } from 'vitest';
import type { RoamerFile } from './assets';
import { planRound, shownAt } from './roamer';

const CLIP_MS: Readonly<Record<string, number>> = { walk: 1000, idle: 4000, turn: 1200, bark: 2500, sit: 3000 };
const clipMs = (id: string): number => CLIP_MS[id] ?? 0;
const file: RoamerFile = {
  walk: 'walk',
  idle: 'idle',
  turn: 'turn',
  beats: 4,
  pace: 20,
  seed: 7,
  visits: 30,
  spots: [
    { at: [100, 100], acts: ['bark', 'sit'] },
    { at: [140, 100], acts: ['bark'] },
    { at: [100, 130], acts: ['sit'] },
    { at: [60, 110], acts: ['bark', 'sit'] },
  ],
};
const round = planRound(file, clipMs);
const walks = round.steps.filter((step) => step.clip === 'walk');

describe('the round of a roamer', () => {
  it('has no gap and no overlap between its steps', () => {
    let clock = 0;
    for (const step of round.steps) {
      expect(step.startMs).toBe(clock);
      expect(step.endMs).toBeGreaterThan(step.startMs);
      clock = step.endMs;
    }
    expect(round.totalMs).toBe(clock);
  });

  it('starts and ends at the first spot, facing east, so that it can loop', () => {
    expect(walks[0]?.from).toEqual([100, 100]);
    expect(walks.at(-1)?.to).toEqual([100, 100]);
    expect(round.steps[0]?.west).toBe(false);
    const last = round.steps.at(-1);
    expect(last?.clip === 'turn' ? last.west : last?.west === false).toBe(true);
  });

  it('walks only between two different spots, and never straight back', () => {
    for (const [index, walk] of walks.entries()) {
      expect(walk.to).not.toEqual(walk.from);
      const next = walks[index + 1];
      if (next && index + 2 < walks.length) expect(next.to).not.toEqual(walk.from);
    }
  });

  it('walks at its pace', () => {
    for (const walk of walks) {
      const length = Math.hypot(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
      expect(walk.endMs - walk.startMs).toBeCloseTo((length / file.pace) * 1000);
    }
  });

  it('ends every walk on a beat of the walk clip', () => {
    const beat = clipMs('walk') / file.beats;
    for (const walk of walks) {
      expect(walk.clipSpanMs / beat).toBeCloseTo(Math.max(1, Math.round((walk.endMs - walk.startMs) / beat)));
      expect(shownAt(round, walk.endMs - 0.001)?.clipMs).toBeCloseTo(walk.clipSpanMs, 0);
    }
  });

  it('faces the way it walks, and turns on the spot before it walks the other way', () => {
    for (const [index, step] of round.steps.entries()) {
      if (step.clip !== 'walk' || step.to[0] === step.from[0]) continue;
      expect(step.west).toBe(step.to[0] < step.from[0]);
      const before = round.steps[index - 1];
      if (before && before.west !== step.west) expect(before.clip).toBe('turn');
    }
  });

  it('does something at every spot it comes to, and only what that spot allows', () => {
    const allowed = new Map(file.spots.map((spot) => [spot.at.join(','), spot.acts] as const));
    for (const [index, step] of round.steps.entries()) {
      if (step.clip !== 'walk') continue;
      const stay = round.steps.slice(index + 1, index + 3).map((entry) => entry.clip);
      expect(stay.some((clip) => allowed.get(step.to.join(','))?.includes(clip))).toBe(true);
    }
  });

  it('stays for different lengths of time', () => {
    const stays = walks.slice(0, -1).map((walk, index) => (walks[index + 1]?.startMs ?? 0) - walk.endMs);
    expect(new Set(stays).size).toBeGreaterThan(2);
  });

  it('is the same for the same seed and different for a different seed', () => {
    expect(planRound(file, clipMs)).toEqual(round);
    expect(planRound({ ...file, seed: 8 }, clipMs).steps.map((step) => step.to)).not.toEqual(
      round.steps.map((step) => step.to),
    );
  });

  it('shows the figure on the way between two spots, and loops', () => {
    const walk = walks[0];
    if (!walk) throw new Error('The round has no walk');
    const middle = shownAt(round, (walk.startMs + walk.endMs) / 2);
    expect(middle?.clip).toBe('walk');
    expect(middle?.x).toBeCloseTo((walk.from[0] + walk.to[0]) / 2);
    expect(middle?.y).toBeCloseTo((walk.from[1] + walk.to[1]) / 2);
    expect(shownAt(round, round.totalMs + 10)).toEqual(shownAt(round, 10));
  });
});
