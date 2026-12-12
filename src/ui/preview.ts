// Dev preview of the UI shell. Owner: Cameron (lead). Options: ?crt=<0 to 1>, ?view=layout, ?enemy=<id from combat.json>
import rules from '../cards/card-rules.json';
import { cardById, ENEMIES } from '../combat';
import { createBattleScreen } from './battle-screen';
import { mountDevMenu } from './dev-menu';
import { createLayoutPreview } from './layout-preview';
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

if (params.get('view') === 'layout') {
  shell.show(createLayoutPreview(shell.announcer));
} else {
  const starter = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
  const enemy = ENEMIES.find((entry) => entry.id === params.get('enemy')) ?? ENEMIES[0];
  if (!enemy) throw new Error('combat.json has no enemies');
  const deck = [...starter, ...STAND_IN_PULLS].map(cardById);
  shell.show(createBattleScreen({ announcer: shell.announcer, deck, enemy, field: 'moss' }));
}
mountDevMenu({ root: '../../', here: 'ui' });
display.focus();
