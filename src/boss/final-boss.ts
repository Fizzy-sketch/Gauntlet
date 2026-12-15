// The final boss in the game: Hsiawen Hull, who turns into a machine as he loses health (docs/VENDORS.md, Final boss).
// Owner: Tony. Ported from the sketch of Cameron (aqua) in docs/design/enemy-sketch.
import tokens from '../../design/tokens.json';
import { playLaserCues, playSfx } from '../audio';
import { drawText, drawTextCentered, textWidth } from '../cards/pixel-font';
import { drawSprite, Pen, type Sprite } from '../cards/sprites';
import { BOSS_ART, BOSS_INK } from './boss-art';

const C = tokens.colors;
const W = tokens.grid.width;
const H = tokens.grid.height;

export const FINAL_BOSS_ID = 'hsiawen-hull';
export const FINAL_BOSS_SIZE = 192;

type Box = readonly [number, number, number, number];
// The two eyes of each stage: x, y, width and height in pixels of the picture.
const EYES: readonly (readonly Box[])[] = [
  [
    [83, 40, 8, 4],
    [105, 41, 8, 4],
  ],
  [
    [83, 40, 8, 4],
    [106, 41, 8, 4],
  ],
  [
    [83, 40, 8, 5],
    [105, 40, 8, 5],
  ],
];
const GLITCH_S = 1.1;
const BLINK = { every: 3.4, shut: 0.15 } as const;
// When the eyes fire, in seconds after the stage begins: one eye in stage 2, both and more often in stage 3.
const LASER = { lasts: 1.3, half: { first: 3.2, every: 6 }, machine: { first: 2, every: 3 } } as const;
const CRITTER_VISIT = { every: 8, stay: 3.4, slide: 0.35, scale: 3 } as const;
const HONEY = { columns: 40, text: 3.5, done: 5 } as const;
// The machine stage is animated from sheets in src/boss/anim (docs/design/enemy-anim): seconds per frame of each move.
const MOVES = { idle: 0.16, attack: 0.07, hit: 0.06 } as const;
const MOVE_FRAMES = { idle: 16, attack: 12, hit: 8 } as const;
// The eyes charge for this long before a laser fires; frames 1 to 4 of the attack charge them, 8 to 11 cool them.
const CHARGE_S = 0.35;
const MACHINE_URLS = import.meta.glob<string>('./anim/*.png', { eager: true, import: 'default', query: '?url' });
type Move = keyof typeof MOVES;

export const noise = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export type Stage = 0 | 1 | 2;

// A man above two thirds of his health, half a machine down to one third, and all machine below that.
export function stageOf(hpShare: number): Stage {
  if (hpShare > 2 / 3) return 0;
  return hpShare > 1 / 3 ? 1 : 2;
}

// How far into its sweep a laser is, from 0 to 1, or null while the eyes do not fire.
export function laserAt(stage: Stage, since: number): number | null {
  const plan = stage === 1 ? LASER.half : stage === 2 ? LASER.machine : null;
  if (!plan || since < plan.first) return null;
  const at = (since - plan.first) % plan.every;
  return at < LASER.lasts ? at / LASER.lasts : null;
}

// The frame of the machine stage to draw: a hit right after a blow, the attack around each laser, and else the idle loop.
export function machineFrame(seconds: number, since: number, hitFor: number): { move: Move; frame: number } {
  if (hitFor >= 0 && hitFor < MOVE_FRAMES.hit * MOVES.hit)
    return { move: 'hit', frame: Math.floor(hitFor / MOVES.hit) };
  const plan = LASER.machine;
  const into = since - plan.first + CHARGE_S;
  if (into >= 0) {
    const at = into % plan.every;
    if (at < CHARGE_S) return { move: 'attack', frame: 1 + Math.floor((at / CHARGE_S) * 4) };
    if (at < CHARGE_S + LASER.lasts) return { move: 'attack', frame: 4 };
    const cool = Math.floor((at - CHARGE_S - LASER.lasts) / MOVES.attack);
    if (cool < 4) return { move: 'attack', frame: 8 + cool };
  }
  return { move: 'idle', frame: Math.floor(seconds / MOVES.idle) % MOVE_FRAMES.idle };
}

function loadMoves(): Partial<Record<Move, HTMLImageElement>> {
  const moves: Partial<Record<Move, HTMLImageElement>> = {};
  if (typeof Image === 'undefined') return moves;
  for (const move of Object.keys(MOVES) as Move[]) {
    const url = MACHINE_URLS[`./anim/machine-${move}.png`];
    if (!url) continue;
    const image = new Image();
    image.onload = () => {
      moves[move] = image;
    };
    image.src = url;
  }
  return moves;
}

function stageSprite(stage: number): Sprite {
  const rows = BOSS_ART[`boss-${stage + 1}`] ?? [];
  const p = new Pen(rows.length, rows.length);
  p.rows(0, 0, rows, BOSS_INK);
  return p.done();
}

