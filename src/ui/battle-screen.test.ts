import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import { cardById, ENEMIES } from '../combat';
import { createBattleScreen } from './battle-screen';
import { checkFit, type FitReport } from './fit-check';
import type { Screen } from './shell';

const silent = { say: () => undefined, remove: () => undefined };
const ALL_CARDS = cardsFile.cards.map((card) => cardById(card.id));
const MAX_TURNS = 400;
const HAND_LIMIT = 8;

function draw(screen: Screen): FitReport {
  return checkFit((ctx) => screen.draw(ctx, 0));
}

function shows(report: FitReport, text: string): boolean {
  return report.texts.some((drawn) => drawn.text.includes(text));
}

function problems(report: FitReport): string[] {
  return report.overflows.map((overflow) => `"${overflow.text}" is ${overflow.box.w} wide at x ${overflow.box.x}`);
}

function ended(screen: Screen, title: string): FitReport | null {
  const report = draw(screen);
  if (shows(report, title)) return report;
  if (shows(report, 'BREACHED') || shows(report, 'CAUGHT')) screen.key?.('Enter');
  return null;
}

function playUntil(screen: Screen, title: string, playCards: boolean): FitReport {
  for (let turn = 0; turn < MAX_TURNS; turn += 1) {
    for (let card = 0; playCards && card < HAND_LIMIT; card += 1) {
      screen.key?.('Enter');
      screen.key?.('Enter');
      const report = ended(screen, title);
      if (report) return report;
      screen.key?.('Escape');
      screen.key?.('ArrowRight');
    }
    const report = ended(screen, title);
    if (report) return report;
    screen.key?.('e');
  }
  throw new Error(`The fight did not reach ${title} in ${MAX_TURNS} turns`);
}

describe('text in the battle screen stays inside its panel, button and well', () => {
  for (const enemy of ENEMIES) {
    const make = (deck = ALL_CARDS) =>
      createBattleScreen({ announcer: silent, deck, enemy, onWin: () => undefined, onBack: () => undefined });

    it(`at the start of a fight against ${enemy.name}`, () => {
      expect(problems(draw(make()))).toEqual([]);
    });

    it(`in the details panel, with its Recycle and Play buttons, for each card against ${enemy.name}`, () => {
      for (const card of ALL_CARDS) {
        const screen = make([card]);
        screen.key?.('Enter');
        const report = draw(screen);
        expect(shows(report, 'RECYCLE')).toBe(true);
        expect(problems(report), card.name).toEqual([]);
      }
    });

    it(`in the popup of a fight lost against ${enemy.name}`, () => {
      expect(problems(playUntil(make(), 'CAUGHT', false))).toEqual([]);
    });

    it(`in the popup of a fight won against ${enemy.name}`, () => {
      expect(problems(playUntil(make(), 'BREACHED', true))).toEqual([]);
    });
  }
});
