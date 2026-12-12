// Dev preview of the UI shell. Owner: Cameron (lead). Options: ?crt=<0 to 1>
import { mountDevMenu } from './dev-menu';
import { createLayoutPreview } from './layout-preview';
import { startShell } from './shell';

const display = document.querySelector<HTMLCanvasElement>('#game');
if (!display) throw new Error('#game canvas missing');

const crt = Number(new URLSearchParams(location.search).get('crt') ?? '1');
const idle = { draw: () => undefined };
const shell = startShell(display, idle, { crt: Number.isNaN(crt) ? 1 : crt });
shell.show(createLayoutPreview(shell.announcer));
mountDevMenu({ root: '../../', here: 'ui' });
display.focus();
