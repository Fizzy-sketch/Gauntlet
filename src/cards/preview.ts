// Dev preview: every card in a grid. Owner: Cameron (aqua).
import { ALL_CARDS, CARD_H, CARD_W, type Card, type CardLook, drawCard } from './card-art';
import { P } from './palette';
import { drawText } from './pixel-font';
import { TROPHY } from './trophy';

const COLS = 7;
const GAP = 6;
const PAD = 8;
const HEADER = 16;

const extras: { card: Card; look: CardLook; label: string }[] = [];
const fancy = ALL_CARDS.find((c) => c.id === 'fancy-bear');
const mirai = ALL_CARDS.find((c) => c.id === 'mirai-botnet');
if (fancy) extras.push({ card: fancy, look: { foil: true }, label: 'FOIL' });
if (mirai) extras.push({ card: mirai, look: { stars: 3 }, label: 'STAR 3' });
extras.push({ card: TROPHY, look: {}, label: 'TROPHY' });

const items = [...ALL_CARDS.map((card) => ({ card, look: {} as CardLook, label: '' })), ...extras];
const rows = Math.ceil(items.length / COLS);
const W = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP;
const H = PAD * 2 + HEADER + rows * CARD_H + (rows - 1) * GAP;

const screen = document.querySelector<HTMLCanvasElement>('#gallery');
if (!screen) throw new Error('#gallery canvas missing');
const ctx = screen.getContext('2d');
if (!ctx) throw new Error('2D canvas unavailable');

const asked = Number(new URLSearchParams(location.search).get('scale'));
const scale =
  asked > 0 ? Math.floor(asked) : Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
screen.width = W * scale;
screen.height = H * scale;

function frame(t: number): void {
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'GAUNTLET CARDS', PAD, PAD, P.cyan, 2, P.plum);
  items.forEach(({ card, look, label }, i) => {
    const x = PAD + (i % COLS) * (CARD_W + GAP);
    const y = PAD + HEADER + Math.floor(i / COLS) * (CARD_H + GAP);
    drawCard(ctx, card, x, y, { ...look, t });
    if (label) drawText(ctx, label, x + 2, y + CARD_H + 1, P.pink);
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
