// Dev preview of the UI shell. Owner: Cameron (lead). Options: ?crt=<0 to 1>, ?wipe with &slow=<times slower>, ?enemy=<id from combat.json>, ?art=<a stop or an enemy of enemy-art/manifest.json>
import rules from '../cards/card-rules.json';
import { cardById, ENEMIES, type FightResult } from '../combat';
import { createRunScreens } from '../levels';
import { createBattleScreen, type Payout } from './battle-screen';
import { mountDevMenu } from './dev-menu';
import { ENEMY_ART } from './enemy-art';
import { createScreenWipe, wipeLook } from './screen-wipe';
import { type Screen, startShell } from './shell';

// A stand-in deck: the proposed starter deck plus a few crate pulls, so every damage type can be tried.
const STAND_IN_PULLS = [
  'mummy-spider',
  'slippy-spider',
  'rogue-insider',
  'prophet-spider',
  'lunar-spider',
  'fancy-bear',
];

const display = document.querySelector<HTMLCanvasElement>('#game');
if (!display) throw new Error('#game canvas missing');

const params = new URLSearchParams(location.search);
const crt = Number(params.get('crt') ?? '1');
const idle = { draw: () => undefined };
const shell = startShell(display, idle, { crt: Number.isNaN(crt) ? 1 : crt });

const starter = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
const standIn = ENEMIES.find((entry) => entry.id === params.get('enemy')) ?? ENEMIES[0];
if (!standIn) throw new Error('combat.json has no enemies');
const art = ENEMY_ART.find((entry) => entry.id === params.get('art') || entry.stop === params.get('art'));
const enemy = art ? { ...standIn, id: params.get('art') ?? standIn.id, name: art.name } : standIn;
const deck = [...starter, ...STAND_IN_PULLS].map(cardById);
// A made-up payout, so the panel of a won fight shows every part. The run pays the real amounts (src/shop).
let bank = 100;
function standInPay(result: FightResult): Payout {
  const speed = result.turns < 4 ? 40 : result.turns < 6 ? 25 : result.turns < 8 ? 10 : 0;
  const share = bank > 100 ? 0.25 : 1;
  const total = Math.floor((36 + 8 + speed + result.cookiesFromCards) * share);
  bank += total;
  return { win: 36, drop: 8, speed, cards: result.cookiesFromCards, share, total, bank };
}
const FIELD = 'plum';
const fight = createBattleScreen({ announcer: shell.announcer, deck, enemy, field: FIELD, pay: standInPay });

// The wipe between a map and the fight, again and again. A press of W wipes now; any other input skips the wipe.
function wipeDemo(): Screen {
  const REST_MS = 1600;
  const MAP_STOP = { x: 150, y: 165 };
  const slow = Math.max(1, Number(params.get('slow')) || 1);
  const map = createRunScreens({ announcer: shell.announcer, startAt: 3 });
  const wipe = createScreenWipe();
  let shown: Screen = map;
  let rested: number | null = null;
  let ends = 0;
  function go(): void {
    const toFight = shown === map;
    ends += toFight ? 0 : 1;
    wipe.start({
      look: wipeLook(toFight ? 'fight' : ends % 2 ? 'won' : 'lost', FIELD),
      ...(toFight ? { from: MAP_STOP } : { to: MAP_STOP }),
      change() {
        shown = toFight ? fight : map;
      },
    });
  }
  return {
    draw(ctx, timeMs) {
      shown.draw(ctx, timeMs);
      if (wipe.active()) rested = null;
      else rested ??= timeMs;
      if (rested !== null && timeMs - rested > REST_MS) go();
      wipe.draw(ctx, timeMs / slow);
    },
    pointer(input) {
      if (input.kind === 'down') wipe.skip();
    },
    key(key) {
      if (key.toLowerCase() === 'w' && !wipe.active()) go();
      else wipe.skip();
      return true;
    },
  };
}

shell.show(params.has('wipe') ? wipeDemo() : fight);
mountDevMenu({ root: '../../', here: 'ui' });
display.focus();
