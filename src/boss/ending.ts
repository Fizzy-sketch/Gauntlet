// The win screen at the end of a run: the player beat the boss, and it does not feel like winning. The city burns
// behind falling green code, and the screen counts what it cost (docs/VENDORS.md, Win screen). Owner: Tony.
// Ported from the sketch of Cameron (aqua) in docs/design/enemy-sketch.
import tokens from '../../design/tokens.json';
import { playSfx } from '../audio';
import { drawCard } from '../cards/card-art';
import { P } from '../cards/palette';
import { drawText, drawTextCentered, textWidth } from '../cards/pixel-font';
import { TROPHY } from '../cards/trophy';
import type { PointerInput, Screen } from '../ui';
import { noise } from './final-boss';

const C = tokens.colors;
const W = tokens.grid.width;
const H = tokens.grid.height;
// The words are typed by this time; a click before it skips to the end, and a click after it leaves.
const ALL_SAID = 21;

const WIN_LOOP = 26;
const COST = [
  'POWER GRID ........ OFFLINE',
  'HOSPITAL RECORDS .. LEAKED',
  'PAYROLL ........... ENCRYPTED',
  'HOLIDAY PARTY ..... CANCELLED',
] as const;
const RAIN = '01ABCDEF0123456789XZ';
const WINDOW_STEP = 7;
const RAIN_COLUMN = 8;
const RAIN_ROW = 9;
const RAIN_TAIL = 13;
const PANEL_PAD = 12;
const TROPHY_AT = { x: 528, y: 132 } as const;

function mixWinColor(from: string, to: string, amount: number): string {
  const channel = (color: string, offset: number) => Number.parseInt(color.slice(offset, offset + 2), 16);
  const blend = (offset: number) => Math.round(channel(from, offset) * (1 - amount) + channel(to, offset) * amount);
  return `rgb(${blend(1)}, ${blend(3)}, ${blend(5)})`;
}

