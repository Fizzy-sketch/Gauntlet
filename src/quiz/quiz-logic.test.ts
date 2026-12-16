import { describe, expect, it } from 'vitest';
import { mulberry32, newState } from '../shop';
import { ORB, overOrb } from './orb';
import { canAsk, drawQuestion, pay, QUESTIONS, shuffled, TIERS } from './quiz-logic';

describe('quiz questions', () => {
  it('have unique ids, four answers and a valid right answer', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      expect(q.answers).toHaveLength(4);
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(q.correct).toBeLessThan(q.answers.length);
    }
  });

  it('cover every tier', () => {
    for (const tier of TIERS) expect(QUESTIONS.filter((q) => q.tier === tier).length).toBeGreaterThanOrEqual(5);
  });

  it('skip used questions and run out', () => {
    const rng = mulberry32(1);
    const used = new Set<string>();
    for (let i = 0; i < QUESTIONS.filter((q) => q.tier === 'easy').length; i += 1) {
      const q = drawQuestion('easy', used, rng);
      expect(q).not.toBeNull();
      expect(used.has(q?.id ?? '')).toBe(false);
      used.add(q?.id ?? '');
    }
    expect(drawQuestion('easy', used, rng)).toBeNull();
  });

  it('shuffle keeps exactly one right answer', () => {
    const q = QUESTIONS[0];
    if (!q) throw new Error('no questions');
    const choices = shuffled(q, mulberry32(7));
    expect(choices.filter((c) => c.right)).toHaveLength(1);
    expect(choices.find((c) => c.right)?.text).toBe(q.answers[q.correct]);
  });
});

describe('quiz tries', () => {
  it('a tier is closed once it was paid, or tried since the last battle', () => {
    expect(canAsk('hard', new Set(), new Set())).toBe(true);
    expect(canAsk('hard', new Set(), new Set(['hard']))).toBe(false);
    expect(canAsk('hard', new Set(['hard']), new Set())).toBe(false);
    expect(canAsk('easy', new Set(['medium']), new Set(['hard']))).toBe(true);
  });

  it('no question gives its answer away by being the longest in most of a tier', () => {
    for (const tier of TIERS) {
      const worded = QUESTIONS.filter((q) => q.tier === tier && new Set(q.answers.map((a) => a.length)).size > 1);
      const longest = worded.filter(
        (q) => (q.answers[q.correct]?.length ?? 0) >= Math.max(...q.answers.map((a) => a.length)),
      );
      expect(longest.length, tier).toBeLessThanOrEqual(worded.length / 2);
    }
  });
});

describe('quiz pay', () => {
  it('easy pays Cookies and no card', () => {
    const rng = mulberry32(3);
    const state = newState(rng);
    const before = state.cookies;
    const paid = pay(state, 'easy', rng);
    expect(state.cookies).toBe(before + paid.cookies);
    expect(paid.gain).toBeNull();
  });

  it('hard pays 500 Cookies and a Zero-Day card', () => {
    const rng = mulberry32(5);
    const state = newState(rng);
    const before = state.cookies;
    const paid = pay(state, 'hard', rng);
    expect(state.cookies).toBe(before + 500);
    expect(paid.gain?.card.rarity).toBe('zero-day');
    expect(state.owned[paid.gain?.card.id ?? '']?.count).toBeGreaterThan(0);
  });
});

describe('quiz pay, medium', () => {
  it('pays 250 Cookies and an Advanced card', () => {
    const rng = mulberry32(9);
    const state = newState(rng);
    const before = state.cookies;
    const paid = pay(state, 'medium', rng);
    expect(state.cookies).toBe(before + 250);
    expect(paid.gain?.card.rarity).toBe('advanced');
  });
});

describe('orb hotspot', () => {
  it('hits at its center and misses far away', () => {
    expect(overOrb(ORB.x, ORB.y)).toBe(true);
    expect(overOrb(ORB.x + ORB.r + 5, ORB.y)).toBe(false);
  });
});
