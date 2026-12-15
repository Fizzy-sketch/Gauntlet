// The run as one screen: the world map, and the fight screen of src/ui for each stop. It keeps where the player is on the path. Owner: Tony.
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { cardById, type EnemyDef, enemiesAt, enemyById } from '../combat';
import {
  createShopScreen,
  deckOf,
  drawMerchantShip,
  mulberry32,
  newState,
  overMerchantShip,
  payWin,
  type ShopState,
} from '../shop';
import {
  type Announcer,
  createBattleScreen,
  createNotice,
  createSaveStore,
  GRID_W,
  type Progress,
  type Screen,
} from '../ui';
import { backdropOf } from './backdrops';
import { LEVELS, runPath, type Stop } from './run';
import { createWorldMap } from './world-map';
import mapFile from './world-map.json';

export interface RunOptions {
  readonly announcer: Announcer;
  readonly startAt?: number;
  // Every stop can be entered from the map. The default is on in the dev server and off in the built game.
  readonly unlockAll?: boolean;
}

// A fight uses the proposed starter deck (docs/CARDS.md) and every card bought in the shop.
const STARTER_DECK = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));

const NOT_LOADED = 'Your save could not be loaded. A new run starts.';
const NOT_SAVED = 'This browser cannot save your progress.';
const NOTICE_AT = { x: GRID_W - 8, y: mapFile.area.y + 8 };
const CARDS = new Map(cardsFile.cards.map((card) => [card.id, card]));

// A fight draws one enemy from the pool of its stop (docs/VENDORS.md). A stop with no enemy yet, as the world boss, borrows the numbers of a stand-in enemy and keeps its own name.
function enemyOf(stop: Stop, random: () => number): EnemyDef {
  const pool = enemiesAt(stop.id);
  const drawn = pool[Math.floor(random() * pool.length)];
  return drawn ?? { ...enemyById('stand-in-packet-filter'), id: stop.id, name: stop.name, placeholder: true };
}

export function createRunScreens(options: RunOptions): Screen {
  const stops = runPath();
  let position = Math.max(0, Math.min(stops.length, Math.floor(options.startAt ?? 0)));
  // The Cookies and the cards of the run. The merchant ship on the map opens the shop on this state.
  const rng = mulberry32(Date.now());
  let wallet = newState(rng);
  const paid = new Set<string>();
  // A run that starts at a chosen stop is a developer's jump: it does not read or replace the saved progress.
  const store = options.startAt
    ? null
    : createSaveStore({ stops: stops.map((stop) => stop.id), isCard: (id) => CARDS.has(id) });
  let loaded = false;
  let canSave = true;
  const notice = createNotice();

  function tell(words: string): void {
    notice.show(words);
    options.announcer.say(words);
  }

  function progress(): Progress {
    return {
      position,
      cookies: wallet.cookies,
      pity: wallet.pity,
      owned: structuredClone(wallet.owned),
      shelf: wallet.shelf.map((card) => card?.id ?? null),
      paid: [...paid],
    };
  }

  function restore(saved: Progress): void {
    position = saved.position;
    wallet = {
      cookies: saved.cookies,
      pity: saved.pity,
      owned: structuredClone(saved.owned) as ShopState['owned'],
      shelf: saved.shelf.map((id) => (id === null ? null : (CARDS.get(id) ?? null))),
    };
    paid.clear();
    for (const id of saved.paid) paid.add(id);
  }

  function save(): void {
    if (!store || !loaded) return;
    store.save(progress()).then((kept) => {
      if (!kept && canSave) tell(NOT_SAVED);
      canSave = kept;
    });
  }

  const map = createWorldMap({
    announcer: options.announcer,
    position: () => position,
    unlocked: options.unlockAll ?? import.meta.env.DEV,
    onEnter(stop, index) {
      options.announcer.say(`Fight: ${stop.name}.`);
      shown = createBattleScreen({
        announcer: options.announcer,
        deck: deckOf(wallet, STARTER_DECK).map(cardById),
        enemy: enemyOf(stop, rng),
        field: stop.field,
        backdrop: backdropOf(stop),
        level: stop.level ?? LEVELS.length,
        pay(result) {
          const receipt = payWin(wallet, stop.kind, stop.level ?? LEVELS.length, result, rng, paid.has(stop.id));
          paid.add(stop.id);
          save();
          return receipt;
        },
        onWin() {
          if (index === position) position = index + 1;
          save();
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
      wallet = newState(rng);
      paid.clear();
      save();
      map.arrive(0);
    },
  });
  let shown: Screen = map;
  let overShip = false;
  map.arrive(position);

  function openShop(): void {
    options.announcer.say('The merchant ship: the shop.');
    overShip = false;
    shown = createShopScreen({
      state: wallet,
      title: 'MERCHANT SHIP',
      onLeave() {
        save();
        shown = map;
        map.arrive(position);
      },
    });
  }
  store?.load().then((saved) => {
    loaded = true;
    if (saved.state === 'unreadable') tell(NOT_LOADED);
    if (saved.state === 'unavailable') {
      canSave = false;
      tell(NOT_SAVED);
    }
    if (saved.state !== 'saved') return;
    restore(saved.progress);
    if (shown === map) map.arrive(position);
  });

  return {
    draw(ctx, timeMs) {
      shown.draw(ctx, timeMs);
      if (shown === map) drawMerchantShip(ctx, timeMs, overShip);
      notice.draw(ctx, timeMs, NOTICE_AT);
    },
    pointer(input) {
      if (shown === map) {
        overShip = input.kind !== 'leave' && overMerchantShip(input.x, input.y);
        if (overShip && input.kind === 'down') return openShop();
        if (overShip) return;
      }
      shown.pointer?.(input);
    },
    key: (key) => shown.key?.(key) ?? false,
    scroll: (input) => shown.scroll?.(input) ?? false,
  };
}
