// A design preview, not the game: three ways to put the things of the player on the world map (the Cookies, the deck,
// the pause menu), to pick one from. Open /src/ui/preview.html?view=map-hud. Owner: Cameron (lead).
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import { type Card, isStatus } from '../combat';
import levelsFile from '../levels/levels.json';
import { buildTrack } from '../levels/track';
import mapFile from '../levels/world-map.json';
import type { Announcer } from './announcer';
import { dimRect, drawFocusRing, fillRect } from './components';
import { drawFightCard, rarityOf } from './fight-card';
import { F } from './fight-theme';
import { drawIcon, ICON_SIZE } from './icons';
import { drawKey, drawTextKey, type KeyState } from './key-button';
import { contains, FIGHT_CARD, type Rect, STATUS_SCALE } from './layout';
import {
  drawGroundShadow,
  drawHereMarker,
  drawHereRing,
  drawStopKey,
  keyBounds,
  STOP_KEY,
  type StopState,
} from './map-kit';
import { createNotice } from './notice';
import type { PointerInput, Screen } from './shell';
import { drawOutlinedText, drawText, lineHeight, textWidth } from './text';
import { GRID_H, GRID_W } from './viewport';

export const HUD_VARIANTS = ['bar', 'belt', 'float'] as const;
export type HudVariant = (typeof HUD_VARIANTS)[number];

export interface HudLayout {
  // The part of the picture that no bar covers.
  readonly map: Rect;
  readonly menu: Rect;
  readonly cookies: Rect;
  readonly deck: Rect;
  readonly enter: Rect;
  // Where the selected stop is described. The floating variant has no fixed place: the plate follows the stop.
  readonly plate: Rect | null;
}

export interface MapHudPreviewOptions {
  readonly announcer: Announcer;
  readonly deck: readonly Card[];
  readonly backdrop: () => CanvasImageSource | null;
  readonly fight: Screen;
  // Tells the fight that the pause menu is open over it (`paused` in BattleOptions).
  readonly setPaused: (on: boolean) => void;
  readonly setCrt: (strength: number) => void;
  readonly crt: number;
  readonly dev: boolean;
}

const VARIANT_NAME: Readonly<Record<HudVariant, string>> = {
  bar: '1: Top bar. Cookies and deck are readouts in the bar.',
  belt: '2: Belt. The pile and the Cookies sit under the map, where the rail has them in a fight.',
  float: '3: Floating. No bars: raised keys on the map itself.',
};
const KEY = { w: 28, h: 24 };
const PILE = { w: 22, h: 30 };
const PILE_LAYERS = 4;
const PILE_CARDS_PER_LAYER = 5;
const BAR_H = 20;
const EDGE = 2;
const BELT_Y = mapFile.area.y + mapFile.area.h;
const ENTER_W = 152;
const MARGIN = 8;
const PLATE_ALPHA = 0.85;
const SCRIM = 0.6;
const HEAD_H = 30;
const PIP = 8;
const PIP_GAP = 2;
const GROUP_GAP = 8;
const BOSS_PIP = 10;
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
const START_WINS = 7;
const START_COOKIES = 245;
const WIN_COOKIES = 36;
const CRT_STEPS = 4;
const FIGHT_MENU: Rect = { x: GRID_W - MARGIN - 2 * KEY.w - 4, y: 5, ...KEY };
const DECK_POP: Rect = { x: 96, y: 36, w: 448, h: 288 };
const MINI = { w: FIGHT_CARD.w * STATUS_SCALE, h: FIGHT_CARD.h * STATUS_SCALE };
const DECK_COLUMNS = 5;
const DECK_STEP = { x: MINI.w + 4, y: MINI.h + 4 };
const DECK_AT = { x: DECK_POP.x + 214, y: DECK_POP.y + HEAD_H + 12 };
const PANE: Rect = { x: DECK_POP.x + 10, y: DECK_POP.y + HEAD_H + 8, w: 188, h: DECK_POP.h - HEAD_H - 18 };
const PAUSE_W = 208;
const ROW_W = PAUSE_W - 24;
const ROW_STEP = KEY.h + 10;
const FIELDS: Record<string, string | undefined> = {
  moss: '#547e64',
  rust: '#9e4539',
  teal: '#0b8a8f',
  plum: '#6b3e75',
  wine: '#ae2334',
};
// biome-ignore format: pixel rows are laid out by hand
const MENU_ICON = [
  '............',
  '.##########.',
  '.##########.',
  '............',
  '............',
  '.##########.',
  '.##########.',
  '............',
  '............',
  '.##########.',
  '.##########.',
  '............',
];

