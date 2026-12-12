// The run as one screen: the world map, and a fight for each stop. It keeps where the player is on the path. Owner: Tony.
import type { Announcer, Screen } from '../ui';
import { createBattleStandIn } from './battle-stand-in';
import { runPath } from './run';
import { createWorldMap } from './world-map';

export interface RunOptions {
  readonly announcer: Announcer;
  readonly startAt?: number;
}

export function createRunScreens(options: RunOptions): Screen {
  const stops = runPath();
  let position = Math.max(0, Math.min(stops.length, Math.floor(options.startAt ?? 0)));

  const map = createWorldMap({
    announcer: options.announcer,
    position: () => position,
    onEnter(stop, index) {
      options.announcer.say(`Fight: ${stop.name}.`);
      shown = createBattleStandIn(stop, {
        onWin() {
          position = index + 1;
          shown = map;
          map.arrive(index);
        },
        onBack() {
          shown = map;
          map.arrive(index);
        },
      });
    },
    onNewRun() {
      position = 0;
      map.arrive(0);
    },
  });
  let shown: Screen = map;
  map.arrive(position);

  return {
    draw: (ctx, timeMs) => shown.draw(ctx, timeMs),
    pointer: (input) => shown.pointer?.(input),
    key: (key) => shown.key?.(key) ?? false,
  };
}
