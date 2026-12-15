// Plays every sprite sheet of docs/design/enemy-anim/sheets. Owner: Cameron (aqua).
import { P } from '../../../src/cards/palette';
import { drawText } from '../../../src/cards/pixel-font';
import anims from './anims.json';

type Anim = keyof typeof anims.timing;

const urls = import.meta.glob<string>('./sheets/*.png', { eager: true, import: 'default', query: '?url' });
const ANIMS = Object.keys(anims.timing) as Anim[];
const params = new URLSearchParams(location.search);
const only = params.get('enemy');
const scale = Number(params.get('scale') ?? 1) || 1;
const enemies = anims.enemies.filter((e) => !only || e.id === only);

const sheets = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(urls)) {
  const img = new Image();
  img.src = url;
  sheets.set(path.slice('./sheets/'.length, -'.png'.length), img);
}

const CELL = 196;
const LABEL = 14;
const canvas = document.getElementById('sheet') as HTMLCanvasElement;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
canvas.width = CELL * ANIMS.length;
canvas.height = (CELL + LABEL) * enemies.length;
canvas.style.width = `${canvas.width * scale}px`;

function frameAt(anim: Anim, frames: number, ms: number): number {
  const { frameMs, holdMs } = anims.timing[anim];
  const loop = frames * frameMs + holdMs;
  return Math.min(frames - 1, Math.floor((ms % loop) / frameMs));
}

function draw(ms: number): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  enemies.forEach((enemy, row) => {
    const top = row * (CELL + LABEL);
    drawText(ctx, enemy.name, 4, top + 3, P.mist);
    ANIMS.forEach((anim, col) => {
      const img = sheets.get(`${enemy.id}-${anim}`);
      const x = col * CELL;
      ctx.fillStyle = P.night;
      ctx.fillRect(x + 2, top + LABEL, CELL - 4, CELL - 4);
      drawText(ctx, anim.toUpperCase(), x + 6, top + LABEL + 4, P.slate);
      if (!img?.complete || img.naturalWidth === 0) return;
      const frames = img.naturalWidth / enemy.size;
      const f = frameAt(anim, frames, ms);
      const at = (CELL - enemy.size) / 2;
      ctx.drawImage(
        img,
        f * enemy.size,
        0,
        enemy.size,
        enemy.size,
        x + at,
        top + LABEL + at - 2,
        enemy.size,
        enemy.size,
      );
    });
  });
  requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
