// Dev preview of the shop alone, without the UI shell. Owner: Cameron (aqua).
// Options: ?seed= ?scale= ?cookies= ?tab= ?inspect=<card id> ?open=<crate id>&at=<ms>&show=<card id>&foil
import { createShopScreen } from './shop-screen';

const W = 640;
const H = 360;

const canvas = document.querySelector<HTMLCanvasElement>('#shop');
if (!canvas) throw new Error('#shop canvas missing');
const display: HTMLCanvasElement = canvas;
const found = display.getContext('2d');
if (!found) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = found;

const query = new URLSearchParams(location.search);
const number = (key: string): number | undefined => {
  const value = query.get(key);
  return value === null || Number.isNaN(Number(value)) ? undefined : Number(value);
};
const open = query.get('open');

const shopScreen = createShopScreen({
  seed: number('seed'),
  cookies: number('cookies'),
  tab: query.get('tab') ?? undefined,
  inspect: query.get('inspect') ?? undefined,
  demo: open ? { open, at: number('at'), show: query.get('show') ?? undefined, foil: query.has('foil') } : undefined,
});

let scale = 1;
const resize = () => {
  scale = number('scale') ?? Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  display.width = W * scale;
  display.height = H * scale;
};
resize();
window.addEventListener('resize', resize);

const at = (event: MouseEvent) => {
  const box = display.getBoundingClientRect();
  return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
};
display.addEventListener('mousemove', (event) => shopScreen.pointer?.({ kind: 'move', ...at(event) }));
display.addEventListener('mousedown', (event) => shopScreen.pointer?.({ kind: 'down', ...at(event) }));
display.addEventListener('mouseleave', () => shopScreen.pointer?.({ kind: 'leave', x: -1, y: -1 }));
window.addEventListener('keydown', (event) => {
  if (shopScreen.key?.(event.key)) event.preventDefault();
});

function frame(timeMs: number): void {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  shopScreen.draw(ctx, timeMs);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
