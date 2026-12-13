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

const FRAME_MS = 1000;
let clock = 0;

// Each drawn frame is one second after the last, so the End turn button is never still locked.
function draw(screen: Screen): FitReport {
  clock += FRAME_MS;
  const at = clock;
  return checkFit((ctx) => screen.draw(ctx, at));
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

    it(`in the details popup, with its Recycle and Play buttons, for each card against ${enemy.name}`, () => {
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

describe('the End turn button', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  const make = () => createBattleScreen({ announcer: silent, deck: ALL_CARDS, enemy });

  it('ends one turn when it is used twice in the same second', () => {
    const screen = make();
    draw(screen);
    screen.key?.('e');
    screen.key?.('e');
    const report = draw(screen);
    expect(shows(report, 'TURN 2')).toBe(true);
    expect(shows(report, 'TURN 3')).toBe(false);
  });

  it('ends the next turn after a second has passed', () => {
    const screen = make();
    draw(screen);
    screen.key?.('e');
    draw(screen);
    screen.key?.('e');
    expect(shows(draw(screen), 'TURN 3')).toBe(true);
  });
});
