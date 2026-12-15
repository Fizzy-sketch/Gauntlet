// Draws the player avatar large on the game's dark background with an idle animation. Owner: Cameron (aqua).
import tokens from '../../../design/tokens.json';
import { P } from '../../../src/cards/palette';
import { ART, ART_INK } from './avatar-art';

const C = tokens.colors;
const SIZE = 64;
const SPLIT = 36;
const LAPTOP = { x: 40, y: 24 } as const;
const EYES = [26, 29] as const;
const EYE_ROW = 14;
const BLINK_EVERY_MS = 3400;
const BLINK_FOR_MS = 140;
const GLOW_HZ = 0.8;

const rows = ART.player;
if (!rows) throw new Error('avatar art missing');

const found0 = document.querySelector<HTMLCanvasElement>('#avatar');
if (!found0) throw new Error('#avatar canvas missing');
const canvas: HTMLCanvasElement = found0;
const found = canvas.getContext('2d');
if (!found) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = found;

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scale = Math.max(2, Math.floor(Math.min(window.innerWidth, window.innerHeight) / SIZE));
canvas.width = SIZE * scale;
canvas.height = SIZE * scale;

function px(x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x * scale, y * scale, scale, scale);
}

function drawRows(from: number, to: number, dy: number): void {
  for (let y = from; y < to; y++) {
    [...(rows?.[y] ?? '')].forEach((c, x) => {
      const color = ART_INK[c];
      if (c !== '.' && color) px(x, y + dy, color);
    });
  }
}

function drawGlow(t: number): void {
  const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(2 * Math.PI * GLOW_HZ * (t / 1000));
  const cx = LAPTOP.x * scale;
  const cy = LAPTOP.y * scale;
  const radius = (14 + pulse * 4) * scale;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, `${C.energy.base}66`);
  glow.addColorStop(1, `${C.energy.base}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawEyes(t: number, dy: number): void {
  const closed = !calm && t % BLINK_EVERY_MS < BLINK_FOR_MS;
  for (const x of EYES) {
    px(x, EYE_ROW + 1 + dy, C.ink);
    if (!closed) px(x, EYE_ROW + dy, C.ink);
  }
}

function frame(t: number): void {
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGlow(t);
  const lift = calm ? 0 : Math.round(Math.sin(2 * Math.PI * tokens.idle['bob-hz'] * (t / 1000)) * tokens.idle.bob);
  drawRows(SPLIT, SIZE, 0);
  drawRows(0, SPLIT, lift);
  drawEyes(t, lift);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
