import { afterEach, describe, expect, it, vi } from 'vitest';
import { reducedMotion, setReducedMotion } from './motion';

afterEach(() => {
  setReducedMotion(null);
  vi.unstubAllGlobals();
});

describe('the reduced motion setting', () => {
  it('follows the browser until the player chooses', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(reducedMotion()).toBe(true);
    setReducedMotion(false);
    expect(reducedMotion()).toBe(false);
    setReducedMotion(null);
    expect(reducedMotion()).toBe(true);
  });

  it('is off with no browser to ask, and keeps a choice that cannot be saved', () => {
    expect(reducedMotion()).toBe(false);
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      removeItem: () => undefined,
      setItem() {
        throw new Error('full');
      },
    });
    setReducedMotion(true);
    expect(reducedMotion()).toBe(true);
  });

  it('saves the choice for the next visit', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    });
    setReducedMotion(true);
    expect([...kept.values()]).toEqual(['1']);
    setReducedMotion(null);
    expect(kept.size).toBe(0);
  });
});