interface Stop {
  readonly x: number;
  readonly y: number;
  readonly kind: 'battle' | 'mini-boss' | 'boss';
  readonly level: number;
  readonly battle: number;
  readonly name: string;
  readonly title: string;
  readonly field: string;
}

// Made-up names from the scenery of DESIGN.md, to show a named battle. levels.json has only placeholder names so far.
const SAMPLE_TITLES: readonly (readonly string[])[] = [
  ['THE DEAD HIGHWAY', 'RIM OF THE NULL ROUTE', 'THE LOW ROAD', 'THE SWITCHBACKS', 'THE HONEYPOT'],
  ['THE TOLL YARD', 'THE PROVING GROUND', 'THE HARBOUR', 'THE FUMAROLE FIELD', 'THE BREAK IN THE FIREWALL'],
];

type RowId = 'resume' | 'crt' | 'map' | 'over';
type Open = 'deck' | 'pause' | null;

const TRACK = buildTrack(
  mapFile.path,
  mapFile.stops.map((stop) => stop.point),
);

function stopsOfRun(): Stop[] {
  const battles = levelsFile.levels.flatMap((level, levelIndex) =>
    level.battles.map((battle, battleIndex) => ({
      kind: battle.kind === 'mini-boss' ? ('mini-boss' as const) : ('battle' as const),
      level: levelIndex,
      battle: battleIndex + 1,
      name: level.name.toUpperCase(),
      title:
        (battle.placeholder ? SAMPLE_TITLES[levelIndex]?.[battleIndex] : battle.name.toUpperCase()) ??
        (battle.kind === 'mini-boss' ? 'MINI BOSS' : `BATTLE ${battleIndex + 1}`),
      field: level.field,
    })),
  );
  const boss = { kind: 'boss' as const, level: levelsFile.levels.length, battle: 1, name: 'CCC SECURITY CENTER' };
  return [...battles, { ...boss, title: 'WORLD BOSS', field: 'wine' }].map((stop, index) => {
    const point = TRACK.at(TRACK.stops[index] ?? 0);
    return { ...stop, x: Math.round(point.x), y: Math.round(point.y) };
  });
}

export function mapHudLayout(variant: HudVariant): HudLayout {
  const enterY = BELT_Y + Math.round((GRID_H - BELT_Y - KEY.h - EDGE) / 2);
  const enter: Rect = { x: GRID_W - MARGIN - ENTER_W, y: enterY, w: ENTER_W, h: KEY.h };
  const corner: Rect = { x: GRID_W - MARGIN - KEY.w, y: MARGIN, ...KEY };
  if (variant === 'bar') {
    const menu: Rect = { x: GRID_W - 4 - 24, y: 1, w: 24, h: BAR_H - 4 };
    const deck: Rect = { x: menu.x - 4 - 44, y: 1, w: 44, h: BAR_H - 4 };
    return {
      map: { x: 0, y: BAR_H + EDGE, w: GRID_W, h: BELT_Y - BAR_H - EDGE },
      menu,
      deck,
      cookies: { x: deck.x - 4 - 60, y: 1, w: 60, h: BAR_H - 4 },
      enter,
      plate: { x: MARGIN, y: BELT_Y + 8, w: enter.x - 2 * MARGIN, h: 32 },
    };
  }
  if (variant === 'belt') {
    const deck: Rect = { x: MARGIN + 2, y: BELT_Y + 5, ...PILE };
    const cookies: Rect = { x: deck.x + deck.w + 10, y: BELT_Y + 12, w: 66, h: 24 };
    const left = cookies.x + cookies.w + MARGIN;
    return {
      map: { x: 0, y: 0, w: GRID_W, h: BELT_Y },
      menu: corner,
      deck,
      cookies,
      enter,
      plate: { x: left, y: BELT_Y + 8, w: enter.x - MARGIN - left, h: 32 },
    };
  }
  const deck: Rect = { x: GRID_W - MARGIN - PILE.w, y: GRID_H - MARGIN - PILE.h - 2 * PILE_LAYERS, ...PILE };
  return {
    map: { x: 0, y: 0, w: GRID_W, h: GRID_H },
    menu: corner,
    deck,
    cookies: { x: MARGIN, y: MARGIN, w: 66, h: 24 },
    enter: { x: deck.x - MARGIN - ENTER_W, y: GRID_H - MARGIN - KEY.h - EDGE, w: ENTER_W, h: KEY.h },
    plate: null,
  };
}

