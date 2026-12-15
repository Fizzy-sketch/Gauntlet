// Dev preview of the UI shell. Owner: Cameron (lead). Options: ?crt=<0 to 1>, ?enemy=<id from combat.json>, ?art=<a stop or an enemy of enemy-art/manifest.json>
import rules from '../cards/card-rules.json';
import { cardById, ENEMIES } from '../combat';
import { createBattleScreen } from './battle-screen';
import { mountDevMenu } from './dev-menu';
import { ENEMY_ART } from './enemy-art';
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
shell.show(createBattleScreen({ announcer: shell.announcer, deck, enemy, field: 'plum' }));
mountDevMenu({ root: '../../', here: 'ui' });
display.focus();
