// Entry point: starts the UI shell and shows one screen. Shared file. The built game shows the run and nothing else.
// On the dev server only: the stand-in menu, F2 for the next screen, and ?screen=<id> ?at=<stop number> ?biome=<folder>.
// ?crt=<0 to 1> works in the built game too. To add a screen, read docs/RUNNING.md.

import { stopMusic } from './audio';
import { bareMap, createArtStage, createRunScreens } from './levels';
import { createShopScreen } from './shop';
import { type Announcer, clearProgress, type Screen, startShell } from './ui';

interface ScreenEntry {
  readonly label: string;
  make(announcer: Announcer): Screen;
}

const DEV = import.meta.env.DEV;
const query = new URLSearchParams(location.search);

const RUN: ScreenEntry = {
  label: 'Run',
  make: (announcer) =>
    createRunScreens({
      announcer,
      startAt: DEV ? Number(query.get('at') ?? '0') || 0 : 0,
      glow: glowNow,
      setGlow(strength) {
        glowNow = strength;
        shell.setCrt(strength);
      },
    }),
};

const DEV_SCREENS: Readonly<Record<string, ScreenEntry>> = DEV
  ? {
      'levels-art': { label: 'Level art', make: () => createArtStage(query.get('biome') ?? 'marsh') },
      shop: { label: 'Shop', make: () => createShopScreen() },
    }
  : {};

const SCREENS: Readonly<Record<string, ScreenEntry>> = { run: RUN, ...DEV_SCREENS };

const NEXT_SCREEN_KEY = 'F2';
const RUN_SCREEN = 'run';
const ids = Object.keys(SCREENS);

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('#game is missing from index.html');
const crt = Number(query.get('crt') ?? '1');
let glowNow = Number.isNaN(crt) ? 1 : crt;
const shell = startShell(canvas, { draw: () => undefined }, { crt: glowNow });
let markScreen: (id: string) => void = () => undefined;

function show(id: string): void {
  const entry = SCREENS[id];
  if (!entry) throw new Error(`No screen is named "${id}". The screens are: ${ids.join(', ')}`);
  stopMusic();
  const screen = entry.make(shell.announcer);
  const next = ids[(ids.indexOf(id) + 1) % ids.length] ?? id;
  shell.show({
    draw: (ctx, timeMs) => screen.draw(ctx, timeMs),
    needsFrame: (timeMs) => screen.needsFrame?.(timeMs) ?? true,
    pointer: (input) => screen.pointer?.(input),
    scroll: (input) => screen.scroll?.(input) ?? false,
    key(key) {
      if (!DEV || key !== NEXT_SCREEN_KEY) return screen.key?.(key) ?? false;
      show(next);
      return true;
    },
  });
  if (!DEV) return;
  markScreen(id);
  query.set('screen', id);
  history.replaceState(null, '', `?${query}`);
  shell.announcer.say(`Screen: ${entry.label}`);
}

if (DEV) {
  const { mountDevMenu } = await import('./ui/dev-menu');
  const menu = mountDevMenu({
    root: './',
    here: 'game',
    screens: Object.entries(SCREENS).map(([id, entry]) => ({ id, label: entry.label })),
    onScreen(id) {
      show(id);
      canvas.focus();
    },
  });
  markScreen = menu.setScreen;

  const startOver = document.createElement('button');
  startOver.type = 'button';
  startOver.textContent = 'Start over';
  startOver.addEventListener('click', () => {
    if (!confirm('Erase your saved progress and start again from the first fight?')) return;
    clearProgress();
    query.delete('at');
    show(RUN_SCREEN);
    canvas.focus();
  });
  menu.addRow('Progress').append(startOver);

  const bare = document.createElement('button');
  bare.type = 'button';
  bare.textContent = 'Bare map (B)';
  bare.setAttribute('aria-pressed', 'false');
  bareMap.watch((on) => bare.setAttribute('aria-pressed', String(on)));
  bare.addEventListener('click', () => {
    bareMap.toggle();
    canvas.focus();
  });
  menu.addRow('For developers').append(bare);
}

const asked = DEV ? query.get('screen') : null;
show(asked && SCREENS[asked] ? asked : RUN_SCREEN);
canvas.focus();
