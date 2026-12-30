import { afterEach, describe, expect, it } from 'vitest';
import { FINAL_BOSS_ID } from '../boss';
import cardsFile from '../cards/cards.json';
import { cardById, ENEMIES, PLAYER } from '../combat';
import { createBattleScreen } from './battle-screen';
import { checkFit, type FitReport } from './fit-check';
import { createHandStrip } from './hand-strip';
import { combatRegions, stageLanes } from './layout';
import { setReducedMotion } from './motion';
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
  if (shows(report, 'BREACHED') || shows(report, 'CAUGHT') || shows(report, 'OUT OF CARDS')) screen.key?.('Enter');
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

describe('a fight lost with no card left', () => {
  const [enemy] = ENEMIES;
  if (!enemy) throw new Error('combat.json needs an enemy');

  it('says what ran out, and a new try starts with every matchup hidden', () => {
    const said: string[] = [];
    const intel = new Set(['exploit']);
    const told: string[] = [];
    const screen = createBattleScreen({
      announcer: { say: (text: string) => said.push(text), remove: () => undefined },
      deck: [cardById('exploit-kit')],
      enemy: { ...enemy, hp: 999 },
      intel,
      onLost: () => told.push('lost'),
      onRetry: () => told.push('retry'),
    });
    expect(problems(playUntil(screen, 'OUT OF CARDS', true))).toEqual([]);
    expect(said.at(-1)).toContain('Out of cards');
    expect(intel.size).toBeGreaterThan(0);
    expect(told).toEqual(['lost']);
    screen.key?.('Enter');
    expect(intel.size).toBe(0);
    expect(told).toEqual(['lost', 'retry']);
  });
});

describe('a battle of waves', () => {
  const [first, second] = ENEMIES;
  if (!first || !second) throw new Error('combat.json needs two enemies');
  const said: string[] = [];
  const announcer = { say: (text: string) => said.push(text), remove: () => undefined };
  const make = (onWin: () => void) =>
    createBattleScreen({
      announcer,
      deck: ALL_CARDS,
      enemy: { ...first, hp: 1 },
      next: [{ ...second, hp: 1 }],
      onWin,
      onBack: () => undefined,
    });

  it('goes on to the second enemy when the first falls, with no panel between them, and ends on the win panel', () => {
    let won = 0;
    const screen = make(() => {
      won += 1;
    });
    const start = draw(screen);
    expect(problems(start)).toEqual([]);
    const report = playUntil(screen, 'BREACHED', true);
    expect(problems(report)).toEqual([]);
    expect(said.some((line) => line.includes(`Wave 2: ${second.name}`))).toBe(true);
    expect(said.filter((line) => line.startsWith('Won on turn'))).toHaveLength(1);
    expect(won).toBe(0);
  });
});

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

    // Losing to the final boss ends on the honey screen, not on the panel.
    it(`in the popup of a fight lost against ${enemy.name}`, () => {
      const lost = enemy.id === FINAL_BOSS_ID ? 'BACK TO THE MAP' : 'CAUGHT';
      expect(problems(playUntil(make(), lost, false))).toEqual([]);
    });

    // The keys below play cards with no plan, and that does not beat a mini boss. The panel of a win shows the name and the HP of the enemy, not its moves, so this enemy only waits.
    it(`in the popup of a fight won against ${enemy.name}`, () => {
      const tame = { ...enemy, moves: [{ kind: 'shield', amount: 0, name: 'Wait' }] };
      const screen = createBattleScreen({ announcer: silent, deck: ALL_CARDS, enemy: tame, onWin: () => undefined });
      expect(problems(playUntil(screen, 'BREACHED', true))).toEqual([]);
    });
  }
});

