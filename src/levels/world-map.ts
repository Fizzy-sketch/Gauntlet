// The world map screen: the map picture, the path, the 21 stops and the marker (DESIGN.md, Levels and Bosses). Owner: Tony.
// The two bars and the button are stand-in UI made from the shared pieces of Cameron (lead). The layout of the map HUD is his.
import tokens from '../../design/tokens.json';
import bossFile from '../boss/boss.json';
import {
  type Announcer,
  BUTTON_H,
  contains,
  drawBanner,
  drawButton,
  drawFocusRing,
  drawShadowText,
  drawText,
  fillRect,
  GRID_H,
  GRID_W,
  lineHeight,
  type PointerInput,
  type Rect,
  type Screen,
  textWidth,
} from '../ui';
import { ASSETS, drawFrame, frameAt, loadSprite, mapOf, type Sprite } from './assets';
import { bareMap } from './bare-map';
import { createBiomeMap } from './biome-map';
import { LEVELS, runPath, type Stop } from './run';
import { buildTrack } from './track';
import mapFile from './world-map.json';

const C = tokens.colors;
const S = tokens.spacing;
const AREA: Rect = mapFile.area;
const STOPS = runPath();
const TRACK = buildTrack(
  mapFile.path,
  mapFile.stops.map((stop) => stop.point),
);

const DOT_STEP = 8;
const DOT_CLEAR = 9;
const HOVER_LIFT = 2;
const PIN_GAP = 2;
const HIT_GROW = 3;
const STATE_FRAME = { locked: 0, current: 1, cleared: 2 };
const PULSE_MS = tokens.motion.base.duration * 2;
const STEP_MS = tokens.motion.settle.duration + tokens.motion.base.duration;
const LEVEL_MS = tokens.motion.dramatic.duration;
// No token holds a banner time yet. Half of the longest intro is long enough to read a level name.
const BANNER_MS = tokens.timing['intro-max'] / 2;
const HIDDEN_NAME = 'UNIDENTIFIED';
const GLITCH = '#%&$@?!<>/=+*';
const GLITCH_SHARE = 45;
const BOSS_NAME_AT = { x: 590, y: 134 };
const SKETCH_NOTE = 'ROUGH SKETCH';
const BUTTON: Rect = { x: GRID_W - S.md - 152, y: AREA.y + AREA.h + 12, w: 152, h: BUTTON_H };
const DETAILS: Rect = { x: S.md, y: AREA.y + AREA.h + 8, w: BUTTON.x - 2 * S.md, h: 32 };
// A stop that the player is not on and does not point at is faint, so the stand-in markers do not hide the map (Tony).
const QUIET_STOP = 0.35;
const SPRITE_OF: Readonly<Record<Stop['kind'], string>> = {
  battle: 'world-stop-battle',
  'mini-boss': 'world-stop-mini-boss',
  boss: 'world-stop-boss',
};

export interface WorldMapOptions {
  readonly announcer: Announcer;
  readonly position: () => number;
  readonly onEnter: (stop: Stop, index: number) => void;
  // For the developers: the player can enter the stop that is selected, not only the next fight, and the B key
  // shows the map bare (bare-map.ts).
  readonly unlocked?: boolean;
  readonly onNewRun: () => void;
}

export interface WorldMap extends Screen {
  arrive(from: number): void;
}

type State = keyof typeof STATE_FRAME;

const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const levelName = (stop: Stop): string =>
  (stop.level === null ? bossFile.boss.place : (LEVELS[stop.level - 1]?.name ?? '')).toUpperCase();

function shadowed(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  drawText(ctx, text, x, y + 1, 'body', C.ink, align);
  drawText(ctx, text, x, y, 'body', color, align);
}