function sheetOf(sprite: Sprite, tint: string | null): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = sprite.w;
  sheet.height = sprite.h;
  const pen = sheet.getContext('2d');
  if (!pen) throw new Error('2D canvas unavailable');
  drawSprite(pen, tint ? { ...sprite, px: sprite.px.map((c) => (c ? tint : null)) } : sprite, 0, 0, 1);
  return sheet;
}

interface Sheets {
  readonly sprite: Sprite;
  readonly normal: HTMLCanvasElement;
  readonly white: HTMLCanvasElement;
}

function drawLasers(ctx: CanvasRenderingContext2D, eyes: readonly Box[], x: number, y: number, at: number): void {
  const sweep = Math.sin(at * Math.PI);
  const aim = W / 2 + Math.sin(at * Math.PI * 2) * 150;
  for (const [ex, ey, ew, eh] of eyes) {
    const fromX = x + ex + ew / 2;
    const fromY = y + ey + eh / 2;
    for (const [wide, color, alpha] of [
      [16, C.damage.deep, 0.5],
      [9, C.damage.base, 0.9],
      [3, C['text-strong'], 1],
    ] as const) {
      ctx.globalAlpha = alpha * (0.75 + 0.25 * noise(Math.floor(at * 40), wide));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(fromX - 1, fromY);
      ctx.lineTo(fromX + 1, fromY);
      ctx.lineTo(aim + wide * sweep, H);
      ctx.lineTo(aim - wide * sweep, H);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C['text-strong'];
    ctx.fillRect(Math.round(fromX) - 2, Math.round(fromY) - 2, 4, 4);
  }
  for (let i = 0; i < 10; i++) {
    const spark = Math.floor(at * 30);
    ctx.fillStyle = i % 2 ? C.warning.light : C['text-strong'];
    ctx.fillRect(Math.round(aim + (noise(i, spark) - 0.5) * 60), H - 4 - Math.round(noise(i + 9, spark) * 22), 2, 2);
  }
}

export interface FinalBossView {
  // Draws him at (x, y): the picture of his stage, a glitch when the stage changes, a blink, and glowing eyes at the end.
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, seconds: number, hpShare: number, struck: boolean): void;
  // Draws what goes over the whole screen: the lasers from his eyes, and the Claude Code mascot.
  drawOver(ctx: CanvasRenderingContext2D, seconds: number, fighting: boolean): void;
}

export function createFinalBossView(): FinalBossView {
  let sheets: readonly Sheets[] | null = null;
  let stage: Stage = 0;
  let earlier: Stage = 0;
  let changedAt = Number.NEGATIVE_INFINITY;
  let spot = { x: 0, y: 0 };
  let moves: Partial<Record<Move, HTMLImageElement>> | null = null;
  let hitAt = Number.NEGATIVE_INFINITY;
  let wasStruck = false;

  const ready = (): readonly Sheets[] | null => {
    if (typeof document === 'undefined') return null;
    sheets ??= [0, 1, 2].map((at) => {
      const sprite = stageSprite(at);
      return { sprite, normal: sheetOf(sprite, null), white: sheetOf(sprite, C['text-strong']) };
    });
    return sheets;
  };

  return {
    draw(ctx, x, y, seconds, hpShare, struck) {
      const all = ready();
      moves ??= loadMoves();
      const next = stageOf(hpShare);
      if (next !== stage) {
        if (next > stage && seconds > 0) playSfx('boss-glitch');
        earlier = stage;
        changedAt = next > stage ? seconds : Number.NEGATIVE_INFINITY;
        stage = next;
      }
      spot = { x, y };
      const now = all?.[stage];
      const before = all?.[earlier];
      if (!now || !before) return;
      const size = now.sprite.w;
      const since = seconds - changedAt;
      if (since < GLITCH_S) {
        const done = since / GLITCH_S;
        const tick = Math.floor(seconds * 24);
        for (let row = 0; row < size; row += 2) {
          const sheet = noise(row + 3, tick) > 0.93 ? now.white : noise(row, tick) < done ? now.normal : before.normal;
          const slip = Math.round((noise(row + 7, tick) - 0.5) * 18 * (1.2 - Math.abs(done - 0.5) * 2));
          ctx.drawImage(sheet, 0, row, size, 2, x + slip, y + row, size, 2);
        }
        return;
      }
      if (struck && !wasStruck) hitAt = seconds;
      wasStruck = struck;
      const pose = stage === 2 ? machineFrame(seconds, since, seconds - hitAt) : null;
      const sheet = pose ? moves[pose.move] : undefined;
      if (pose && sheet) ctx.drawImage(sheet, pose.frame * size, 0, size, size, x, y, size, size);
      else ctx.drawImage(struck ? now.white : now.normal, x, y);
      const eyes = EYES[stage] ?? [];
      if (!sheet && seconds % BLINK.every < BLINK.shut) {
        for (const [ex, ey, ew, eh] of eyes) {
          ctx.fillStyle = now.sprite.px[(ey - 2) * size + ex + Math.floor(ew / 2)] ?? C.ink;
          ctx.fillRect(x + ex, y + ey, ew, eh);
          ctx.fillStyle = C.ink;
          ctx.fillRect(x + ex, y + ey + eh - 1, ew, 1);
        }
      }
      if (stage === 2 && pose?.move !== 'hit') {
        ctx.globalAlpha = 0.25 + 0.2 * Math.sin(seconds * 9);
        ctx.fillStyle = C.damage.light;
        for (const [ex, ey, ew, eh] of eyes) ctx.fillRect(x + ex - 2, y + ey - 2, ew + 4, eh + 4);
        ctx.globalAlpha = 1;
      }
    },
    drawOver(ctx, seconds, fighting) {
      const since = seconds - changedAt;
      const at = fighting && since >= GLITCH_S ? laserAt(stage, since) : null;
      playLaserCues(at, fighting ? laserAt(stage, since + 0.5) : null);
      if (at !== null) drawLasers(ctx, stage === 1 ? (EYES[1] ?? []).slice(1) : (EYES[2] ?? []), spot.x, spot.y, at);
      drawCritter(ctx, seconds);
    },
  };
}

