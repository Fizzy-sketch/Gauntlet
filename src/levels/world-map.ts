// The world map screen: the map picture, the path, the 21 stops and the marker (DESIGN.md, Levels and Bosses). Owner: Tony.
// The two bars and the button are the map HUD of Cameron (lead), src/ui/map-hud.ts (DESIGN.md, D-80).
import tokens from '../../design/tokens.json';
import bossFile from '../boss/boss.json';
import {
  type Announcer,
  contains,
  createMapHud,
  drawBanner,
  drawFocusRing,
  drawGroundShadow,
  drawHereMarker,
  drawHereRing,
  drawOutlinedText,
  drawStopKey,
  fillRect,
  GRID_H,
  GRID_W,
  keyBounds,
  lineHeight,
  type MapHudView,
  type PointerInput,
  type Rect,
  reducedMotion,
  type Screen,
  STOP_KEY,
  textWidth,
} from '../ui';
import { ASSETS, drawFrame, frameAt, loadSprite, mapOf, type Sprite } from './assets';
import { bareMap } from './bare-map';
import { createBiomeMap } from './biome-map';
import { LEVELS, runPath, type Stop } from './run';
import { buildTrack } from './track';
import mapFile from './world-map.json';

const C = tokens.colors;
const AREA: Rect = mapFile.area;
const STOPS = runPath();
const TRACK = buildTrack(
  mapFile.path,
  mapFile.stops.map((stop) => stop.point),
);

const DOT_STEP = 8;
const DOT_CLEAR = 9;
const HOVER_LIFT = 2;
const PIN_GAP = 7;
const HIT_GROW = 3;
const RING_GAP = 2;
const PULSE_MS = tokens.motion.base.duration * 2;
const STEP_MS = tokens.motion.settle.duration + tokens.motion.base.duration;
const LEVEL_MS = tokens.motion.dramatic.duration;
// No token holds a banner time yet. Half of the longest intro is long enough to read a level name.
const BANNER_MS = tokens.timing['intro-max'] / 2;
const HIDDEN_NAME = 'UNIDENTIFIED';
const GLITCH = '#%&$@?!<>/=+*';
const GLITCH_SHARE = 45;
const BOSS_NAME_AT = { x: 512, y: 85 };
// A stop that is still locked is partly transparent. A won stop is solid, so the way behind the player shows (D-76).
const LOCKED_STOP = 0.5;
// The world boss has no key: it is the CCC tower of the city picture, which glows while it is highlighted.
const BOSS = LEVELS.map((level) => mapOf(level.biome)?.boss).find((boss) => boss !== undefined);
const BOSS_GLOW = ASSETS.find((asset) => asset.id === BOSS?.asset);
const GLOW_MS = tokens.motion.base.duration;

export interface WorldMapOptions {
  readonly announcer: Announcer;
  readonly position: () => number;
  readonly onEnter: (stop: Stop, index: number) => void;
  // For the developers: a stop past the next fight can be selected and entered, and the B key shows the map bare
  // (bare-map.ts). Without it the player selects the next fight or a won stop, to fight it again (D-101).
  readonly unlocked?: boolean;
  readonly onNewRun: () => void;
  // What the top bar of the HUD shows and opens.
  readonly cookies: () => number;
  readonly onDeck: () => void;
  readonly onMenu: () => void;
  // The shop on the map. With it the keyboard focus has a stop between the battles and the Enter key.
  readonly onShop?: () => void;
}

export interface WorldMap extends Screen {
  arrive(from: number): void;
  shopFocused(): boolean;
  // Where a stop is on the screen, for the wipe into its fight.
  spot(index: number): { readonly x: number; readonly y: number };
}

type State = 'locked' | 'current' | 'cleared';
// What the keyboard focus is on. Up and Down go through the rows; Left and Right stay in a row (D-99).
type Focus = 'deck' | 'menu' | 'stops' | 'shop' | 'enter';

const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const levelName = (stop: Stop): string =>
  (stop.level === null ? bossFile.boss.place : (LEVELS[stop.level - 1]?.name ?? '')).toUpperCase();