describe('the moves of an enemy on the screen', () => {
  const base = ENEMIES[0];
  if (!base) throw new Error('No enemy to fight');
  const foe = (kind: string, amount: number) => ({
    ...base,
    weak: [],
    resist: [],
    moves: [{ kind, amount, name: 'Move' }],
  });
  const cards = (...ids: string[]) => ids.map(cardById);
  const make = (enemy: typeof base, deck: ReturnType<typeof cards>) =>
    createBattleScreen({ announcer: silent, deck, enemy, onWin: () => undefined, onBack: () => undefined });

  for (const [kind, amount, chip] of [
    ['throttle', 1, '-1'],
    ['heal', 6, '+6'],
    ['trace', 3, '-3s'],
  ] as const) {
    it(`shows the chip of a ${kind} while the enemy makes it, inside its panel`, () => {
      const screen = make(foe(kind, amount), cards('booter-service', 'port-scanner'));
      expect(problems(draw(screen))).toEqual([]);
      endTurnNow(screen);
      const report = draw(screen);
      expect(shows(report, chip)).toBe(true);
      expect(problems(report)).toEqual([]);
    });
  }

  for (const kind of ['decoy', 'lock']) {
    it(`draws a turn after a ${kind} with no text out of place, and lists the move in intel`, () => {
      const screen = make(foe(kind, 0), cards('booter-service', 'mirai-botnet', 'exploit-kit'));
      endTurnNow(screen);
      for (let frame = 0; frame < 12; frame += 1) expect(problems(draw(screen))).toEqual([]);
      screen.key?.('i');
      const report = draw(screen);
      expect(shows(report, kind === 'decoy' ? 'takes a card' : 'locks a type')).toBe(true);
      expect(problems(report)).toEqual([]);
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
    const screen = make(['booter-service', 'booter-service']);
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

  it('shows the move of the enemy beside it only while the enemy makes it', () => {
    const move = enemy.moves[0];
    if (!move) throw new Error('The enemy has no move');
    const chip = move.kind === 'detect' ? `-${move.amount}s` : `+${move.amount}`;
    // The toast of the move has the same words, and it stays longer than the chip.
    const count = (report: FitReport) => report.texts.filter((drawn) => drawn.text === chip).length;
    const screen = make(['booter-service', 'port-scanner']);
    expect(count(draw(screen))).toBe(0);
    endTurnNow(screen);
    expect(count(draw(screen))).toBe(2);
    draw(screen);
    expect(count(draw(screen))).toBe(1);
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

describe('playing a card with the pointer', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  const make = () => createBattleScreen({ announcer: silent, deck: [cardById('booter-service')], enemy });
  const regions = combatRegions();
  const slot = createHandStrip(() => ({ count: 1, hand: regions.hand })).slots()[0];
  if (!slot) throw new Error('The hand has no slot');
  const card = { x: slot.x + 10, y: slot.y + 10 };
  const lane = stageLanes(regions.table).attacks;
  const stage = { x: lane.x + lane.w / 2, y: lane.y + lane.h / 2 };
  const click = (screen: Screen, at: { x: number; y: number }) => {
    screen.pointer?.({ kind: 'down', ...at });
    screen.pointer?.({ kind: 'up', ...at });
  };
  const endsWithHit = (screen: Screen) => {
    endTurnNow(screen);
    return !draw(screen).texts.some((drawn) => drawn.text === `${enemy.hp}`);
  };

  it('opens the details on a click and closes them on a second click, with no card played', () => {
    const screen = make();
    draw(screen);
    click(screen, card);
    expect(shows(draw(screen), 'RECYCLE')).toBe(true);
    click(screen, card);
    expect(shows(draw(screen), 'RECYCLE')).toBe(false);
    expect(endsWithHit(screen)).toBe(false);
  });

  it('plays a card that is dragged to the stage, and says so while it is over the stage', () => {
    const screen = make();
    draw(screen);
    screen.pointer?.({ kind: 'down', ...card });
    screen.pointer?.({ kind: 'move', x: card.x, y: card.y - 40 });
    screen.pointer?.({ kind: 'move', ...stage });
    const over = draw(screen);
    expect(shows(over, 'DROP TO PLAY')).toBe(true);
    expect(problems(over)).toEqual([]);
    screen.pointer?.({ kind: 'up', ...stage });
    expect(endsWithHit(screen)).toBe(true);
  });

  it('puts a card back that is dropped outside the stage', () => {
    const screen = make();
    draw(screen);
    screen.pointer?.({ kind: 'down', ...card });
    screen.pointer?.({ kind: 'move', x: card.x + 60, y: card.y });
    screen.pointer?.({ kind: 'up', x: card.x + 60, y: card.y });
    expect(endsWithHit(screen)).toBe(false);
  });
});

describe('the focus of the keyboard', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  const make = () => createBattleScreen({ announcer: silent, deck: [cardById('booter-service')], enemy });

  it('reaches the terminal key, the intel key and End turn with the arrow keys', () => {
    const screen = make();
    draw(screen);
    screen.key?.('ArrowRight');
    screen.key?.('Enter');
    expect(shows(draw(screen), 'TERMINAL')).toBe(true);
    screen.key?.('Enter');
    screen.key?.('ArrowUp');
    screen.key?.('Enter');
    expect(shows(draw(screen), 'MOVES SEEN')).toBe(true);
    screen.key?.('Enter');
    screen.key?.('ArrowRight');
    screen.key?.('Enter');
    screen.key?.('Enter');
    expect(shows(draw(screen), 'TURN 2')).toBe(true);
  });

  it('moves between Play and Recycle while the details popup is open', () => {
    const deck = Array.from({ length: PLAYER.openingHand + 1 }, () => cardById('booter-service'));
    const screen = createBattleScreen({ announcer: silent, deck, enemy });
    draw(screen);
    screen.key?.('Enter');
    screen.key?.('ArrowRight');
    screen.key?.('Enter');
    const report = draw(screen);
    expect(shows(report, 'RECYCLE')).toBe(false);
    expect(shows(report, 'TERMINAL')).toBe(false);
    screen.key?.('Enter');
    screen.key?.('ArrowLeft');
    screen.key?.('ArrowLeft');
    screen.key?.('Enter');
    endTurnNow(screen);
    expect(draw(screen).texts.some((drawn) => drawn.text === `${enemy.hp}`)).toBe(false);
  });
});

describe('the deck popout', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  const seven = Array.from({ length: PLAYER.openingHand + 2 }, () => cardById('booter-service'));
  const make = (deck = seven) => createBattleScreen({ announcer: silent, deck, enemy });
  const left = `2 / ${seven.length}`;

  it('opens and closes with D, and counts the cards that are still to draw', () => {
    const screen = make();
    draw(screen);
    screen.key?.('d');
    const report = draw(screen);
    expect(shows(report, left)).toBe(true);
    expect(problems(report)).toEqual([]);
    screen.key?.('d');
    expect(shows(draw(screen), left)).toBe(false);
  });

  it('opens with a click on the deck of the rail, and closes with a click outside it', () => {
    const screen = make();
    const pile = draw(screen).texts.find((drawn) => drawn.text === '2' && drawn.x < combatRegions().rail.w);
    if (!pile) throw new Error('The rail shows no deck');
    const at = { x: pile.x + 1, y: pile.y + 1 };
    screen.pointer?.({ kind: 'down', ...at });
    screen.pointer?.({ kind: 'up', ...at });
    expect(shows(draw(screen), left)).toBe(true);
    screen.pointer?.({ kind: 'down', ...at });
    screen.pointer?.({ kind: 'up', ...at });
    expect(shows(draw(screen), left)).toBe(false);
  });

  it('is reached from the hand with the left arrow key', () => {
    const screen = make();
    draw(screen);
    screen.key?.('ArrowLeft');
    screen.key?.('Enter');
    expect(shows(draw(screen), left)).toBe(true);
    screen.key?.('Enter');
    screen.key?.('ArrowLeft');
    screen.key?.('Enter');
    screen.key?.('Enter');
    expect(shows(draw(screen), 'TURN 2')).toBe(true);
  });

  it('fits a deck of every card, and tells of each card as the focus moves down the list', () => {
    const said: string[] = [];
    const announcer = { say: (text: string) => said.push(text), remove: () => undefined };
    const screen = createBattleScreen({ announcer, deck: ALL_CARDS, enemy });
    draw(screen);
    screen.key?.('d');
    expect(said.at(-1)).toContain(`${ALL_CARDS.length - PLAYER.openingHand} of ${ALL_CARDS.length}`);
    for (let row = 0; row < ALL_CARDS.length; row += 1) {
      screen.key?.('ArrowDown');
      screen.key?.('ArrowRight');
      expect(problems(draw(screen))).toEqual([]);
    }
    const last = [...ALL_CARDS].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name)).at(-1);
    expect(said.at(-1)).toContain(last?.name);
    expect(shows(draw(screen), 'TURN 1')).toBe(true);
  });

  it('scrolls with a drag on the list, as a finger does, and not with a press that stays', () => {
    const said: string[] = [];
    const announcer = { say: (text: string) => said.push(text), remove: () => undefined };
    const screen = createBattleScreen({ announcer, deck: ALL_CARDS, enemy });
    draw(screen);
    screen.key?.('d');
    const at = { x: 420, y: 200 };
    const drag = (dy: number) => {
      screen.pointer?.({ kind: 'down', ...at });
      screen.pointer?.({ kind: 'move', x: at.x, y: at.y + dy });
      screen.pointer?.({ kind: 'up', x: at.x, y: at.y + dy });
      screen.pointer?.({ kind: 'move', ...at });
      return said.at(-1);
    };
    const first = drag(0);
    expect(drag(-2)).toBe(first);
    const lower = drag(-60);
    expect(lower).not.toBe(first);
    expect(drag(60)).toBe(first);
    expect(said.at(-2)).toBe(lower);
    expect(shows(draw(screen), 'TURN 1')).toBe(true);
  });
});

describe('a paused fight', () => {
  const fightWith = (paused: () => boolean): Screen =>
    createBattleScreen({ announcer: silent, deck: ALL_CARDS, enemy: ENEMIES[0] ?? never(), paused });
  const never = (): never => {
    throw new Error('combat.json has no enemies');
  };

  it('stops the clock of the turn, and the clock runs on after the pause', () => {
    let paused = true;
    const screen = fightWith(() => paused);
    for (let frame = 0; frame < 6 * PLAYER.cover; frame += 1) draw(screen);
    paused = false;
    expect(shows(draw(screen), 'TURN 1')).toBe(true);
    for (let frame = 0; frame < 5 * PLAYER.cover; frame += 1) draw(screen);
    expect(shows(draw(screen), 'TURN 1')).toBe(false);
  });

  it('asks for no frame while it is paused, and loses no time when the shell skips the frames of the pause', () => {
    let paused = false;
    const screen = fightWith(() => paused);
    expect(screen.needsFrame?.(0)).toBe(true);
    draw(screen);
    paused = true;
    expect(screen.needsFrame?.(0)).toBe(false);
    draw(screen);
    // A long pause with no frame drawn, then the first frame after it.
    clock += 60 * FRAME_MS * PLAYER.cover;
    paused = false;
    expect(screen.needsFrame?.(0)).toBe(true);
    expect(shows(draw(screen), 'TURN 1')).toBe(true);
  });

  it('opens the menu with Escape, with P and with the menu key, and Escape leaves the fight when there is no menu', () => {
    let menus = 0;
    let backs = 0;
    const base = { announcer: silent, deck: ALL_CARDS, enemy: ENEMIES[0] ?? never() };
    const withMenu = createBattleScreen({ ...base, onMenu: () => menus++, onBack: () => backs++ });
    draw(withMenu);
    withMenu.key?.('Escape');
    withMenu.key?.('p');
    withMenu.pointer?.({ kind: 'down', x: 590, y: 14 });
    withMenu.pointer?.({ kind: 'up', x: 590, y: 14 });
    expect([menus, backs]).toEqual([3, 0]);
    const plain = createBattleScreen({ ...base, onBack: () => backs++ });
    draw(plain);
    plain.key?.('Escape');
    plain.pointer?.({ kind: 'down', x: 590, y: 14 });
    plain.pointer?.({ kind: 'up', x: 590, y: 14 });
    expect([menus, backs]).toEqual([3, 1]);
  });

  it('keeps the rail, with no text out of place', () => {
    const screen = fightWith(() => true);
    const report = draw(screen);
    expect(shows(report, 'END TURN')).toBe(true);
    expect(problems(report)).toEqual([]);
  });
});

describe('a fight with reduced motion', () => {
  const enemy = ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemy');
  afterEach(() => setReducedMotion(null));

  const at = (screen: Screen, ms: number): FitReport => {
    clock += ms;
    const time = clock;
    return checkFit((ctx) => screen.draw(ctx, time));
  };
  const damage = (report: FitReport) =>
    report.texts.filter((drawn) => /^-\d+( WEAK)?$/.test(drawn.text)).map((drawn) => `${drawn.x},${drawn.y}`);
  // The number of the damage is drawn 100 ms and 500 ms after the hit.
  const hitTwice = (): [string[], string[]] => {
    const screen = createBattleScreen({ announcer: silent, deck: [cardById('booter-service')], enemy });
    draw(screen);
    screen.key?.('Enter');
    screen.key?.('Enter');
    endTurnNow(screen);
    return [damage(at(screen, 100)), damage(at(screen, 400))];
  };

  it('lifts the number of the damage as it goes, and keeps it in place with reduced motion', () => {
    setReducedMotion(false);
    const [early, late] = hitTwice();
    expect(early.length).toBeGreaterThan(0);
    expect(late).not.toEqual(early);
    setReducedMotion(true);
    const [calmEarly, calmLate] = hitTwice();
    expect(calmEarly.length).toBeGreaterThan(0);
    expect(calmLate).toEqual(calmEarly);
  });

  it('holds the backdrop still, and follows the setting when it changes in the fight', () => {
    const times: number[] = [];
    const screen = createBattleScreen({
      announcer: silent,
      deck: [cardById('booter-service')],
      enemy,
      backdrop: (_ctx, _area, timeMs) => times.push(timeMs),
    });
    setReducedMotion(false);
    draw(screen);
    draw(screen);
    expect(times.at(-1)).toBeGreaterThan(0);
    setReducedMotion(true);
    draw(screen);
    expect(times.at(-1)).toBe(0);
    setReducedMotion(false);
    draw(screen);
    expect(times.at(-1)).toBeGreaterThan(0);
  });
});