function drawSkyline(
  ctx: CanvasRenderingContext2D,
  t: number,
  ground: number,
  seed: number,
  tall: number,
  color: string,
  lit: number,
  warm = false,
): void {
  let x = -6;
  for (let i = 0; x < W; i++) {
    const wide = 18 + Math.floor(noise(i, seed) * 18);
    const high = 30 + Math.floor(noise(i, seed + 1) * tall);
    const roof = ground - high;
    const style = Math.floor(noise(i, seed + 2) * 4);
    ctx.fillStyle = color;
    ctx.fillRect(x, roof + 5, wide, high - 5);
    if (style === 0) {
      ctx.fillRect(x + 2, roof, wide - 4, 5);
      ctx.fillRect(x + 4, roof - 5, wide - 8, 5);
    } else if (style === 1) {
      ctx.fillRect(x, roof + 2, wide, 3);
      ctx.fillRect(x + 3, roof, wide - 6, 2);
      ctx.fillRect(x + Math.floor(wide / 2), roof - 12, 2, 12);
      ctx.fillRect(x + Math.floor(wide / 2) - 2, roof - 12, 6, 1);
    } else if (style === 2) {
      ctx.fillRect(x, roof, wide, 5);
      ctx.fillRect(x + 2, roof - 3, 3, 3);
      ctx.fillRect(x + wide - 5, roof - 6, 3, 6);
    } else {
      ctx.fillRect(x, roof + 2, Math.floor(wide * 0.4), 3);
      ctx.fillRect(x + Math.floor(wide * 0.4), roof + 4, 5, 1);
      ctx.fillRect(x + wide - 8, roof, 8, 5);
      ctx.fillRect(x + wide - 5, roof - 3, 3, 3);
    }
    if (warm) {
      for (let row = Math.max(roof + 5, ground - 48); row < ground; row += 2) {
        const heat = (row - (ground - 48)) / 48;
        ctx.fillStyle = mixWinColor(color, heat < 0.65 ? C.damage.deep : C.warning.base, 0.2 + heat * 0.38);
        ctx.fillRect(x, row, wide, 2);
      }
    }
    for (let wy = roof + 11; wy < ground - 4; wy += WINDOW_STEP) {
      for (let wx = x + 4; wx < x + wide - 3; wx += WINDOW_STEP) {
        const key = wx * 7 + wy * 13;
        const dies = noise(key, seed + 3) * WIN_LOOP;
        if (noise(key, seed + 4) < lit && t < dies) {
          ctx.fillStyle = noise(key, Math.floor(t * 6)) > 0.06 ? C.currency.base : C.warning.base;
          ctx.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += wide + 1;
  }
}

function drawFireHalo(ctx: CanvasRenderingContext2D, t: number, x: number, base: number, size: number): void {
  const pulse = 1 + 0.08 * Math.sin(t * 7 + x);
  for (const [reach, alpha] of [
    [2.5, 0.1],
    [1.8, 0.16],
    [1.15, 0.24],
  ] as const) {
    const radius = Math.round(size * reach * pulse);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = reach > 2 ? C.damage.base : reach > 1.5 ? C.warning.base : C.currency.base;
    for (let row = -radius; row <= radius; row += 3) {
      const half = Math.round(Math.sqrt(radius * radius - row * row));
      ctx.fillRect(x - half, base - size + row, half * 2, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFire(ctx: CanvasRenderingContext2D, t: number, x: number, base: number, size: number): void {
  const flameHeight = size * 2;
  const slice = 3;
  const flicker = Math.floor(t * 9);
  for (let tongue = -1; tongue <= 1; tongue++) {
    const height = Math.round(flameHeight * (tongue === 0 ? 1 : 0.57 + noise(x + tongue, flicker) * 0.22));
    const center = x + tongue * Math.round(size * 0.35);
    for (let rise = 0; rise < height; rise += slice) {
      const taper = 1 - rise / height;
      const sway = Math.round(Math.sin(t * 7 + rise * 0.25 + tongue * 2) * (1 + rise / 12));
      const width = Math.max(1, Math.round(size * (tongue === 0 ? 0.52 : 0.3) * taper));
      const px = Math.round(center + sway);
      const py = base - rise - slice;
      ctx.fillStyle = C.damage.base;
      ctx.fillRect(px - width, py, width * 2, slice);
      if (taper > 0.22 && width > 2) {
        ctx.fillStyle = C.warning.base;
        ctx.fillRect(px - width + 2, py, (width - 2) * 2, slice);
      }
      if (taper > 0.58 && width > 5) {
        ctx.fillStyle = C.warning.light;
        ctx.fillRect(px - Math.floor(width / 3), py, Math.floor(width / 3) * 2, slice);
      }
    }
  }
  for (let spark = 0; spark < 3; spark++) {
    const rise = (t * (10 + spark * 3) + noise(spark, x) * flameHeight) % flameHeight;
    ctx.fillStyle = spark === 0 ? C.warning.light : C.damage.base;
    ctx.fillRect(Math.round(x + (noise(spark, Math.floor(t * 6)) - 0.5) * size), Math.round(base - rise), 2, 2);
  }
}

function drawCodeRain(ctx: CanvasRenderingContext2D, t: number): void {
  for (let col = 0; col * RAIN_COLUMN < W; col++) {
    const speed = 7 + noise(col, 11) * 11;
    const head = Math.floor(t * speed + noise(col, 12) * 60) % 54;
    for (let k = 0; k < RAIN_TAIL; k++) {
      const row = head - k;
      if (row < 0 || row * RAIN_ROW > H) continue;
      const glyph = RAIN[Math.floor(noise(col * 31 + row, Math.floor(t * 5 + col)) * RAIN.length)] ?? '0';
      drawText(ctx, glyph, col * RAIN_COLUMN, row * RAIN_ROW, k === 0 ? C['text-strong'] : k < 4 ? P.lime : P.green);
    }
  }
}

function drawWin(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, W, H);
  const pulse = 0.025 * Math.sin(t * 2);
  for (let y = 48; y < H; y++) {
    const color =
      y < 150
        ? mixWinColor(P.void, C.damage.deep, Math.min(1, (y - 48) / 102 + pulse))
        : y < 270
          ? mixWinColor(C.damage.deep, C.warning.base, Math.min(1, (y - 150) / 120 + pulse))
          : mixWinColor(C.warning.base, C.currency.base, Math.min(1, (y - 270) / 70 + pulse));
    ctx.fillStyle = color;
    ctx.fillRect(0, y, W, 1);
  }
  const far = [
    [60, 210, 22],
    [150, 250, 16],
    [215, 172, 28],
    [330, 226, 20],
    [455, 186, 30],
    [540, 248, 16],
    [590, 216, 24],
  ] as const;
  drawSkyline(ctx, t, 300, 40, 150, P.dusk, 0.45, true);
  for (const [x, base, size] of far) drawFireHalo(ctx, t, x, base, size);
  for (const [x, base, size] of far) drawFire(ctx, t, x, base, size);
  const near = [
    [110, 20],
    [290, 26],
    [410, 18],
    [530, 24],
  ] as const;
  drawSkyline(ctx, t, H, 70, 95, P.void, 0.18);
  for (const [x, size] of near) drawFireHalo(ctx, t + 3, x, H - 34, size);
  for (const [x, size] of near) drawFire(ctx, t + 3, x, H - 34, size);
  for (let i = 0; i < 70; i++) {
    const life = (t * (0.05 + noise(i, 21) * 0.09) + noise(i, 22)) % 1;
    ctx.fillStyle = i % 3 ? C.warning.base : C.currency.base;
    ctx.fillRect(Math.round(noise(i, 23) * W + Math.sin(t + i) * 10), Math.round(H - life * H), 2, 2);
  }
  drawCodeRain(ctx, t);

  const plate = (y: number, tall: number, contentWidth: number) => {
    const wide = Math.min(W - 16, Math.max(400, Math.ceil(contentWidth) + PANEL_PAD * 2));
    const left = Math.floor((W - wide) / 2);
    ctx.fillStyle = P.void;
    ctx.fillRect(left, y, wide, tall);
    ctx.fillStyle = P.green;
    ctx.fillRect(left, y, 2, tall);
    ctx.fillRect(left + wide - 2, y, 2, tall);
  };
  const typed = (text: string, from: number, rate = 22) => text.slice(0, Math.max(0, Math.floor((t - from) * rate)));
  if (t > 1.5 && t < 5) {
    plate(140, 30, textWidth('SECURITY CENTER DOWN', 2));
    drawTextCentered(ctx, typed('SECURITY CENTER DOWN', 1.5), W / 2, 144, P.lime, 2);
    drawTextCentered(ctx, typed('ACCESS GRANTED', 2.8), W / 2, 158, P.green);
  }
  if (t >= 5) {
    const sour = t > 9;
    const tick = Math.floor(t * 12);
    const slip = sour && noise(tick, 31) > 0.8 ? Math.round((noise(tick, 32) - 0.5) * 12) : 0;
    plate(28, 60, textWidth('YOU WIN', 6) + 12);
    drawTextCentered(
      ctx,
      'YOU WIN',
      W / 2 + slip,
      38,
      sour ? C.damage.base : P.lime,
      6,
      sour ? C.damage.deep : P.forest,
    );
  }
  if (t >= 9) {
    plate(90, 30, textWidth('BUT AT WHAT COST?', 3));
    drawTextCentered(ctx, typed('BUT AT WHAT COST?', 9, 14), W / 2, 96, C.warning.light, 3);
  }
  if (t >= 12) {
    const costWidth = Math.max(...COST.map((line) => textWidth(line, 2)));
    const left = Math.floor((W - costWidth) / 2);
    plate(122, 14 + COST.length * 18, costWidth);
    COST.forEach((line, i) => {
      const shown = typed(line, 12 + i * 1.3, 30);
      const split = line.lastIndexOf(' ') + 1;
      drawText(ctx, shown.slice(0, split), left, 130 + i * 18, P.mist, 2);
      if (shown.length > split) {
        drawText(
          ctx,
          shown.slice(split),
          left + textWidth(line.slice(0, split), 2) + 2,
          130 + i * 18,
          C.damage.base,
          2,
        );
      }
    });
  }
  if (t >= 18.5) {
    plate(
      210,
      50,
      Math.max(textWidth('THREAT ACTORS NEVER REALLY WIN.', 2), textWidth('WAKE UP AND GO PATCH SOMETHING', 2)),
    );
    drawTextCentered(ctx, typed('THREAT ACTORS NEVER REALLY WIN.', 18.5), W / 2, 218, C['text-strong'], 2);
    if (t > 20.5 && Math.floor(t * 2) % 2 === 0) {
      drawTextCentered(ctx, 'WAKE UP AND GO PATCH SOMETHING', W / 2, 240, P.lime, 2);
    }
  }
}

export interface WinScreenOptions {
  readonly onDone: () => void;
}

export function createWinScreen(options: WinScreenOptions): Screen {
  let start: number | null = null;
  let now = 0;
  const seconds = () => (start === null ? 0 : (now - start) / 1000);
  const next = () => {
    if (seconds() < ALL_SAID) start = now - ALL_SAID * 1000;
    else options.onDone();
  };
  return {
    draw(ctx, timeMs) {
      now = timeMs;
      if (start === null) playSfx('ending-fanfare');
      start ??= timeMs;
      const t = seconds();
      drawWin(ctx, t >= ALL_SAID ? ALL_SAID + (t % 1) : t % WIN_LOOP);
      if (t >= ALL_SAID) {
        ctx.fillStyle = P.void;
        ctx.fillRect(TROPHY_AT.x, TROPHY_AT.y - 15, 100, 11);
        drawTextCentered(ctx, 'TROPHY WON', TROPHY_AT.x + 50, TROPHY_AT.y - 12, P.gold, 1);
        drawCard(ctx, TROPHY, TROPHY_AT.x, TROPHY_AT.y + Math.round(Math.sin(t * 2) * 2), { t: timeMs, foil: true });
      }
      if (t >= ALL_SAID + 1) drawTextCentered(ctx, 'CLICK TO GO ON', W / 2, 290, P.mist, 1);
    },
    pointer(input: PointerInput) {
      if (input.kind === 'up') next();
    },
    key(key) {
      if (key !== 'Enter' && key !== ' ' && key !== 'Escape') return false;
      next();
      return true;
    },
  };
}
