// Entry point: starts the UI shell and shows one screen. The game has no start screen yet, so the address picks the screen.
// Options: ?screen=<id> ?at=<stop number> ?biome=<folder> ?crt=<0 to 1>. F2 shows the next screen. To add a screen, read docs/RUNNING.md.
import { createArtStage, createRunScreens } from './levels';
import { type Announcer, type Screen, startShell } from './ui';

const query = new URLSearchParams(location.search);

const SCREENS: Readonly<Record<string, (announcer: Announcer) => Screen>> = {
  run: (announcer) => createRunScreens({ announcer, startAt: Number(query.get('at') ?? '0') || 0 }),
  'levels-art': () => createArtStage(query.get('biome') ?? 'marsh'),
};

const NEXT_SCREEN_KEY = 'F2';
const ids = Object.keys(SCREENS);

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('#game canvas missing');
const crt = Number(query.get('crt') ?? '1');
const shell = startShell(canvas, { draw: () => undefined }, { crt: Number.isNaN(crt) ? 1 : crt });

function show(id: string): void {
  const make = SCREENS[id];
  if (!make) throw new Error(`No screen is named "${id}". The screens are: ${ids.join(', ')}`);
  const screen = make(shell.announcer);
  const next = ids[(ids.indexOf(id) + 1) % ids.length] ?? id;
  shell.show({
    draw: (ctx, timeMs) => screen.draw(ctx, timeMs),
    pointer: (input) => screen.pointer?.(input),
    key(key) {
      if (key !== NEXT_SCREEN_KEY) return screen.key?.(key) ?? false;
      show(next);
      return true;
    },
  });
  query.set('screen', id);
  history.replaceState(null, '', `?${query}`);
  shell.announcer.say(`Screen: ${id}`);
}

const asked = query.get('screen');
show(asked && SCREENS[asked] ? asked : (ids[0] ?? ''));
canvas.focus();