// The Claude Code mascot, as it is drawn in the terminal: each character of that art is two pixels wide here.
const CRITTER = ((): Sprite => {
  const art = [
    '...111111111111...',
    '...11e111111e11...',
    '.1111111111111111.',
    '...111111111111...',
    '....1.1....1.1....',
  ];
  const p = new Pen(18, 10);
  art.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== '.') p.box(x, y * 2, 1, 2, cell === 'e' ? C.ink : C.warning.deep);
    });
  });
  return p.done();
})();
let critterSheet: HTMLCanvasElement | null = null;

// The mascot shows up now and then: it slides in from an edge, looks on for a moment, and leaves.
export function drawCritter(ctx: CanvasRenderingContext2D, seconds: number): void {
  const at = seconds % CRITTER_VISIT.every;
  if (at > CRITTER_VISIT.stay || typeof document === 'undefined') return;
  critterSheet ??= sheetOf(CRITTER, null);
  const visit = Math.floor(seconds / CRITTER_VISIT.every);
  const w = CRITTER.w * CRITTER_VISIT.scale;
  const h = CRITTER.h * CRITTER_VISIT.scale;
  const slide = Math.min(1, at / CRITTER_VISIT.slide, (CRITTER_VISIT.stay - at) / CRITTER_VISIT.slide);
  const ease = slide * slide * (3 - 2 * slide);
  const edge = Math.floor(noise(visit, 4) * 3);
  const along = noise(visit, 5);
  const bob = Math.round(Math.sin(seconds * 9) * 1.5);
  const side = Math.round(50 + along * (H - 100 - h)) + bob;
  if (edge === 0)
    ctx.drawImage(critterSheet, Math.round(20 + along * (W - 40 - w)), Math.round(H - (h + 4) * ease) + bob, w, h);
  else if (edge === 1) ctx.drawImage(critterSheet, Math.round(-w + (w + 6) * ease), side, w, h);
  else ctx.drawImage(critterSheet, Math.round(W - (w + 6) * ease), side, w, h);
}

// The player lost to him: honey runs down the screen from the top and covers the game, like the death screen of an old arcade game.
export function drawGameOver(ctx: CanvasRenderingContext2D, seconds: number): void {
  const wide = W / HONEY.columns;
  for (let i = 0; i < HONEY.columns; i++) {
    const speed = 0.22 + noise(i, 5) * 0.3;
    const drop = Math.round(Math.min(H + 20, Math.max(0, seconds - noise(i, 6) * 1.6) * speed * 110));
    if (drop <= 0) continue;
    const x = Math.round(i * wide);
    const w = Math.ceil(wide) + 1;
    ctx.fillStyle = C.currency.deep;
    ctx.fillRect(x, 0, w, drop);
    ctx.fillStyle = C.currency.base;
    ctx.fillRect(x, 0, w - 2, drop - 3);
    ctx.fillStyle = C.currency.light;
    ctx.fillRect(x + 2, 0, 2, Math.max(0, drop - 10));
    ctx.fillStyle = C.currency.base;
    for (let row = 0; row < 6; row++) {
      const half = Math.round((w / 2) * Math.sqrt(1 - (row / 6) ** 2));
      ctx.fillRect(x + Math.floor(w / 2) - half, drop + row - 3, half * 2, 1);
    }
  }
  if (seconds < HONEY.text) return;
  const text = 'GAME OVER';
  const size = 5;
  const textW = textWidth(text) * size;
  ctx.fillStyle = C.currency.deep;
  ctx.fillRect((W - textW) / 2 - 14, 118, textW + 28, 104);
  ctx.fillStyle = C.currency.base;
  ctx.fillRect((W - textW) / 2 - 12, 120, textW + 24, 100);
  drawText(ctx, text, (W - textW) / 2, 134, C.ink, size, C.currency.deep);
  if (Math.floor(seconds * 2) % 2 === 0) drawTextCentered(ctx, 'HSIAWEN HULL WINS', W / 2, 196, C.ink, 2);
}

export function gameOverDone(seconds: number): boolean {
  return seconds >= HONEY.done;
}