export function createWorldMap(options: WorldMapOptions): WorldMap {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sprites = new Map<string, Sprite>();
  for (const asset of ASSETS.filter((entry) => entry.biome === 'world')) {
    loadSprite(asset)
      .then((sprite) => sprites.set(asset.id, sprite))
      .catch((error: unknown) => console.warn(String(error)));
  }

  const last = STOPS.length - 1;
  const drawn = LEVELS.flatMap((level) => {
    const file = mapOf(level.biome);
    return file ? [{ file, map: createBiomeMap(level.biome, file) }] : [];
  });
  const here = (): number => Math.min(options.position(), last);
  const done = (): boolean => options.position() > last;
  const target = (): number => (options.unlocked ? selected : here());
  let selected = here();
  let hovered = -1;
  let overButton = false;
  let pressed = false;
  let keyboard = false;
  let travel: { from: number; to: number; start: number | null; ms: number } | null = null;
  let banner: { text: string; until: number | null } | null = null;

  const stateOf = (index: number): State =>
    index < options.position() ? 'cleared' : index === options.position() ? 'current' : 'locked';
  const pointOf = (index: number) => TRACK.at(TRACK.stops[index] ?? 0);
  const liftOf = (index: number): number => Math.round(pointOf(index).y) - boxOf(index).y;

  function boxOf(index: number, lift = 0): Rect {
    const sprite = sprites.get(SPRITE_OF[STOPS[index]?.kind ?? 'battle']);
    const point = pointOf(index);
    const w = sprite?.asset.frameW ?? 0;
    const h = sprite?.asset.frameH ?? 0;
    const [anchorX = 0, anchorY = 0] = sprite?.asset.anchor ?? [];
    return { x: Math.round(point.x) - anchorX, y: Math.round(point.y) - anchorY - lift, w, h };
  }

  function describe(index: number): { head: string; line: string; state: string } {
    const stop = STOPS[index];
    const locked = options.unlocked ? 'OPEN FOR DEVELOPERS' : 'LOCKED';
    const state = { cleared: 'WON', current: 'NEXT FIGHT', locked }[stateOf(index)];
    if (!stop) return { head: '', line: '', state };
    if (stop.level === null) {
      const known = options.position() >= last;
      return {
        head: levelName(stop),
        line: `WORLD BOSS: ${known ? bossFile.boss.name.toUpperCase() : 'NAME HIDDEN'}`,
        state,
      };
    }
    const count = LEVELS[stop.level - 1]?.battles.length ?? 0;
    const what = `BATTLE ${stop.battle} OF ${count}${stop.kind === 'mini-boss' ? ': MINI BOSS' : ''}`;
    return { head: `LEVEL ${stop.level}: ${levelName(stop)}`, line: what, state };
  }

  function say(index: number): void {
    const text = describe(index);
    options.announcer.say(
      `${text.head}. ${text.line}. ${text.state}. ${Math.min(options.position(), STOPS.length)} of ${STOPS.length} fights won.`,
    );
  }

  function buttonLabel(): string {
    if (done()) return 'Start a new run';
    return { battle: 'Enter battle', 'mini-boss': 'Fight mini boss', boss: 'Fight world boss' }[
      STOPS[target()]?.kind ?? 'battle'
    ];
  }

  function act(): void {
    if (travel) {
      travel = null;
      return;
    }
    banner = null;
    if (done()) {
      options.onNewRun();
      selected = here();
      return;
    }
    const stop = STOPS[target()];
    if (stop) options.onEnter(stop, target());
  }

  function select(index: number): void {
    selected = Math.max(0, Math.min(last, index));
    say(selected);
  }

  function drawTrail(ctx: CanvasRenderingContext2D, walked: number): void {
    for (let distance = 0; distance <= TRACK.length; distance += DOT_STEP) {
      if (TRACK.stops.some((stop) => Math.abs(stop - distance) < DOT_CLEAR)) continue;
      const point = TRACK.at(distance);
      const x = Math.round(point.x);
      const y = Math.round(point.y);
      fillRect(ctx, { x: x - 2, y: y - 2, w: 4, h: 4 }, C.ink);
      fillRect(ctx, { x: x - 1, y: y - 1, w: 2, h: 2 }, distance <= walked ? C.paper : C['text-muted']);
    }
  }

  function drawStops(ctx: CanvasRenderingContext2D, timeMs: number): void {
    STOPS.forEach((stop, index) => {
      const sprite = sprites.get(SPRITE_OF[stop.kind]);
      if (!sprite) return;
      const state = stateOf(index);
      const box = boxOf(index, index === hovered ? HOVER_LIFT : 0);
      const rest = boxOf(index);
      const quiet = state !== 'current' && index !== hovered && index !== selected;
      ctx.globalAlpha = quiet ? QUIET_STOP : 1;
      fillRect(ctx, { x: rest.x + 1, y: rest.y + rest.h, w: rest.w - 2, h: tokens.shadow.rest }, C.ink);
      drawFrame(ctx, sprite, STATE_FRAME[state], box.x, box.y);
      if (stop.kind === 'battle' && state !== 'cleared') {
        drawText(
          ctx,
          String(stop.battle),
          box.x + box.w / 2,
          box.y,
          'body',
          state === 'current' ? C.ink : C['text-muted'],
          'center',
        );
      }
      if (state === 'current' && !travel) {
        const grow = HIT_GROW + (still ? 0 : Math.floor(timeMs / PULSE_MS) % 2);
        ctx.strokeStyle = C['text-strong'];
        ctx.lineWidth = 1;
        ctx.strokeRect(box.x - grow + 0.5, box.y - grow + 0.5, box.w + grow * 2 - 1, box.h + grow * 2 - 1);
      }
      if (index === selected && (keyboard || selected !== here())) drawFocusRing(ctx, box);
      ctx.globalAlpha = 1;
    });
  }

  function drawBossName(ctx: CanvasRenderingContext2D, timeMs: number): void {
    if (options.position() >= last) {
      shadowed(ctx, bossFile.boss.name.toUpperCase(), GRID_W - S.md, BOSS_NAME_AT.y, C['text-strong'], 'right');
      return;
    }
    const step = textWidth('0', 'body');
    let x = BOSS_NAME_AT.x - Math.round((step * HIDDEN_NAME.length) / 2);
    for (const [i, letter] of [...HIDDEN_NAME].entries()) {
      const roll = Math.imul(Math.floor((timeMs + i * 131) / tokens.motion.settle.duration) + i * 7, 2654435761) >>> 0;
      const shown = still ? '?' : roll % 100 < GLITCH_SHARE ? (GLITCH[roll % GLITCH.length] ?? '?') : letter;
      shadowed(ctx, shown, x, BOSS_NAME_AT.y, C['text-strong']);
      x += step;
    }
  }

  function drawBars(ctx: CanvasRenderingContext2D): void {
    fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: AREA.y - 2 }, C.surface);
    fillRect(ctx, { x: 0, y: AREA.y - 2, w: GRID_W, h: 2 }, C.ink);
    const top = S.sm;
    drawText(ctx, 'WORLD MAP', S.md, top, 'label', C['text-muted']);
    const stop = STOPS[here()];
    const where = !stop ? '' : stop.level === null ? levelName(stop) : `LEVEL ${stop.level}: ${levelName(stop)}`;
    drawText(ctx, where, S.md + textWidth('WORLD MAP', 'label') + S.lg, top, 'body', C.text);
    const won = `${Math.min(options.position(), STOPS.length)} OF ${STOPS.length} FIGHTS WON`;
    drawText(ctx, won, GRID_W - S.md, top, 'body', C['text-strong'], 'right');

    const base = AREA.y + AREA.h;
    fillRect(ctx, { x: 0, y: base, w: GRID_W, h: 1 }, C.ink);
    fillRect(ctx, { x: 0, y: base + 1, w: GRID_W, h: GRID_H - base - 1 }, C.surface);
    fillRect(ctx, DETAILS, C.ink);
    const text = describe(selected);
    const tone = { WON: C.paper, 'NEXT FIGHT': C.shield.light, LOCKED: C['text-muted'] }[text.state] ?? C.text;
    drawText(ctx, text.head, DETAILS.x + S.md, DETAILS.y + 2, 'body', C['text-strong']);
    drawText(ctx, text.line, DETAILS.x + S.md, DETAILS.y + 16, 'body', C.text);
    drawText(ctx, text.state, DETAILS.x + DETAILS.w - S.md, DETAILS.y + 3, 'label', tone, 'right');
    drawButton(ctx, BUTTON, buttonLabel(), 'primary', pressed ? 'pressed' : 'idle');
    drawText(ctx, 'STAND-IN UI', DETAILS.x + DETAILS.w - S.md, DETAILS.y + 20, 'body', C.line, 'right');
    if (keyboard && selected === here()) drawFocusRing(ctx, BUTTON);
  }

  function drawSketchNote(ctx: CanvasRenderingContext2D): void {
    const plate = {
      x: S.md,
      y: AREA.y + S.sm,
      w: textWidth(SKETCH_NOTE, 'body') + 2 * S.sm,
      h: tokens.typography.body.lineHeight,
    };
    fillRect(ctx, plate, C.ink);
    drawText(ctx, SKETCH_NOTE, plate.x + S.sm, plate.y, 'body', C.paper);
  }

  function drawPin(ctx: CanvasRenderingContext2D, timeMs: number, at: { x: number; y: number }, top: number): void {
    const pin = sprites.get('world-pin');
    if (!pin) return;
    const bob = still || travel ? 0 : Math.sin((timeMs / 1000) * tokens.idle['bob-hz'] * Math.PI * 2) * tokens.idle.bob;
    const [anchorX = 0, anchorY = 0] = pin.asset.anchor;
    drawFrame(ctx, pin, 0, at.x - anchorX, top - PIN_GAP - anchorY + bob);
  }

  return {
    arrive(from) {
      const to = here();
      selected = to;
      keyboard = false;
      const entering = STOPS[to];
      const changes = entering?.level !== STOPS[from]?.level;
      banner = null;
      if (done()) banner = { text: 'Run complete', until: null };
      else if (entering && changes)
        banner = {
          text: entering.level === null ? levelName(entering) : `Level ${entering.level}: ${levelName(entering)}`,
          until: null,
        };
      travel = still || from === to || done() ? null : { from, to, start: null, ms: changes ? LEVEL_MS : STEP_MS };
      say(selected);
    },

    draw(ctx, timeMs) {
      const backdrop = sprites.get('world-map-sketch');
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, C.ink);
      if (backdrop) drawFrame(ctx, backdrop, still ? 0 : frameAt(backdrop.asset, timeMs), 0, 0);
      for (const { map } of drawn) map.draw(ctx, still ? 0 : timeMs);
      if (bareMap.on) {
        drawBars(ctx);
        return;
      }
      // All the text of the map is one layer above every picture, so no picture cuts a word (DESIGN.md, Levels, D-48).
      for (const { file, map } of drawn) {
        if (!map.ready) continue;
        for (const word of file.words ?? []) {
          const [x = 0, y = 0] = word.at;
          drawShadowText(ctx, word.text, x, y, 'label', C['text-muted'], 'center');
        }
      }
      for (const { level, text, at } of mapFile.names) {
        const [x = 0, y = 0] =
          (level === undefined ? undefined : mapOf(LEVELS[level - 1]?.biome ?? '')?.label.at) ?? at;
        if (level === undefined) {
          drawShadowText(ctx, text ?? '', x, y, 'body', C['text-strong'], 'center');
          continue;
        }
        drawShadowText(ctx, `LEVEL ${level}`, x, y, 'body', C['text-muted'], 'center');
        const title = (LEVELS[level - 1]?.name ?? '').toUpperCase();
        drawShadowText(ctx, title, x, y + lineHeight('body') - 2, 'body', C['text-strong'], 'center');
      }

      const current = here();
      let at = pointOf(current);
      let walked = TRACK.stops[current] ?? 0;
      let lift = liftOf(current);
      if (travel) {
        travel.start ??= timeMs;
        const t = Math.min(1, (timeMs - travel.start) / travel.ms);
        const from = TRACK.stops[travel.from] ?? 0;
        walked = from + (walked - from) * ease(t);
        at = TRACK.at(walked);
        lift = liftOf(travel.from) + (lift - liftOf(travel.from)) * ease(t);
        if (t >= 1) travel = null;
      }

      drawTrail(ctx, walked);
      drawStops(ctx, timeMs);
      drawBossName(ctx, timeMs);
      drawPin(ctx, timeMs, at, at.y - lift);
      drawSketchNote(ctx);
      drawBars(ctx);
      if (banner) {
        banner.until ??= timeMs + BANNER_MS;
        if (timeMs > banner.until) banner = null;
        else drawBanner(ctx, AREA, banner.text);
      }
    },

    pointer(input: PointerInput) {
      if (input.kind === 'leave') {
        hovered = -1;
        overButton = false;
        pressed = false;
        return;
      }
      overButton = contains(BUTTON, input.x, input.y);
      hovered = STOPS.findIndex((_, index) => {
        const box = boxOf(index);
        return contains(
          { x: box.x - HIT_GROW, y: box.y - HIT_GROW, w: box.w + HIT_GROW * 2, h: box.h + HIT_GROW * 2 },
          input.x,
          input.y,
        );
      });
      if (input.kind === 'down') {
        keyboard = false;
        banner = null;
        if (overButton) pressed = true;
        else if (hovered >= 0) select(hovered);
      }
      if (input.kind === 'up') {
        const fire = pressed && overButton;
        pressed = false;
        if (fire) act();
      }
    },

    key(key) {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[key];
      if (step !== undefined) select(selected + step);
      else if (key === 'Home') select(here());
      else if (key === 'Enter' || key === ' ') act();
      else if (options.unlocked && key.toLowerCase() === 'b') {
        const bare = bareMap.toggle();
        options.announcer.say(bare ? 'Bare map: the names, the path and the stops are hidden.' : 'The map shows all.');
      } else return false;
      keyboard = true;
      return true;
    },
  };
}
