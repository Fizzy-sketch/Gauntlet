// Dev preview of the UI shell. Owner: Cameron (lead). Options: ?view=map-hud (the map HUD designs), ?crt=<0 to 1>, ?enemy=<id from combat.json>, ?art=<a stop or an enemy of enemy-art/manifest.json>
import rules from '../cards/card-rules.json';
import { cardById, ENEMIES, type FightResult } from '../combat';
import { createBattleScreen, type Payout } from './battle-screen';
import { mountDevMenu } from './dev-menu';
import { ENEMY_ART } from './enemy-art';
import { createMapHudPreview } from './map-hud-preview';
import { startShell } from './shell';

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
let paused = false;
const battle = createBattleScreen({
  announcer: shell.announcer,
  deck,
  enemy,
  field: 'plum',
  pay: standInPay,
  paused: () => paused,
});
if (params.get('view') === 'map-hud') {
  const map = new Image();
  map.src = new URL('../levels/assets/world/world-map-sketch-640x360.png', import.meta.url).href;
  shell.show(
    createMapHudPreview({
      announcer: shell.announcer,
      deck: starter.map(cardById),
      backdrop: () => (map.complete && map.naturalWidth > 0 ? map : null),
      fight: battle,
      setPaused(on) {
        paused = on;
      },
      setCrt: (strength) => shell.setCrt(strength),
      crt: Number.isNaN(crt) ? 1 : crt,
      dev: import.meta.env.DEV,
    }),
  );
} else shell.show(battle);
mountDevMenu({ root: '../../', here: 'ui' });
display.focus();