function bevel(ctx: CanvasRenderingContext2D, r: Rect): void {
  fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: EDGE }, F.frame.lit);
  fillRect(ctx, { x: r.x, y: r.y, w: EDGE, h: r.h }, F.frame.lit);
  fillRect(ctx, { x: r.x, y: r.y + r.h - EDGE, w: r.w, h: EDGE }, F.frame.edge);
  fillRect(ctx, { x: r.x + r.w - EDGE, y: r.y, w: EDGE, h: r.h }, F.frame.edge);
}

function plate(ctx: CanvasRenderingContext2D, r: Rect): void {
  ctx.globalAlpha = PLATE_ALPHA;
  fillRect(ctx, r, F.ink);
  ctx.globalAlpha = 1;
}

function drawMenuIcon(ctx: CanvasRenderingContext2D, face: Rect): void {
  const x = face.x + Math.round((face.w - ICON_SIZE) / 2);
  const y = face.y + Math.round((face.h - ICON_SIZE) / 2);
  ctx.fillStyle = F.strong;
  MENU_ICON.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) if (row[dx] === '#') ctx.fillRect(x + dx, y + dy, 1, 1);
  });
}

// The pile of the fight rail: the same object on the two screens.
function drawPile(ctx: CanvasRenderingContext2D, r: Rect, count: number, lit: boolean): void {
  const layers = Math.min(PILE_LAYERS, Math.ceil(count / PILE_CARDS_PER_LAYER));
  for (let layer = 0; layer < layers; layer += 1) {
    fillRect(ctx, { x: r.x, y: r.y + r.h + layer * 2, w: r.w, h: 1 }, F.bandwidth.base);
    fillRect(ctx, { x: r.x, y: r.y + r.h + layer * 2 + 1, w: r.w, h: 1 }, F.ink);
  }
  fillRect(ctx, r, F.ink);
  fillRect(ctx, { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, lit ? F.bandwidth.light : F.bandwidth.base);
  fillRect(ctx, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, F.ink);
  drawText(ctx, `${count}`, r.x + r.w / 2, r.y + (r.h - BODY) / 2, 'body', F.strong, 'center');
}

export function createMapHudPreview(options: MapHudPreviewOptions): Screen {
  const stops = stopsOfRun();
  const last = stops.length - 1;
  const deck = [...options.deck].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const notice = createNotice();
  let variant: HudVariant = 'bar';
  let layout = mapHudLayout(variant);
  let inFight = false;
  let open: Open = null;
  let wins = START_WINS;
  let selected = wins;
  let cookies = START_COOKIES;
  let shown = START_COOKIES;
  let picked = 0;
  let row = 0;
  let asking = false;
  let crt = Math.round(Math.max(0, Math.min(1, options.crt)) * CRT_STEPS);
  let mouse = { x: -1, y: -1 };
  let pressed: string | null = null;
  let now = 0;

  const stateOf = (index: number): StopState => (index < wins ? 'cleared' : index === wins ? 'current' : 'locked');
  const rows = (): RowId[] => (inFight ? ['resume', 'crt', 'map', 'over'] : ['resume', 'crt', 'over']);
  const menuKey = (): Rect => (inFight ? FIGHT_MENU : layout.menu);

  function tell(words: string): void {
    notice.show(words);
    options.announcer.say(words);
  }

  function setVariant(next: HudVariant): void {
    variant = next;
    layout = mapHudLayout(next);
    tell(VARIANT_NAME[next]);
  }

  function keyState(id: string, rect: Rect): KeyState {
    if (pressed === id) return 'pressed';
    return contains(rect, mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  function faceOf(index: number): Rect {
    const stop = stops[index];
    const size = STOP_KEY[stop?.kind === 'battle' ? 'battle' : 'mini-boss'];
    return {
      x: (stop?.x ?? 0) - Math.floor(size.w / 2),
      y: (stop?.y ?? 0) - Math.floor(size.h / 2),
      w: size.w,
      h: size.h,
    };
  }

  function pauseRect(): Rect {
    const h = HEAD_H + 12 + rows().length * ROW_STEP + (options.dev ? LABEL + 4 : 0);
    return { x: Math.round((GRID_W - PAUSE_W) / 2), y: Math.round((GRID_H - h) / 2), w: PAUSE_W, h };
  }

  function rowRect(index: number): Rect {
    const pause = pauseRect();
    return { x: pause.x + 12, y: pause.y + HEAD_H + 12 + index * ROW_STEP, w: ROW_W, h: KEY.h };
  }

  function closeKey(pop: Rect): Rect {
    return { x: pop.x + pop.w - EDGE - 4 - KEY.w, y: pop.y + EDGE + 2, w: KEY.w, h: KEY.h - 2 };
  }

  function deckCell(index: number): Rect {
    return {
      x: DECK_AT.x + (index % DECK_COLUMNS) * DECK_STEP.x,
      y: DECK_AT.y + Math.floor(index / DECK_COLUMNS) * DECK_STEP.y,
      ...MINI,
    };
  }

  function drawMap(ctx: CanvasRenderingContext2D): void {
    const picture = options.backdrop();
    fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, F.ink);
    if (picture) ctx.drawImage(picture, 0, 0, GRID_W, GRID_H, 0, 0, GRID_W, GRID_H);
    const walked = TRACK.stops[wins] ?? TRACK.length;
    for (let distance = 0; distance <= TRACK.length; distance += 8) {
      if (TRACK.stops.some((stop) => Math.abs(stop - distance) < 9)) continue;
      const point = TRACK.at(distance);
      fillRect(ctx, { x: Math.round(point.x) - 2, y: Math.round(point.y) - 2, w: 4, h: 4 }, F.ink);
      const color = distance <= walked ? F.strong : F.muted;
      fillRect(ctx, { x: Math.round(point.x) - 1, y: Math.round(point.y) - 1, w: 2, h: 2 }, color);
    }
    stops.forEach((stop, index) => {
      const face = faceOf(index);
      const state = stateOf(index);
      ctx.globalAlpha = state === 'locked' && index !== selected ? 0.5 : 1;
      drawGroundShadow(ctx, keyBounds(face));
      drawStopKey(ctx, face, stop.kind === 'battle' ? 'battle' : 'mini-boss', state, `${stop.battle}`);
      ctx.globalAlpha = 1;
      if (state === 'current') {
        drawHereRing(ctx, keyBounds(face), 2 + (Math.floor(now / 480) % 2));
        drawHereMarker(ctx, stop.x, face.y - 7);
      }
      if (index === selected && index !== wins) drawFocusRing(ctx, face);
    });
  }

  function pipsOf(
    from: number,
    to: number,
  ): { w: number; draw: (ctx: CanvasRenderingContext2D, x: number, y: number) => void } {
    let w = 0;
    const cells: { index: number; x: number; size: number }[] = [];
    for (let index = from; index <= to; index += 1) {
      const stop = stops[index];
      if (!stop) continue;
      if (index > from) w += stop.battle === 1 ? GROUP_GAP : PIP_GAP;
      const size = stop.kind === 'battle' ? PIP : BOSS_PIP;
      cells.push({ index, x: w, size });
      w += size;
    }
    return {
      w,
      draw(ctx, x, y) {
        for (const cell of cells) {
          const stop = stops[cell.index];
          const state = stateOf(cell.index);
          const field = FIELDS[stop?.field ?? ''] ?? F.line;
          const box = { x: x + cell.x, y: y + BOSS_PIP - cell.size, w: cell.size, h: cell.size };
          fillRect(ctx, box, state === 'current' ? F.cookies.light : field);
          const inner = { x: box.x + 1, y: box.y + 1, w: box.w - 2, h: box.h - 2 };
          if (state === 'locked') fillRect(ctx, inner, F.ink);
          if (state === 'current') fillRect(ctx, inner, F.cookies.base);
          if (cell.index === selected) fillRect(ctx, { x: box.x, y: y + BOSS_PIP + 2, w: box.w, h: 2 }, F.strong);
        }
      },
    };
  }

  function drawCookies(ctx: CanvasRenderingContext2D, r: Rect, scale: number): void {
    const moving = shown !== cookies;
    const top = r.y + Math.round((r.h - 7 * scale) / 2);
    drawIcon(ctx, 'cookie', r.x + 4, r.y + Math.round((r.h - ICON_SIZE) / 2), F.cookies.base);
    pixelText(ctx, `${shown}`, r.x + 4 + ICON_SIZE + 4, top, moving ? F.cookies.light : F.cookies.base, scale);
  }

  function drawStopPlate(ctx: CanvasRenderingContext2D, r: Rect): void {
    const stop = stops[selected];
    const pips = pipsOf(0, last);
    fillRect(ctx, r, F.ink);
    drawText(ctx, stop?.title ?? '', r.x + MARGIN, r.y + 2, 'body', F.strong);
    pips.draw(ctx, r.x + MARGIN, r.y + 2 + BODY + 1);
  }

  function drawCallout(ctx: CanvasRenderingContext2D): void {
    const stop = stops[selected];
    if (!stop) return;
    const first = selected - (stop.battle - 1);
    const pips = pipsOf(first, stop.kind === 'boss' ? first : first + 4);
    const w = Math.max(textWidth(stop.name, 'body'), pips.w) + 12;
    const h = BODY + BOSS_PIP + 12;
    const below = stop.y + 14;
    const box = {
      x: Math.max(4, Math.min(GRID_W - 4 - w, stop.x - Math.round(w / 2))),
      y: below + h > layout.enter.y - 4 ? stop.y - 30 - h : below,
      w,
      h,
    };
    plate(ctx, box);
    drawText(ctx, stop.name, box.x + 6, box.y + 2, 'body', F.strong);
    pips.draw(ctx, box.x + 6, box.y + 3 + BODY);
  }

  function drawEnter(ctx: CanvasRenderingContext2D): void {
    const kind = stops[selected]?.kind ?? 'battle';
    const label = { battle: 'Enter battle', 'mini-boss': 'Fight mini boss', boss: 'Fight world boss' }[kind];
    if (variant === 'float') drawGroundShadow(ctx, keyBounds(layout.enter));
    drawTextKey(ctx, layout.enter, label, keyState('enter', layout.enter));
  }

  // A key that is as flat as the bar: the colors of a raised key, a 1 dp bevel and no lip. What is not clickable in
  // the bar, the Cookies, stays a dark well.
  function drawBarKey(ctx: CanvasRenderingContext2D, r: Rect, id: string, held: boolean): Rect {
    const state = keyState(id, r);
    const lit = held || state !== 'idle';
    const down = state === 'pressed' ? 1 : 0;
    fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, F.ink);
    fillRect(ctx, r, lit ? F.key.hoverFill : F.key.fill);
    fillRect(ctx, { x: r.x, y: r.y, w: r.w, h: 1 }, down ? F.key.edge : lit ? F.key.hoverLit : F.key.lit);
    fillRect(ctx, { x: r.x, y: r.y + r.h - 1, w: r.w, h: 1 }, lit ? F.key.hoverEdge : F.key.edge);
    return { ...r, y: r.y + down };
  }

  function drawMenuKey(ctx: CanvasRenderingContext2D, floating: boolean): void {
    const rect = menuKey();
    if (floating) drawGroundShadow(ctx, keyBounds(rect));
    drawMenuIcon(ctx, drawKey(ctx, rect, keyState('menu', rect)));
  }

  function drawHud(ctx: CanvasRenderingContext2D): void {
    const overDeck = contains(layout.deck, mouse.x, mouse.y) || open === 'deck';
    if (variant !== 'float') {
      const belt = { x: 0, y: BELT_Y, w: GRID_W, h: GRID_H - BELT_Y };
      fillRect(ctx, belt, F.surface);
      fillRect(ctx, { ...belt, h: 1 }, F.ink);
      fillRect(ctx, { ...belt, y: belt.y + 1, h: EDGE }, F.frame.edge);
      if (layout.plate) drawStopPlate(ctx, layout.plate);
    }
    if (variant === 'bar') {
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: BAR_H }, F.surface);
      fillRect(ctx, { x: 0, y: BAR_H - EDGE, w: GRID_W, h: EDGE }, F.frame.edge);
      fillRect(ctx, { x: 0, y: BAR_H, w: GRID_W, h: EDGE }, F.ink);
      drawText(ctx, stops[Math.min(wins, last)]?.name ?? '', MARGIN, 2, 'body', F.text);
      fillRect(ctx, layout.cookies, F.ink);
      drawCookies(ctx, layout.cookies, 1);
      const deckFace = drawBarKey(ctx, layout.deck, 'deck', open === 'deck');
      drawIcon(ctx, 'card', deckFace.x + 5, deckFace.y + 2, F.strong);
      pixelText(ctx, `${deck.length}`, deckFace.x + 5 + ICON_SIZE + 4, deckFace.y + 5, F.strong);
      drawMenuIcon(ctx, drawBarKey(ctx, layout.menu, 'menu', open === 'pause'));
    } else {
      if (variant === 'float') {
        plate(ctx, layout.cookies);
        drawCallout(ctx);
        drawGroundShadow(ctx, { ...layout.deck, h: PILE.h + 2 * PILE_LAYERS });
      }
      drawCookies(ctx, layout.cookies, 2);
      drawPile(ctx, layout.deck, deck.length, overDeck);
      drawMenuKey(ctx, true);
    }
    drawEnter(ctx);
  }

  function drawPopout(ctx: CanvasRenderingContext2D, r: Rect, title: string, icon: 'card' | null): void {
    fillRect(ctx, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, F.ink);
    fillRect(ctx, r, F.surface);
    bevel(ctx, r);
    fillRect(ctx, { x: r.x + EDGE, y: r.y + EDGE, w: r.w - 2 * EDGE, h: HEAD_H - EDGE }, F.ink);
    const iconTop = r.y + EDGE + Math.round((HEAD_H - EDGE - ICON_SIZE) / 2);
    if (icon) drawIcon(ctx, icon, r.x + EDGE + MARGIN, iconTop, F.bandwidth.light);
    else drawMenuIcon(ctx, { x: r.x + EDGE + MARGIN, y: iconTop, w: ICON_SIZE, h: ICON_SIZE });
    const top = r.y + EDGE + Math.round((HEAD_H - EDGE - LABEL) / 2);
    drawText(ctx, title, r.x + EDGE + 2 * MARGIN + ICON_SIZE, top, 'label', F.strong);
    const close = closeKey(r);
    const face = drawKey(ctx, close, keyState('close', close));
    drawIcon(ctx, 'close', face.x + (face.w - ICON_SIZE) / 2, face.y + (face.h - ICON_SIZE) / 2, F.strong);
  }

  function drawDeck(ctx: CanvasRenderingContext2D): void {
    dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
    drawPopout(ctx, DECK_POP, `DECK  ${deck.length}`, 'card');
    deck.forEach((card, index) => {
      const cell = deckCell(index);
      ctx.save();
      ctx.translate(cell.x, cell.y);
      ctx.scale(STATUS_SCALE, STATUS_SCALE);
      drawFightCard(ctx, card, 0, 0, {
        cost: card.cost,
        affordable: true,
        matchup: null,
        timeMs: now,
        status: isStatus(card),
      });
      ctx.restore();
      if (index === picked) drawFocusRing(ctx, cell);
    });
    const card = deck[picked];
    if (!card) return;
    fillRect(ctx, PANE, F.raised);
    fillRect(ctx, { ...PANE, h: EDGE }, rarityOf(card).color);
    const x = PANE.x + 8;
    const state = { cost: card.cost, affordable: true, matchup: null, timeMs: now, status: isStatus(card) };
    drawFightCard(ctx, card, PANE.x + Math.round((PANE.w - FIGHT_CARD.w) / 2), PANE.y + 10, state);
    let y = PANE.y + 10 + FIGHT_CARD.h + 10;
    pixelText(ctx, card.name, x, y, F.strong);
    y += 11;
    pixelText(ctx, rarityOf(card).name, x, y, rarityOf(card).light);
    pixelText(ctx, card.family, x + pixelWidth(rarityOf(card).name) + 6, y, F.muted);
    y += 15;
    pixelText(ctx, card.ability.name, x, y, F.accent);
    y += 10;
    for (const line of wrap(card.ability.text, PANE.w - 16).slice(0, 8)) {
      pixelText(ctx, line, x, y, F.text);
      y += 9;
    }
  }

  function drawPause(ctx: CanvasRenderingContext2D): void {
    const pause = pauseRect();
    // A paused fight hides its own cards and popouts and keeps the rest, so nothing is dimmed over it.
    if (!inFight) dimRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, SCRIM);
    drawPopout(ctx, pause, 'PAUSED', null);
    rows().forEach((id, index) => {
      const r = rowRect(index);
      if (id === 'crt') {
        fillRect(ctx, r, F.ink);
        drawText(ctx, 'SCREEN GLOW', r.x + 6, r.y + Math.round((r.h - BODY) / 2), 'body', F.text);
        for (let step = 0; step < CRT_STEPS; step += 1) {
          const cell = { x: r.x + r.w - 6 - (CRT_STEPS - step) * 12, y: r.y + 7, w: 10, h: 10 };
          fillRect(ctx, cell, step < crt ? F.bandwidth.base : F.line);
        }
      } else if (id === 'over' && asking) {
        const half = Math.floor((r.w - 4) / 2);
        const yes = { ...r, w: half };
        const no = { ...r, x: r.x + half + 4, w: half };
        const face = drawKey(ctx, yes, keyState('yes', yes));
        drawText(ctx, 'ERASE RUN', face.x + face.w / 2, face.y + 5, 'body', F.damage.light, 'center');
        drawTextKey(ctx, no, 'Keep', keyState('no', no));
      } else {
        const label = { resume: 'Resume', map: 'Back to map', over: 'Start over' }[id];
        const face = drawKey(ctx, r, keyState(id, r));
        const color = id === 'over' ? F.damage.light : F.key.text;
        drawText(ctx, label.toUpperCase(), face.x + face.w / 2, face.y + 5, 'body', color, 'center');
      }
      if (index === row) drawFocusRing(ctx, r);
    });
    if (options.dev) {
      const y = pause.y + pause.h - EDGE - LABEL - 2;
      drawText(ctx, 'DEV BUILD', pause.x + pause.w / 2, y, 'label', F.muted, 'center');
    }
  }

  function close(): void {
    open = null;
    asking = false;
    options.setPaused(false);
  }

  function show(which: Exclude<Open, null>): void {
    open = which;
    options.setPaused(which === 'pause');
    row = 0;
    asking = false;
    options.announcer.say(which === 'deck' ? `Deck: ${deck.length} cards.` : 'Paused.');
  }

  function setCrt(next: number): void {
    crt = Math.max(0, Math.min(CRT_STEPS, next));
    options.setCrt(crt / CRT_STEPS);
  }

  function useRow(id: RowId): void {
    if (id === 'resume') close();
    else if (id === 'crt') setCrt(crt === CRT_STEPS ? 0 : crt + 1);
    else if (id === 'map') {
      inFight = false;
      close();
    } else if (asking) {
      wins = 0;
      selected = 0;
      cookies = 0;
      close();
      inFight = false;
      tell('The run starts over.');
    } else asking = true;
  }

  function fire(id: string): void {
    if (id === 'menu') show('pause');
    else if (id === 'deck') show('deck');
    else if (id === 'close' || id === 'no') {
      if (id === 'no') asking = false;
      else close();
    } else if (id === 'yes') useRow('over');
    else if (id === 'enter') {
      inFight = true;
      options.announcer.say('Fight.');
    } else if (id === 'resume' || id === 'crt' || id === 'map' || id === 'over') useRow(id);
  }

  // In the bar a key is 16 dp tall. Its touch target is the whole height of the bar, 22 dp.
  function hitOf(r: Rect): Rect {
    return variant === 'bar' && !inFight ? { ...r, y: 0, h: BAR_H + EDGE } : r;
  }

  function targetAt(x: number, y: number): string | null {
    if (open === 'pause') {
      if (contains(closeKey(pauseRect()), x, y)) return 'close';
      const index = rows().findIndex((_, at) => contains(rowRect(at), x, y));
      const id = rows()[index];
      if (!id) return contains(pauseRect(), x, y) ? null : 'close';
      row = index;
      if (id === 'over' && asking) return x < rowRect(index).x + ROW_W / 2 ? 'yes' : 'no';
      return id;
    }
    if (open === 'deck') {
      if (contains(closeKey(DECK_POP), x, y)) return 'close';
      return contains(DECK_POP, x, y) ? null : 'close';
    }
    if (contains(hitOf(menuKey()), x, y)) return 'menu';
    if (inFight) return null;
    if (contains(variant === 'bar' ? hitOf(layout.deck) : { ...layout.deck, h: PILE.h + 2 * PILE_LAYERS }, x, y))
      return 'deck';
    return contains(layout.enter, x, y) ? 'enter' : null;
  }

  function pointer(input: PointerInput): void {
    mouse = input.kind === 'leave' ? { x: -1, y: -1 } : { x: input.x, y: input.y };
    if (input.kind === 'leave') pressed = null;
    const target = input.kind === 'leave' ? null : targetAt(input.x, input.y);
    if (open === 'deck' && input.kind !== 'leave') {
      const over = deck.findIndex((_, index) => contains(deckCell(index), input.x, input.y));
      if (over >= 0) picked = over;
    }
    if (input.kind === 'down') {
      pressed = target;
      if (!target && !open && !inFight) {
        const hit = stops.findIndex((_, index) => contains(keyBounds(faceOf(index)), input.x, input.y));
        if (hit >= 0) selected = hit;
      }
    }
    if (input.kind === 'up') {
      const fired = pressed !== null && pressed === target ? pressed : null;
      pressed = null;
      if (fired) fire(fired);
    }
    if (inFight && !open && target !== 'menu' && pressed !== 'menu') options.fight.pointer?.(input);
  }

  function pauseKey(key: string): boolean {
    const list = rows();
    const id = list[row];
    if (key === 'Escape' || key.toLowerCase() === 'p') close();
    else if (key === 'ArrowDown') row = (row + 1) % list.length;
    else if (key === 'ArrowUp') row = (row + list.length - 1) % list.length;
    else if (id === 'crt' && (key === 'ArrowLeft' || key === 'ArrowRight'))
      setCrt(crt + (key === 'ArrowLeft' ? -1 : 1));
    else if (id === 'over' && asking && key === 'ArrowRight') asking = false;
    else if ((key === 'Enter' || key === ' ') && id) useRow(id);
    else return false;
    if (list[row] !== 'over') asking = false;
    return true;
  }

  function deckKey(key: string): boolean {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -DECK_COLUMNS, ArrowDown: DECK_COLUMNS }[key];
    if (key === 'Escape' || key.toLowerCase() === 'd') close();
    else if (by !== undefined) picked = Math.max(0, Math.min(deck.length - 1, picked + by));
    else return false;
    return true;
  }

  return {
    draw(ctx, timeMs) {
      now = timeMs;
      if (shown !== cookies) shown += Math.sign(cookies - shown) * Math.ceil(Math.abs(cookies - shown) / 8);
      if (inFight) {
        options.fight.draw(ctx, timeMs);
        drawMenuKey(ctx, false);
      } else {
        drawMap(ctx);
        drawHud(ctx);
      }
      if (!inFight && variant === 'float') {
        const stop = stops[Math.min(wins, last)];
        drawOutlinedText(ctx, stop?.name ?? '', GRID_W / 2, MARGIN, 'label', F.strong, 'center');
      }
      if (!inFight) notice.draw(ctx, timeMs, { x: Math.round(GRID_W / 2) + 100, y: BELT_Y - 4 * BODY - MARGIN });
      if (open === 'deck') drawDeck(ctx);
      if (open === 'pause') drawPause(ctx);
    },
    pointer,
    key(key) {
      if (open === 'pause') return pauseKey(key);
      if (open === 'deck') return deckKey(key);
      const lower = key.toLowerCase();
      if (key === 'Escape' || lower === 'p') show('pause');
      else if (inFight) return options.fight.key?.(key) ?? false;
      else if (key === '1' || key === '2' || key === '3') setVariant(HUD_VARIANTS[Number(key) - 1] ?? 'belt');
      else if (lower === 'd') show('deck');
      else if (key === 'ArrowRight' || key === 'ArrowUp') selected = Math.min(last, selected + 1);
      else if (key === 'ArrowLeft' || key === 'ArrowDown') selected = Math.max(0, selected - 1);
      else if (key === 'Enter') fire('enter');
      else if (lower === 'w') {
        wins = Math.min(last, wins + 1);
        selected = wins;
        cookies += WIN_COOKIES;
      } else return false;
      return true;
    },
    scroll: (input) => (inFight && !open ? (options.fight.scroll?.(input) ?? false) : false),
  };
}
