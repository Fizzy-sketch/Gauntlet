// Entry point: starts the UI shell and shows one screen. Shared file. The built game shows the run and nothing else.
// On the dev server only: the stand-in menu, F2 for the next screen, and ?screen=<id> ?at=<stop number> ?biome=<folder>.
// ?crt=<0 to 1> works in the built game too. To add a screen, read docs/RUNNING.md.

import { stopMusic } from './audio';
import { bareMap, createArtStage, createRunScreens } from './levels';
import { createShopScreen } from './shop';
import { type Announcer, clearProgress, reducedMotion, type Screen, setReducedMotion, startShell } from './ui';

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
      get glow() {
        return glowNow;
      },
      setGlow,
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
const DEV_GLOW_KEY = 'gauntlet.dev.screen-glow';

function savedDevGlow(): string | null {
  try {
    return localStorage.getItem(DEV_GLOW_KEY);
  } catch (error) {
    console.warn('The dev screen glow setting could not be read.', error);
    return null;
  }
}

const crt = Number(query.get('crt') ?? (DEV ? savedDevGlow() : null) ?? '1');
let glowNow = Number.isNaN(crt) ? 1 : crt;
const shell = startShell(canvas, { draw: () => undefined }, { crt: glowNow });
let markScreen: (id: string) => void = () => undefined;

function setGlow(strength: number): void {
  glowNow = strength;
  shell.setCrt(strength);
  if (!DEV) return;
  if (query.has('crt')) {
    query.set('crt', String(strength));
    history.replaceState(null, '', `?${query}`);
  }
  try {
    localStorage.setItem(DEV_GLOW_KEY, String(strength));
  } catch (error) {
    console.warn('The dev screen glow setting could not be saved.', error);
  }
}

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

  const row = menu.addRow('For developers');
  const addToggle = (label: string, isOn: () => boolean, toggle: () => void): (() => void) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const refresh = () => button.setAttribute('aria-pressed', String(isOn()));
    refresh();
    button.addEventListener('click', () => {
      toggle();
      refresh();
      canvas.focus();
    });
    row.append(button);
    return refresh;
  };

  const refreshBare = addToggle(
    'Bare map (B)',
    () => bareMap.on,
    () => {
      const on = bareMap.toggle();
      shell.announcer.say(on ? 'Bare map: the names, the path and the stops are hidden.' : 'The map shows all.');
    },
  );
  bareMap.watch(refreshBare);
  const refreshMotion = addToggle('Reduced motion', reducedMotion, () => {
    const on = !reducedMotion();
    setReducedMotion(on);
    shell.announcer.say(`Reduced motion ${on ? 'on' : 'off'}.`);
  });
  const refreshGlow = addToggle(
    'CRT shader',
    () => glowNow > 0,
    () => {
      const on = !(glowNow > 0);
      setGlow(on ? 1 : 0);
      shell.announcer.say(`CRT shader ${on ? 'on' : 'off'}.`);
    },
  );
  // The pause menu changes the same two settings, so the buttons read them again each time the menu opens.
  const details = row.closest('details');
  details?.addEventListener('toggle', () => {
    if (!details.open) return;
    refreshMotion();
    refreshGlow();
  });
}

const asked = DEV ? query.get('screen') : null;
show(asked && SCREENS[asked] ? asked : RUN_SCREEN);
canvas.focus();
