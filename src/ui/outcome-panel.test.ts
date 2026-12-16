import { describe, expect, it } from 'vitest';
import { checkFit, type FitReport } from './fit-check';
import { drawOutcomePanel, type OutcomeView, outcomeButtonRects, outcomeRect } from './outcome-panel';

const RINGS = [
  { under: 4, amount: 70 },
  { under: 6, amount: 44 },
  { under: 8, amount: 18 },
];
const WON: OutcomeView = {
  won: true,
  turns: 5,
  coverLeft: 45,
  coverMost: 45,
  enemyName: 'Web App Firewall',
  hp: 0,
  hpMost: 60,
  rings: RINGS,
  tiles: [
    { icon: 'trophy', label: 'Win', amount: 195 },
    { icon: 'skull', label: 'Drop', amount: 16 },
    { icon: 'bolt', label: 'Speed', amount: 44 },
    { icon: 'card', label: 'Cards', amount: 125 },
  ],
  total: 380,
  share: 1,
  bank: 12345,
  sinceMs: 5000,
};

const draw = (view: OutcomeView): FitReport => checkFit((ctx) => drawOutcomePanel(ctx, view));
const shown = (report: FitReport): string[] => report.texts.map((text) => text.text);

describe('the panel at the end of a fight', () => {
  it('keeps its text inside the panel for a win, a repeated win and the two kinds of loss', () => {
    for (const view of [
      WON,
      { ...WON, share: 0.25, total: 95 },
      { ...WON, won: false, turns: 23, coverLeft: 0, hp: 60 },
      { ...WON, won: false, outOfCards: true, turns: 9, coverLeft: 21, hp: 12 },
    ]) {
      expect(draw(view).overflows).toEqual([]);
    }
  });

  it('names the loss by what ran out: the time of a turn, or the cards', () => {
    expect(shown(draw({ ...WON, won: false, coverLeft: 0 }))).toContain('CAUGHT');
    expect(shown(draw({ ...WON, won: false, outOfCards: true }))).toContain('OUT OF CARDS');
  });

  it('shows the deck at nothing beside the Cover when the cards ran out, clear of the title', () => {
    const lost = { ...WON, won: false, outOfCards: true, turns: 12, coverLeft: 45 };
    const texts = draw(lost).texts;
    const title = texts.find((text) => text.text === 'OUT OF CARDS');
    const none = texts.find((text) => text.text === '0');
    expect(none?.x ?? 0).toBeGreaterThan((title?.x ?? 0) + (title?.w ?? 0) + 12);
    expect(shown(draw({ ...lost, outOfCards: false }))).not.toContain('0');
  });

  it('shows every turn of the rings, each ring with its amount, and the turn of the win', () => {
    const texts = shown(draw(WON));
    for (const text of ['1', '2', '3', '4', '5', '6', '7', '8+', '+70', '+44', '+18', '+0', 'TURN 5']) {
      expect(texts, text).toContain(text);
    }
  });

  it('shows the real turn in the last cell for a win slower than every ring', () => {
    const texts = shown(draw({ ...WON, turns: 11 }));
    expect(texts).toContain('11');
    expect(texts).not.toContain('8+');
  });

  it('counts the total up and ends on the amount that was paid', () => {
    expect(shown(draw({ ...WON, sinceMs: 0 }))).toContain('+0');
    expect(shown(draw({ ...WON, sinceMs: 300 }))).toContain('+190');
    expect(shown(draw(WON))).toContain('+380');
  });

  it('shows the HP the enemy had left after a loss', () => {
    expect(shown(draw({ ...WON, won: false, hp: 12 }))).toContain('12/60');
  });

  it('puts its two buttons inside the panel, side by side', () => {
    for (const won of [true, false]) {
      const panel = outcomeRect(won);
      const [first, second] = outcomeButtonRects(won);
      expect(first.x).toBeGreaterThanOrEqual(panel.x);
      expect(first.x + first.w).toBeLessThanOrEqual(second.x);
      expect(second.x + second.w).toBeLessThanOrEqual(panel.x + panel.w);
      expect(second.y + second.h).toBeLessThanOrEqual(panel.y + panel.h);
    }
  });
});
