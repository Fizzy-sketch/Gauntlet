// Preview of every enemy move effect: each one loops in a small copy of the fight screen. Owner: Cameron (lead).
import { P } from '../../../src/cards/palette';
import { drawText, textWidth, wrap } from '../../../src/cards/pixel-font';
import combat from '../../../src/combat/combat.json';
import {
  drawMoveFx,
  drawMoveFxStill,
  FX_IDS,
  FX_MOVES,
  type FxId,
  MOVE_FX_MS,
  type MoveKind,
  type Rect,
} from './move-fx';

interface Tile {
  readonly fx: FxId;
  readonly kind: MoveKind;
  readonly moves: readonly string[];
}

const TILE = { w: 330, h: 152 };
const LABEL_H = 50;
const GAP = 6;
const COLS = 3;
const LOOP_MS = MOVE_FX_MS + 450;
const FRAMES = 8;
const FOE: Rect = { x: TILE.w - 148, y: 4, w: 144, h: 144 };
const COVER: Rect = { x: 6, y: 24, w: 58, h: 32 };

const kinds = new Map(combat.enemies.flatMap((enemy) => enemy.moves.map((move) => [move.name, move.kind])));
const query = new URLSearchParams(location.search);
const only = query.get('fx');
const strip = query.has('strip');
const still = query.has('still');

const tiles: Tile[] = FX_IDS.filter((fx) => !only || fx === only).flatMap((fx) =>
  (['detect', 'shield'] as const).flatMap((kind) => {
    const moves = FX_MOVES[fx].filter((name) => kinds.get(name) === kind);
    return moves.length ? [{ fx, kind, moves }] : [];
  }),
);

const count = strip ? tiles.length * FRAMES : tiles.length;
const cols = strip ? 4 : COLS;
const rows = Math.ceil(count / cols);
const cellH = TILE.h + LABEL_H + GAP;
const W = cols * (TILE.w + GAP) + GAP;
const H = rows * cellH + GAP;

const screen = document.querySelector<HTMLCanvasElement>('#sheet');
if (!screen) throw new Error('#sheet canvas missing');
const out = screen.getContext('2d');
if (!out) throw new Error('2D canvas unavailable');
const scale = Math.max(1, Math.floor(Number(query.get('scale')) || 1));
screen.width = W * scale;
screen.height = H * scale;
const art = document.createElement('canvas');
art.width = W;
art.height = H;
const ctx = art.getContext('2d');
if (!ctx) throw new Error('2D canvas unavailable');

function drawFoe(c: CanvasRenderingContext2D, at: Rect): void {
  const body = { x: at.x + 14, y: at.y + 38, w: 116, h: 84 };
  c.fillStyle = P.void;
  c.fillRect(body.x - 2, body.y - 2, body.w + 4, body.h + 4);
  c.fillStyle = P.iris;
  c.fillRect(body.x, body.y, body.w, body.h);
  c.fillStyle = P.slate;
  c.fillRect(body.x, body.y + body.h - 14, body.w, 14);
  c.fillStyle = P.void;
  for (let i = 0; i < 6; i += 1) c.fillRect(body.x + 10 + i * 18, body.y + body.h - 10, 12, 6);
  c.fillStyle = P.lime;
  c.fillRect(body.x + 10, body.y + 12, 8, 8);
  c.fillRect(body.x + 24, body.y + 12, 8, 8);
  c.fillStyle = P.void;
  c.fillRect(at.x + 24, at.y + 14, 4, 24);
  c.fillRect(at.x + 116, at.y + 14, 4, 24);
}

function drawScene(c: CanvasRenderingContext2D, x: number, y: number): void {
  c.fillStyle = P.night;
  c.fillRect(x, y, TILE.w, TILE.h);
  c.fillStyle = P.deep;
  c.fillRect(x, y + 116, TILE.w, 36);
  c.fillStyle = P.void;
  c.fillRect(x, y, 66, TILE.h);
  c.fillStyle = P.graphite;
  c.fillRect(x + 66, y, 2, TILE.h);
  c.fillStyle = P.forest;
  c.fillRect(x + COVER.x, y + COVER.y, COVER.w, COVER.h);
  c.fillStyle = P.void;
  c.fillRect(x + COVER.x + 2, y + COVER.y + 2, COVER.w - 4, COVER.h - 4);
  drawText(c, 'COVER', x + COVER.x + 4, y + COVER.y + 4, P.lime);
  c.fillStyle = P.green;
  c.fillRect(x + COVER.x + 4, y + COVER.y + 16, COVER.w - 8, 8);
  drawFoe(c, { ...FOE, x: x + FOE.x, y: y + FOE.y });
}

function drawLabel(c: CanvasRenderingContext2D, tile: Tile, x: number, y: number, frame: number | null): void {
  const color = tile.kind === 'detect' ? P.rose : P.periwinkle;
  const tag = frame === null ? tile.kind.toUpperCase() : `${tile.kind.toUpperCase()}  T ${(frame / FRAMES).toFixed(2)}`;
  drawText(c, tile.fx.toUpperCase(), x + 2, y + 3, P.mist, 2);
  drawText(c, tag, x + textWidth(tile.fx, 2) + 10, y + 6, color);
  const lines = wrap(tile.moves.join(', '), TILE.w - 4);
  for (const [i, text] of lines.slice(0, 4).entries()) drawText(c, text, x + 2, y + 20 + i * 8, P.silver);
}

function frameOf(): void {
  if (!ctx || !out) return;
  const now = performance.now();
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, W, H);
  const cells = strip
    ? tiles.flatMap((tile) => Array.from({ length: FRAMES }, (_, i) => ({ tile, i })))
    : tiles.map((tile) => ({ tile, i: -1 }));
  cells.forEach(({ tile, i }, n) => {
    const x = GAP + (n % cols) * (TILE.w + GAP);
    const y = GAP + Math.floor(n / cols) * cellH;
    drawScene(ctx, x, y);
    const foe = { ...FOE, x: x + FOE.x, y: y + FOE.y };
    const cover = { ...COVER, x: x + COVER.x, y: y + COVER.y };
    if (still) drawMoveFxStill(ctx, tile.fx, tile.kind, foe, cover);
    else
      drawMoveFx(
        ctx,
        tile.fx,
        tile.kind,
        foe,
        cover,
        i >= 0 ? (i + 0.5) / FRAMES : ((now + n * 97) % LOOP_MS) / MOVE_FX_MS,
      );
    drawLabel(ctx, tile, x, y + TILE.h, i >= 0 ? i + 0.5 : null);
  });
  out.imageSmoothingEnabled = false;
  out.drawImage(art, 0, 0, W * scale, H * scale);
  if (!strip && !still) requestAnimationFrame(frameOf);
}

frameOf();
