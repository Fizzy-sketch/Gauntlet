// The run as one screen: the world map, and the fight screen of src/ui for each stop. It keeps where the player is on the path. Owner: Tony.
import rules from '../cards/card-rules.json';
import { cardById, type EnemyDef, enemyById } from '../combat';
import { type Announcer, createBattleScreen, type Screen } from '../ui';
import { backdropOf } from './backdrops';
import { runPath, type Stop } from './run';
import { createWorldMap } from './world-map';

export interface RunOptions {
  readonly announcer: Announcer;
  readonly startAt?: number;
  // Every stop can be entered from the map. The default is on in the dev server and off in the built game.
  readonly unlockAll?: boolean;
}

// Until the shop and the run share one deck, every fight uses the proposed starter deck (docs/CARDS.md).
const STARTER_DECK = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));

// Real enemies are not designed yet. Every stop borrows the numbers of one stand-in enemy and keeps its own name.
function standInEnemy(stop: Stop): EnemyDef {
  return { ...enemyById('stand-in-packet-filter'), id: stop.id, name: stop.name, placeholder: true };
}

export function createRunScreens(options: RunOptions): Screen {
  const stops = runPath();
  let position = Math.max(0, Math.min(stops.length, Math.floor(options.startAt ?? 0)));

  const map = createWorldMap({
    announcer: options.announcer,
    position: () => position,
    unlocked: options.unlockAll ?? import.meta.env.DEV,
    onEnter(stop, index) {
      options.announcer.say(`Fight: ${stop.name}.`);
      shown = createBattleScreen({
        announcer: options.announcer,
        deck: STARTER_DECK.map(cardById),
        enemy: standInEnemy(stop),
        field: stop.field,
        backdrop: backdropOf(stop),
        onWin() {
          if (index === position) position = index + 1;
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
    scroll: (input) => shown.scroll?.(input) ?? false,
  };
}
