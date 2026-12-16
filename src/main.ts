// Entry point: starts the UI shell, shows one screen and fills the stand-in menu of index.html. Shared file.
// The game has no start screen yet. Until it has one, the menu or the address picks the screen.
// Options: ?screen=<id> ?at=<stop number> ?biome=<folder> ?crt=<0 to 1>. F2 shows the next screen. To add a screen, read docs/RUNNING.md.

import { stopMusic } from './audio';
import { bareMap, createArtStage, createRunScreens } from './levels';
import { createShopScreen } from './shop';
import { type Announcer, clearProgress, type Screen, startShell } from './ui';

interface ScreenEntry {
  readonly label: string;
  make(announcer: Announcer): Screen;
}

const query = new URLSearchParams(location.search);

const SCREENS: Readonly<Record<string, ScreenEntry>> = {
  run: {
    label: 'Run',
    make: (announcer) =>
      createRunScreens({
        announcer,
        startAt: Number(query.get('at') ?? '0') || 0,
        glow: glowNow,
        setGlow(strength) {
          glowNow = strength;
          shell.setCrt(strength);
        },
      }),
  },
  'levels-art': { label: 'Level art', make: () => createArtStage(query.get('biome') ?? 'marsh') },
  shop: { label: 'Shop', make: () => createShopScreen() },
};

const PART_PAGES = import.meta.env.DEV ? Object.keys(import.meta.glob('./*/preview.html')) : [];
const NEXT_SCREEN_KEY = 'F2';
const RUN_SCREEN = 'run';
const ids = Object.keys(SCREENS);

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} is missing from index.html`);
  return found;
}

const canvas = need<HTMLCanvasElement>('#game');
const menu = need<HTMLDetailsElement>('#menu');
const crt = Number(query.get('crt') ?? '1');
let glowNow = Number.isNaN(crt) ? 1 : crt;
const shell = startShell(canvas, { draw: () => undefined }, { crt: glowNow });
const buttons = new Map<string, HTMLButtonElement>();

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
      if (key !== NEXT_SCREEN_KEY) return screen.key?.(key) ?? false;
      show(next);
      return true;
    },
  });
  for (const [buttonId, button] of buttons) {
    if (buttonId === id) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  query.set('screen', id);
  history.replaceState(null, '', `?${query}`);
  shell.announcer.say(`Screen: ${entry.label}`);
}

for (const [id, entry] of Object.entries(SCREENS)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = entry.label;
  button.addEventListener('click', () => {
    show(id);
    menu.open = false;
    canvas.focus();
  });
  buttons.set(id, button);
  need<HTMLElement>('#menu-screens').append(button);
}

const startOver = document.createElement('button');
startOver.type = 'button';
startOver.textContent = 'Start over';
startOver.addEventListener('click', () => {
  if (!confirm('Erase your saved progress and start again from the first fight?')) return;
  clearProgress();
  query.delete('at');
  show(RUN_SCREEN);
  menu.open = false;
  canvas.focus();
});
const progressTitle = document.createElement('h2');
progressTitle.textContent = 'Progress';
const progressRow = document.createElement('div');
progressRow.className = 'row';
progressRow.append(startOver);
need<HTMLElement>('#menu-screens').after(progressTitle, progressRow);

if (import.meta.env.DEV) {
  const bare = document.createElement('button');
  bare.type = 'button';
  bare.textContent = 'Bare map (B)';
  bare.setAttribute('aria-pressed', 'false');
  bareMap.watch((on) => bare.setAttribute('aria-pressed', String(on)));
  bare.addEventListener('click', () => {
    bareMap.toggle();
    menu.open = false;
    canvas.focus();
  });
  need<HTMLElement>('#menu-dev').append(bare);
  need<HTMLElement>('#menu-dev-title').hidden = false;
}

for (const path of PART_PAGES) {
  const area = path.split('/')[1] ?? '';
  const link = document.createElement('a');
  link.href = `./src/${area}/preview.html`;
  link.textContent = area;
  need<HTMLElement>('#menu-parts').append(link);
}
need<HTMLElement>('#menu-parts-title').hidden = PART_PAGES.length === 0;

const asked = query.get('screen');
show(asked && SCREENS[asked] ? asked : (ids[0] ?? ''));
canvas.focus();
