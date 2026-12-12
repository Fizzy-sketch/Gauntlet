// The game frame for the levels area: the UI shell with one of this area's screens in it. Owner: Tony.
// Options: ?screen=<id> ?biome=<folder> ?crt=<0 to 1>. Add a screen to SCREENS to make it show here.
import { type Screen, startShell } from '../ui';
import { createArtStage } from './art-stage';
import { biomes } from './assets';

const query = new URLSearchParams(location.search);
const biome = query.get('biome') || biomes()[0] || '';

const SCREENS: Readonly<Record<string, () => Screen>> = {
  art: () => createArtStage(biome),
};

const display = document.querySelector<HTMLCanvasElement>('#game');
if (!display) throw new Error('#game canvas missing');
const make = SCREENS[query.get('screen') ?? 'art'] ?? SCREENS.art;
if (!make) throw new Error('No screen to show');
const crt = Number(query.get('crt') ?? '1');
startShell(display, make(), { crt: Number.isNaN(crt) ? 1 : crt });
display.focus();
