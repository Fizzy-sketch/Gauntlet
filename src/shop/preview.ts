// Dev preview of the shop. Owner: Cameron (aqua). Options: ?seed= ?scale= ?cookies= ?tab= ?inspect=<card id> ?open=<crate id>&at=<ms>&show=<card id>&foil
import { startShop } from './shop-screen';

const screen = document.querySelector<HTMLCanvasElement>('#shop');
if (!screen) throw new Error('#shop canvas missing');

const query = new URLSearchParams(location.search);
const number = (key: string): number | undefined => {
  const value = query.get(key);
  return value === null || Number.isNaN(Number(value)) ? undefined : Number(value);
};
const open = query.get('open');

startShop(screen, {
  seed: number('seed'),
  scale: number('scale'),
  cookies: number('cookies'),
  tab: query.get('tab') ?? undefined,
  inspect: query.get('inspect') ?? undefined,
  demo: open
    ? { open, at: number('at') ?? 0, show: query.get('show') ?? undefined, foil: query.has('foil') }
    : undefined,
});
