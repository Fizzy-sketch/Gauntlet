// The screens that the game can show while it has no start screen. One entry for each screen. Shared file.
// The game (src/main.ts) and the dev hub (dev.html) both read this list. To add a screen, read docs/RUNNING.md.
import { createArtStage, createRunScreens } from './levels';
import type { Announcer, Screen } from './ui';

export interface ScreenContext {
  readonly announcer: Announcer;
  readonly query: URLSearchParams;
}

export interface ScreenEntry {
  readonly label: string;
  readonly owner: string;
  make(context: ScreenContext): Screen;
}

export const SCREENS: Readonly<Record<string, ScreenEntry>> = {
  run: {
    label: 'Run',
    owner: 'Tony',
    make: ({ announcer, query }) => createRunScreens({ announcer, startAt: Number(query.get('at') ?? '0') || 0 }),
  },
  'levels-art': {
    label: 'Level art',
    owner: 'Tony',
    make: ({ query }) => createArtStage(query.get('biome') ?? 'marsh'),
  },
};
