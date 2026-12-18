import { describe, expect, it } from 'vitest';
import { createCreditsScreen, TEAM } from './credits-screen';
import { checkFit } from './fit-check';

const silent = { say: () => undefined, remove: () => undefined };

describe('the credits', () => {
  it('names the whole team, and every line stays inside its panel', () => {
    const report = checkFit((ctx) => createCreditsScreen({ announcer: silent, onClose: () => undefined }).draw(ctx, 0));
    expect(report.overflows).toEqual([]);
    const texts = report.texts.map((drawn) => drawn.text);
    for (const [name] of TEAM) expect(texts).toContain(name);
    expect(TEAM.map(([name]) => name)).toEqual([
      'Cameron Wichman',
      'Tony Veliz',
      'Cameron Acquaviva',
      'Emma Franco',
      'Jacqueline Ponce',
      'Jake Mancilla',
    ]);
  });

  it('closes with Back, Enter or Escape', () => {
    let closed = 0;
    const credits = createCreditsScreen({ announcer: silent, onClose: () => (closed += 1) });
    credits.key?.('Enter');
    credits.key?.('Escape');
    expect(closed).toBe(2);
  });
});
