// What a run reports to the telemetry collector. Owner: Tony.
import { beforeEach, expect, it, vi } from 'vitest';

type Call = (...args: never[]) => unknown;
type Options = Record<string, Call>;

const { screens, sent, kept, saves } = vi.hoisted(() => ({
  screens: {} as Record<string, Record<string, (...args: unknown[]) => unknown>>,
  sent: [] as Record<string, unknown>[],
  kept: { id: null as string | null },
  saves: { load: { state: 'empty' } as Record<string, unknown> },
}));

vi.mock('../telemetry', () => {
  let made = 0;
  return {
    device: () => ({ touch: false, w: 1280, h: 720 }),
    keepRunId: (id: string) => {
      kept.id = id;
    },
    keptRunId: () => kept.id,
    firstTelling: () => false,
    setTelemetryOff() {},
    submitPicture: async () => undefined,
    telemetryOff: () => false,
    pageState: () => ({ build: 'abc', errors: [] }),
    submit: async (event: Record<string, unknown>) => {
      sent.push(event);
      return true;
    },
    newRunId: () => `run-${++made}`,
    track: (event: Record<string, unknown>) => sent.push(event),
  };
});

vi.mock('../ui', async (original) => {
  const catchOptions = (name: string) => (options: Options) => {
    screens[name] = options as never;
    return { draw() {}, open() {}, report: () => ({ enemy: 'rat', turn: 3 }) };
  };
  return {
    ...(await original<typeof import('../ui')>()),
    createBattleScreen: catchOptions('battle'),
    createDifficultyScreen: catchOptions('difficulty'),
    createTutorialScreen: catchOptions('tutorial'),
    createPauseMenu: catchOptions('menu'),
    createScreenWipe: () => ({ start: ({ change }: { change: () => void }) => change(), active: () => false }),
    createSaveStore: () => ({ load: async () => saves.load, save: async () => true }),
  };
});

vi.mock('../shop', async (original) => ({
  ...(await original<typeof import('../shop')>()),
  createShopScreen: (options: Options) => {
    screens.shop = options as never;
    return { draw() {} };
  },
}));

vi.mock('./report-popup', () => ({
  createReportPopup: (options: Options) => {
    screens.report = options as never;
    return { draw() {} };
  },
}));

vi.mock('./world-map', () => ({
  createWorldMap: (options: Options) => {
    screens.map = options as never;
    return { draw() {}, arrive() {}, spot: () => ({ x: 0, y: 0 }), shopFocused: () => false };
  },
}));

vi.mock('../audio', async (original) => ({
  ...(await original<typeof import('../audio')>()),
  playFightMusic() {},
  playMapMusic() {},
}));

import { runPath } from './run';
import { createRunScreens } from './run-screens';

const names = () => sent.map((event) => event.ev);
const last = () => sent[sent.length - 1];
const first = runPath()[0];

async function open(): Promise<void> {
  createRunScreens({ announcer: { say() {} } as never });
  await new Promise((done) => setTimeout(done, 0));
}

async function startRun(): Promise<void> {
  await open();
  screens.tutorial?.onDone?.();
  screens.difficulty?.onPick?.('easy');
}

beforeEach(() => {
  sent.length = 0;
  kept.id = null;
  saves.load = { state: 'empty' };
});

it('reports a fight that starts and one that is won', async () => {
  await startRun();
  screens.map?.onEnter?.(first, 0);
  expect(last()).toMatchObject({ ev: 'battle_start', battle: first?.id, difficulty: 'easy' });
  screens.battle?.pay?.({ won: true, turns: 6, waves: 1, coverLeft: 12, cookiesFromCards: 0 });
  expect(last()).toMatchObject({ ev: 'battle_end', result: 'win', turns: 6, cover: 12, position: 0 });
  screens.battle?.onWin?.();
  expect(names()).toEqual(['game_open', 'run_start', 'battle_start', 'battle_end']);
});

it('reports a lost fight and a fight left by the menu', async () => {
  await startRun();
  screens.map?.onEnter?.(first, 0);
  screens.battle?.onLost?.();
  expect(last()).toMatchObject({ ev: 'battle_end', result: 'loss' });
  screens.battle?.onRetry?.();
  expect(last()).toMatchObject({ ev: 'battle_start', battle: first?.id });
  screens.battle?.onLost?.();
  screens.battle?.onBack?.();
  expect(names().slice(-3)).toEqual(['battle_end', 'battle_start', 'battle_end']);
  screens.map?.onEnter?.(first, 0);
  screens.menu?.onMap?.();
  expect(last()).toMatchObject({ ev: 'battle_leave', battle: first?.id });
});

it('reports the fight that a new run cuts off', async () => {
  await startRun();
  screens.map?.onEnter?.(first, 0);
  screens.menu?.onStartOver?.();
  expect(names().slice(-2)).toEqual(['battle_leave', 'run_end']);
});

it('reports what a shop visit cost', async () => {
  await startRun();
  screens.map?.onShop?.();
  const state = screens.shop?.state as unknown as { cookies: number; owned: Record<string, unknown> };
  state.cookies -= 5;
  state.owned.test = { count: 2, foil: false };
  screens.shop?.onLeave?.();
  expect(last()).toMatchObject({ ev: 'shop_leave', spent: 5, bought: 2 });
});

it('sends feedback from the map and a bug report with the fight', async () => {
  await startRun();
  screens.map?.onFeedback?.();
  screens.report?.send?.('feedback', { answer: 'yes' });
  const id = last()?.report_id;
  expect(last()).toMatchObject({ ev: 'feedback', answer: 'yes', difficulty: 'easy' });
  expect(last()).not.toHaveProperty('fight');
  screens.report?.send?.('feedback', { answer: 'yes', note: 'fun' });
  expect(last()?.report_id).toBe(id);
  screens.report?.send?.('bug', { note: 'the map is broken' });
  expect(last()).toMatchObject({ ev: 'bug_report', screen: 'map', deck: expect.any(Array) });
  expect(last()).not.toHaveProperty('fight');
  screens.map?.onEnter?.(first, 0);
  screens.menu?.onReport?.();
  screens.report?.send?.('bug', { note: 'stuck' });
  expect(last()).toMatchObject({
    ev: 'bug_report',
    note: 'stuck',
    battle: first?.id,
    build: 'abc',
    deck: expect.any(Array),
    seconds: expect.any(Number),
    settings: { glow: 1 },
    screen: 'fight',
    fight: { enemy: 'rat', turn: 3 },
  });
});

it('keeps the run id when a saved run goes on after a reload', async () => {
  await startRun();
  const id = last()?.run_id;
  saves.load = {
    state: 'saved',
    progress: { position: 2, cookies: 10, pity: 0, owned: {}, shelf: [], paid: [], difficulty: 'easy' },
  };
  await open();
  expect(last()).toMatchObject({ ev: 'game_open', saved: true, run_id: id });
});
