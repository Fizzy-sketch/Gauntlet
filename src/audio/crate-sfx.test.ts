// Crate sound timing checks. Owner: unassigned (DESIGN.md O-8).
import { describe, expect, it } from 'vitest';
import { type CrateReelPlan, reelTickTimesMs } from './crate-sfx';

const REEL_MS = 4200;
const SKIP_MS = 420;
const eased = (ms: number) => 1 - (1 - Math.min(1, Math.max(0, ms / REEL_MS))) ** 3;
const PLAN: CrateReelPlan = {
  shakeMs: 400,
  landMs: 500,
  jackpotHoldMs: 700,
  cards: 34.2,
  travel: (ms, skippedAt) => {
    if (skippedAt === undefined || ms <= skippedAt) return eased(ms);
    const done = Math.min(1, (ms - skippedAt) / SKIP_MS);
    return eased(skippedAt) + (1 - eased(skippedAt)) * (1 - (1 - done) ** 2);
  },
  endsAt: (skippedAt) => (skippedAt === undefined ? REEL_MS : Math.min(REEL_MS, skippedAt + SKIP_MS)),
};

describe('crate reel ticks', () => {
  const ticks = reelTickTimesMs(PLAN);

  it('ticks once for every card edge that passes the pointer', () => {
    expect(ticks.length).toBe(Math.floor(PLAN.cards - 0.5) + 1);
  });

  it('ticks only while the reel runs', () => {
    expect(ticks[0]).toBeGreaterThan(0);
    expect(ticks.at(-1)).toBeLessThanOrEqual(REEL_MS);
  });

  it('slows down as the reel slows', () => {
    const gaps = ticks.slice(1).map((t, i) => t - (ticks[i] ?? 0));
    expect(gaps.at(-1)).toBeGreaterThan((gaps[0] ?? 0) * 5);
  });

  it('runs the rest of the ticks inside the skip after a skip', () => {
    const skippedAt = 1000;
    const after = reelTickTimesMs(PLAN, skippedAt, skippedAt);
    const before = ticks.filter((t) => t <= skippedAt).length;
    expect(before + after.length).toBe(ticks.length);
    for (const t of after) expect(t).toBeLessThanOrEqual(skippedAt + SKIP_MS);
  });
});
