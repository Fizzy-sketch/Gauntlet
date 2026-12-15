// Draws the player avatar large on the game's dark background with an idle animation. Owner: Cameron (aqua).
import tokens from '../../../design/tokens.json';
import { P } from '../../../src/cards/palette';
import { AVATAR_H, AVATAR_INK, AVATAR_ROWS, AVATAR_W, LAPTOP } from './avatar-art';

const C = tokens.colors;
const SPLIT = Math.round(AVATAR_H * 0.62);
const GLOW_HZ = 0.8;
const MARGIN = 8;

const found0 = document.querySelector<HTMLCanvasElement>('#avatar');
if (!found0) throw new Error('#avatar canvas missing');
const canvas: HTMLCanvasElement = found0;
const found = canvas.getContext('2d');
if (!found) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = found;

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scale = Math.max(2, Math.floor(Math.min(window.innerWidth, window.innerHeight) / (AVATAR_H + MARGIN * 2)));
canvas.width = (AVATAR_W + MARGIN * 2) * scale;
canvas.height = (AVATAR_H + MARGIN * 2) * scale;

function drawRows(from: number, to: number, dy: number): void {
  for (let y = from; y < to; y++) {
    [...(AVATAR_ROWS[y] ?? '')].forEach((c, x) => {
      const color = AVATAR_INK[c];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect((x + MARGIN) * scale, (y + MARGIN + dy) * scale, scale, scale);
    });
  }
}

function drawGlow(t: number, dy: number): void {
  const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(2 * Math.PI * GLOW_HZ * (t / 1000));
  const cx = (LAPTOP.x + MARGIN) * scale;
  const cy = (LAPTOP.y + MARGIN + dy) * scale;
  const radius = (28 + pulse * 8) * scale;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, `${C.energy.base}55`);
  glow.addColorStop(1, `${C.energy.base}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function frame(t: number): void {
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const lift = calm ? 0 : Math.round(Math.sin(2 * Math.PI * tokens.idle['bob-hz'] * (t / 1000)) * tokens.idle.bob * 2);
  drawGlow(t, lift);
  drawRows(SPLIT, AVATAR_H, 0);
  drawRows(0, SPLIT, lift);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
