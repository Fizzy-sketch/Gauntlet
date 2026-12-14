import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import { cardById, ENEMIES, PLAYER } from '../combat';
import { createBattleScreen } from './battle-screen';
import { checkFit, type FitReport } from './fit-check';
import type { Screen } from './shell';

const silent = { say: () => undefined, remove: () => undefined };
const ALL_CARDS = cardsFile.cards.map((card) => cardById(card.id));
const MAX_TURNS = 400;
const HAND_LIMIT = PLAYER.handLimit;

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

// A key pressed while the queued cards land and the enemy moves skips those animations. A fight can only end here.
function endTurnNow(screen: Screen): void {
  screen.key?.('e');
  screen.key?.('e');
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
    endTurnNow(screen);
    const report = ended(screen, title);
    if (report) return report;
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
    endTurnNow(screen);
    draw(screen);
    endTurnNow(screen);
    expect(shows(draw(screen), 'TURN 3')).toBe(true);
  });
});

describe('a turn on the stage', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  const make = (ids: string[]) => createBattleScreen({ announcer: silent, deck: ids.map(cardById), enemy });
  const hp = (report: FitReport) => report.texts.some((drawn) => drawn.text === `${enemy.hp}`);

  it('keeps an attack card on the stage until the turn ends, and then it hits', () => {
    const screen = make(['booter-service']);
    draw(screen);
    screen.key?.('Enter');
    screen.key?.('Enter');
    expect(hp(draw(screen))).toBe(true);
    endTurnNow(screen);
    const after = draw(screen);
    expect(hp(after)).toBe(false);
    expect(shows(after, 'TURN 2')).toBe(true);
  });

  it('takes the last queued card back with Backspace, so the turn ends with no hit', () => {
    const screen = make(['booter-service']);
    draw(screen);
    screen.key?.('Enter');
    screen.key?.('Enter');
    screen.key?.('Backspace');
    endTurnNow(screen);
    expect(hp(draw(screen))).toBe(true);
  });

  it('ends the turn by itself when the time of the turn runs out', () => {
    const screen = make(['booter-service']);
    let report = draw(screen);
    for (let frame = 0; frame < 4 * (PLAYER.cover + 5) && !shows(report, 'TURN 2'); frame += 1) report = draw(screen);
    expect(shows(report, 'TURN 2')).toBe(true);
  });

  it('opens the terminal and the intel popouts and fits their text', () => {
    const screen = make(['booter-service', 'port-scanner']);
    draw(screen);
    screen.key?.('t');
    const terminal = draw(screen);
    expect(shows(terminal, 'TERMINAL')).toBe(true);
    expect(problems(terminal)).toEqual([]);
    screen.key?.('Escape');
    screen.key?.('i');
    const intel = draw(screen);
    expect(shows(intel, 'INTEL')).toBe(true);
    expect(shows(intel, 'MOVES SEEN')).toBe(true);
    expect(problems(intel)).toEqual([]);
  });
});