export function createWorldMap(options: WorldMapOptions): WorldMap {
  let still = reducedMotion();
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
  const reach = (): number => (options.unlocked ? last : here());
  const newRun = (): boolean => done() && selected === last;
  let selected = here();
  let furthest = here();
  let hovered = -1;
  let keyboard = false;
  let focus: Focus = 'stops';
  let travel: { from: number; to: number; start: number | null; ms: number } | null = null;
  let banner: { text: string; until: number | null } | null = null;

  const hud = createMapHud({
    cookies: options.cookies,
    onDeck: options.onDeck,
    onMenu: options.onMenu,
    onEnter: act,
  });
  const stateOf = (index: number): State =>
    index < options.position() ? 'cleared' : index === options.position() ? 'current' : 'locked';
  const pointOf = (index: number) => TRACK.at(TRACK.stops[index] ?? 0);
  const liftOf = (index: number): number => Math.round(pointOf(index).y) - boxOf(index).y;

  function boxOf(index: number, lift = 0): Rect {
    const kind = STOPS[index]?.kind ?? 'battle';
    const point = pointOf(index);
    if (kind !== 'boss') {
      const { w: keyW, h: keyH } = STOP_KEY[kind];
      const left = Math.round(point.x) - Math.floor(keyW / 2);
      return { x: left, y: Math.round(point.y) - Math.floor(keyH / 2) - lift, w: keyW, h: keyH };
    }
    const [x = 0, y = 0] = BOSS?.at ?? [];
    const [anchorX = 0, anchorY = 0] = BOSS_GLOW?.anchor ?? [];
    return { x: x - anchorX, y: y - anchorY, w: BOSS_GLOW?.frameW ?? 0, h: BOSS_GLOW?.frameH ?? 0 };
  }

  // The tower, and the ground before its door where the path ends.
  function hitOf(index: number): Rect {
    const box = boxOf(index);
    const foot = Math.round(pointOf(index).y) + 1 - box.y;
    const h = STOPS[index]?.kind === 'boss' ? Math.max(box.h, foot) : box.h;
    return { x: box.x - HIT_GROW, y: box.y - HIT_GROW, w: box.w + HIT_GROW * 2, h: h + HIT_GROW * 2 };
  }

  const glowing = (): boolean =>
    !bareMap.on &&
    (hovered === last || (selected === last && ((keyboard && focus === 'stops') || selected !== here())));
  let glowSince: number | null = null;

  function glowAt(timeMs: number): number {
    if (!glowing()) {
      glowSince = null;
      return 0;
    }
    glowSince ??= timeMs;
    return still ? 1 : Math.min(1, (timeMs - glowSince) / GLOW_MS);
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
    if (newRun()) return 'Start a new run';
    return { battle: 'Enter battle', 'mini-boss': 'Fight mini boss', boss: 'Fight world boss' }[
      STOPS[selected]?.kind ?? 'battle'
    ];
  }

  function act(): void {
    if (travel) {
      travel = null;
      return;
    }
    banner = null;
    if (newRun()) {
      options.onNewRun();
      selected = here();
      return;
    }
    const stop = STOPS[selected];
    if (stop) options.onEnter(stop, selected);
  }

  function select(index: number): void {
    selected = Math.max(0, Math.min(reach(), index));
    say(selected);
  }

  function focusOn(next: Focus): void {
    focus = next;
    if (next === 'stops') say(selected);
    else options.announcer.say({ deck: 'Deck.', menu: 'Menu.', shop: 'Shop.', enter: `${buttonLabel()}.` }[next]);
  }

  function moveRow(by: number): void {
    const rows: Focus[] = options.onShop ? ['deck', 'stops', 'shop', 'enter'] : ['deck', 'stops', 'enter'];
    const next = rows[(focus === 'menu' ? 0 : rows.indexOf(focus)) + by];
    if (next) focusOn(next);
  }

  function moveInRow(by: number): void {
    if (focus === 'deck' || focus === 'menu') {
      focusOn(by > 0 ? 'menu' : 'deck');
      return;
    }
    if (focus === 'shop') focus = 'stops';
    select(selected + by);
  }

  function use(): void {
    if (focus === 'deck') options.onDeck();
    else if (focus === 'menu') options.onMenu();
    else if (focus === 'shop' && options.onShop) options.onShop();
    else act();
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
      const state = stateOf(index);
      const box = boxOf(index, index === hovered ? HOVER_LIFT : 0);
      const rest = boxOf(index);
      const quiet = state === 'locked' && index !== hovered && index !== selected;
      ctx.globalAlpha = quiet ? LOCKED_STOP : 1;
      if (stop.kind !== 'boss') {
        drawGroundShadow(ctx, keyBounds(rest));
        drawStopKey(ctx, box, stop.kind, state, String(stop.battle));
      }
      if (state === 'current' && !travel && stop.kind !== 'boss') {
        const pulse = still ? 0 : Math.floor(timeMs / PULSE_MS) % 2;
        drawHereRing(ctx, keyBounds(box), RING_GAP + pulse);
      }
      const focused = index === selected && ((keyboard && focus === 'stops') || selected !== here());
      if (focused && stop.kind !== 'boss') drawFocusRing(ctx, box);
      ctx.globalAlpha = 1;
    });
  }

  // The trail and the stops change only on a step of the walk, a hover, a selection, a win and the pulse of the ring.
  // They are drawn to a layer of their own when one of these changes, and the layer is copied each frame.
  let layer: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; drawn: string } | null = null;

  function drawOverlay(ctx: CanvasRenderingContext2D, timeMs: number, walked: number): void {
    const scale = Math.abs(ctx.getTransform().a) || 1;
    if (!layer) {
      const canvas = document.createElement('canvas');
      const own = canvas.getContext('2d');
      if (!own) throw new Error('2D canvas unavailable');
      layer = { canvas, ctx: own, drawn: '' };
    }
    const pulse = still ? 0 : Math.floor(timeMs / PULSE_MS) % 2;
    const state = [
      scale,
      options.position(),
      hovered,
      selected,
      keyboard && focus === 'stops',
      travel !== null,
      pulse,
      Math.floor(walked / DOT_STEP),
    ].join();
    if (state !== layer.drawn) {
      layer.drawn = state;
      layer.canvas.width = GRID_W * scale;
      layer.canvas.height = GRID_H * scale;
      layer.ctx.setTransform(scale, 0, 0, scale, 0, 0);
      layer.ctx.imageSmoothingEnabled = false;
      drawTrail(layer.ctx, walked);
      drawStops(layer.ctx, timeMs);
    }
    ctx.drawImage(layer.canvas, 0, 0, GRID_W, GRID_H);
  }

  function drawBossName(ctx: CanvasRenderingContext2D, timeMs: number): void {
    if (options.position() >= last) {
      const name = bossFile.boss.name.toUpperCase();
      drawOutlinedText(ctx, name, BOSS_NAME_AT.x, BOSS_NAME_AT.y, 'body', C['text-strong'], 'center');
      return;
    }
    const step = textWidth('0', 'body');
    let x = BOSS_NAME_AT.x - Math.round((step * HIDDEN_NAME.length) / 2);
    for (const [i, letter] of [...HIDDEN_NAME].entries()) {
      const roll = Math.imul(Math.floor((timeMs + i * 131) / tokens.motion.settle.duration) + i * 7, 2654435761) >>> 0;
      const shown = still ? '?' : roll % 100 < GLITCH_SHARE ? (GLITCH[roll % GLITCH.length] ?? '?') : letter;
      drawOutlinedText(ctx, shown, x, BOSS_NAME_AT.y, 'body', C['text-strong']);
      x += step;
    }
  }

  // The name of a battle is on the plate under the map. A battle that Tony has not named yet shows its number.
  function titleOf(index: number): string {
    const stop = STOPS[index];
    if (!stop) return '';
    if (stop.kind === 'boss') return options.position() >= last ? bossFile.boss.name.toUpperCase() : 'WORLD BOSS';
    if (!stop.placeholder) return stop.name.toUpperCase();
    return stop.kind === 'mini-boss' ? 'MINI BOSS' : `BATTLE ${stop.battle}`;
  }

  function hudView(): MapHudView {
    const stop = STOPS[here()];
    return {
      level: stop ? levelName(stop) : '',
      title: titleOf(selected),
      pips: STOPS.map((entry, index) => ({
        kind: entry.kind,
        state: stateOf(index),
        field: entry.field,
        first: entry.battle === 1 || entry.kind === 'boss',
      })),
      selected,
      enter: buttonLabel(),
      focus: keyboard && focus !== 'stops' && focus !== 'shop' ? focus : null,
    };
  }

  function drawPin(ctx: CanvasRenderingContext2D, timeMs: number, at: { x: number; y: number }, top: number): void {
    const bob = still || travel ? 0 : Math.sin((timeMs / 1000) * tokens.idle['bob-hz'] * Math.PI * 2) * tokens.idle.bob;
    drawHereMarker(ctx, at.x, top - PIN_GAP + bob);
  }

  return {
    spot(index) {
      const point = pointOf(index);
      return { x: Math.round(point.x), y: Math.round(point.y) };
    },

    arrive(from) {
      const to = here();
      selected = to;
      keyboard = false;
      focus = 'stops';
      const entering = STOPS[to];
      const far = entering?.level !== STOPS[from]?.level;
      const changes = far && to > furthest;
      furthest = to;
      banner = null;
      if (done()) banner = { text: 'Run complete', until: null };
      else if (entering && changes)
        banner = {
          text: entering.level === null ? levelName(entering) : `Level ${entering.level}: ${levelName(entering)}`,
          until: null,
        };
      travel =
        reducedMotion() || from === to || done() ? null : { from, to, start: null, ms: far ? LEVEL_MS : STEP_MS };
      say(selected);
    },

    shopFocused: () => keyboard && focus === 'shop',

    draw(ctx, timeMs) {
      still = reducedMotion();
      if (still) travel = null;
      const backdrop = sprites.get('world-map-sketch');
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, C.ink);
      if (backdrop) drawFrame(ctx, backdrop, still ? 0 : frameAt(backdrop.asset, timeMs), 0, 0);
      const glow = glowAt(timeMs);
      for (const { map } of drawn) map.draw(ctx, still ? 0 : timeMs, glow);
      if (bareMap.on) {
        hud.draw(ctx, hudView());
        return;
      }
      // All the text of the map is one layer above every picture, so no picture cuts a word (DESIGN.md, Levels, D-48).
      for (const { file, map } of drawn) {
        if (!map.ready) continue;
        for (const word of file.words ?? []) {
          const [x = 0, y = 0] = word.at;
          drawOutlinedText(ctx, word.text, x, y, 'label', C['text-muted'], 'center');
        }
      }
      for (const { level, text, at } of mapFile.names) {
        const [x = 0, y = 0] =
          (level === undefined ? undefined : mapOf(LEVELS[level - 1]?.biome ?? '')?.label.at) ?? at;
        if (level === undefined) {
          drawOutlinedText(ctx, text ?? '', x, y, 'body', C['text-strong'], 'center');
          continue;
        }
        drawOutlinedText(ctx, `LEVEL ${level}`, x, y, 'body', C['text-muted'], 'center');
        const title = (LEVELS[level - 1]?.name ?? '').toUpperCase();
        drawOutlinedText(ctx, title, x, y + lineHeight('body') - 2, 'body', C['text-strong'], 'center');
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

      drawOverlay(ctx, timeMs, walked);
      drawBossName(ctx, timeMs);
      drawPin(ctx, timeMs, at, at.y - lift);
      hud.draw(ctx, hudView());
      if (banner) {
        banner.until ??= timeMs + BANNER_MS;
        if (timeMs > banner.until) banner = null;
        else drawBanner(ctx, AREA, banner.text);
      }
    },

    pointer(input: PointerInput) {
      const onHud = hud.pointer(input);
      if (input.kind === 'leave' || onHud) {
        hovered = -1;
        return;
      }
      hovered = STOPS.findIndex((_, index) => contains(hitOf(index), input.x, input.y));
      if (hovered > reach()) hovered = -1;
      if (input.kind === 'down') {
        keyboard = false;
        focus = 'stops';
        banner = null;
        if (hovered >= 0) select(hovered);
      }
    },

    key(key) {
      if (key === 'ArrowLeft' || key === 'ArrowRight') moveInRow(key === 'ArrowRight' ? 1 : -1);
      else if (key === 'ArrowUp' || key === 'ArrowDown') moveRow(key === 'ArrowDown' ? 1 : -1);
      else if (key === 'Home') {
        focus = 'stops';
        select(here());
      } else if (key === 'Enter' || key === ' ') use();
      else if (key.toLowerCase() === 'd') options.onDeck();
      else if (key === 'Escape' || key.toLowerCase() === 'p') options.onMenu();
      else if (options.unlocked && key.toLowerCase() === 'b') {
        const bare = bareMap.toggle();
        options.announcer.say(bare ? 'Bare map: the names, the path and the stops are hidden.' : 'The map shows all.');
      } else return false;
      keyboard = true;
      return true;
    },
  };
}
