// The fight screen: a narrow rail, the enemy, a stage with two lanes, the hand, toasts, and popouts for the terminal, intel and the deck (DESIGN.md, D-13, D-29, D-30, D-43, D-66, D-67, D-68, D-69, D-78). Owner: Cameron (lead).

import tokens from '../../design/tokens.json';
import { lowerMusic, playCoverWarning, playFightSounds } from '../audio';
import { createFinalBossView, drawGameOver, FINAL_BOSS_ID, FINAL_BOSS_SIZE, gameOverDone } from '../boss';
import rules from '../cards/card-rules.json';
import { type CardPicture, preloadCards } from '../cards/card-scenes';
import { TYPE_COLORS } from '../cards/palette';
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import {
  brief,
  type Card,
  canPlay,
  canRecycle,
  canTakeBack,
  comboHints,
  comboOf,
  comingDetection,
  costOf,
  createFight,
  DAMAGE_TYPES,
  describe,
  type EnemyDef,
  type EnemyMove,
  endTurn,
  type FightEvent,
  type FightResult,
  fightResult,
  hasQueued,
  isCharged,
  isStatus,
  knownMatchup,
  type Matchup,
  nextMove,
  PLAYER,
  playCard,
  recycleCard,
  type Staged,
  setupFor,
  strikeNext,
  takeBack,
  waveOf,
} from '../combat';
import economy from '../economy/economy.json';
import type { Announcer } from './announcer';
import {
  BUTTON_H,
  type ButtonKind,
  clipTo,
  dimRect,
  drawButton,
  drawFocusRing,
  drawMoreTabs,
  fillPanel,
  fillRect,
} from './components';
import { animFrame, artFor, type EnemySheets, loadEnemyPicture, loadEnemySheets, SHADOW_REACH } from './enemy-art';
import { CRUMBLE_MS, DEFEAT_MS, type DefeatSheets, drawCrumble, drawDefeat, fleeSide, sheetOf } from './enemy-defeat';
import { drawFace, drawRattled, drawStoop, faceOf, rattling, STOOP_STRIKE_MS, stooping, stoops } from './enemy-extras';
import { idleShift, lungeDrop, motionUnit, shakeShift, swayShift } from './enemy-motion';
import {
  drawFightCard,
  drawMark,
  type FightCardState,
  MATCHUP_LABEL,
  MATCHUP_UNKNOWN,
  rarityOf,
  tagLines,
} from './fight-card';
import { F, FIGHT_BUTTONS } from './fight-theme';
import { createHandStrip } from './hand-strip';
import { drawIcon, ICON_SIZE, type IconName, sandIcon } from './icons';
import { drawKey, type KeyState } from './key-button';
import {
  attackSlot,
  combatRegions,
  contains,
  drawOrder,
  enemyPlate,
  enemySpot,
  FIGHT_CARD,
  POPUP_W,
  popupRect,
  type Rect,
  STATUS_SCALE,
  stageLanes,
  statusSlot,
} from './layout';
import { reducedMotion } from './motion';
import { drawOutcomePanel, outcomeButtonRects, type Tile } from './outcome-panel';
import { drawMenuIcon } from './popout';
import { clampScroll, maxScroll, scrollAt, scrollBar } from './scroll-bar';
import type { PointerInput, Screen } from './shell';
import { drawText, lineHeight, textWidth, wrapText } from './text';
import { GRID_H, GRID_W } from './viewport';

const S = tokens.spacing;
const LIP = tokens.shadow.lip;
const FIELDS: Record<string, string | undefined> = tokens.colors.field;
const RINGS = economy.rewards.turnBonus.rings;
const TYPE_NAME = new Map(rules.damageTypes.map((type) => [type.id, type.name.toUpperCase()]));
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
const LOG_KEPT = 200;
const POP_MS = 700;
const HURT_MS = tokens.shake['medium-ms'];
const END_LOCK_MS = 1000;
const PLACE_MS = tokens.motion.base.duration;
const STRIKE_MS = tokens.motion.base.duration;
const HIT_MS = tokens.motion.settle.duration;
const ACT_MS = 2 * tokens.motion.base.duration;
// The move of the enemy is shown beside it from the wind-up until this long after, and it fades at the end.
const MOVE_SHOWN_MS = ACT_MS + 1600;
const MOVE_FADE_MS = tokens.motion.base.duration;
const ZAP_MS = tokens.motion.dramatic.duration;
const GAME_OVER_FADE_MS = tokens.motion.dramatic.duration;
const TOAST_MS = 4500;
const TOASTS_SHOWN = 2;
const TOAST_LINES = 2;
// A frame that comes late, after the tab was hidden, takes no more than this off the turn clock.
const MAX_FRAME_MS = 250;
const LOW_SECONDS = 10;
const LAST_SECONDS = 5;
const DECK = { w: 22, h: 30 };
const DECK_CARDS_PER_LAYER = 3;
const DECK_MAX_LAYERS = 6;
const TAG_W = 46;
const BLOCK_GAP = 5;
const BLINK_MS = 500;
const PIP = tokens.sprite.icon;
const PIPS_PER_ROW = 4;
const SCRIM = 0.6;
const STAGE_ALPHA = 0.5;
const TOAST_ALPHA = 0.65;
const SPENT_DIM = 0.45;
const DOWN_ALPHA = 0.35;
// A moment of the final boss with his eyes open, long after the glitch of a new stage.
const BOSS_STILL_S = 100;
const GAME_OVER_PROMPT_Y = 248;
const PLATE_PAD = 4;
const PLATE_HP_W = 26;
const WATERMARK = { scale: 3, alpha: 0.3 };
const WAVE_MARK = { w: 7, h: 4 };
const DASH = 3;
const RAIL_PAD = 2;
const EDGE = 2;
const HORIZON = 70;
const FLOOR_LINES = 7;
const FLOOR_SLOPE = 0.5;
const PIXEL_LINE = 9;
const POPUP_PAD = 8;
const POPUP_EDGE = 2;
const STAT_H = 16;
const PLAY_W = 88;
const POINTER = 5;
const KEY = { w: 28, h: 24 };
const END_H = 28;
const STRIKE_SCALE = 0.6;
const HEAD_H = 30;
const BAR_W = 8;
const WHEEL_STEP = 1;
const DRAG_SLOP = 4;
const DROP_ALPHA = 0.35;
const HELD_LIFT = 2;
const TERMINAL: Rect = { x: 136, y: 30, w: 440, h: 290 };
const INTEL_W = 300;
const INTEL_GAP = 2;
const MINI = { w: FIGHT_CARD.w * STATUS_SCALE, h: FIGHT_CARD.h * STATUS_SCALE };
const DECK_COLUMNS = 5;
const DECK_GAP = 4;
const DECK_STEP = { x: MINI.w + DECK_GAP, y: MINI.h + DECK_GAP };
const DETAIL_W = POPUP_W + S.sm;
const DRAWN_DIM = 0.65;
const MATCHUP_TEXT: Record<Matchup, string> = {
  weak: 'WEAK SPOT: DOUBLE',
  resist: 'RESISTED: HALF',
  normal: 'NORMAL DAMAGE',
};

// The picture behind a fight. The owner of a level draws it; the area is the screen without the rail.
export type Backdrop = (ctx: CanvasRenderingContext2D, area: Rect, timeMs: number) => void;

export interface BattleOptions {
  readonly announcer: Announcer;
  readonly deck: readonly Card[];
  readonly enemy: EnemyDef;
  // The enemies of the waves after the first, each with the HP it fights with (docs/COMBAT.md, Waves).
  readonly next?: readonly EnemyDef[];
  readonly field?: string;
  readonly level?: number;
  readonly backdrop?: Backdrop;
  readonly intel?: Set<string>;
  // The Bandwidth of the first turn, set by the difficulty of the run (D-102).
  readonly bandwidthStart?: number;
  // Called once when the fight is won. It pays the player and returns what was paid, for the panel to show.
  readonly pay?: (result: FightResult) => Payout;
  readonly onWin?: (result: FightResult) => void;
  readonly onBack?: () => void;
  // Called when a fight is lost, and when the player starts it again from the panel. The run reports both.
  readonly onLost?: () => void;
  readonly onRetry?: () => void;
  // With this the fight has a menu key beside the intel key, and the key, Escape and P call it. Without it Escape calls onBack.
  readonly onMenu?: () => void;
  // While this gives true the fight stands still and its clock stops. The cards, the toasts and the popouts are not
  // drawn, so a pause gives no time to read the hand; the backdrop, the enemy, the stage and the rail stay.
  readonly paused?: () => boolean;
}

// What a won fight paid. The parts are the full amounts; `total` is what was paid, after `share`.
export interface Payout {
  readonly win: number;
  readonly drop: number;
  readonly speed: number;
  readonly cards: number;
  readonly share: number;
  readonly total: number;
  readonly bank: number;
}

const REPORT_LINES = 30;

type Side = 'you' | 'enemy';

type LogRow =
  | { readonly kind: 'line'; readonly text: string; readonly color: string; readonly side: Side }
  | { readonly kind: 'turn'; readonly turn: number };

interface Visual {
  readonly h: number;
  readonly draw: (y: number) => void;
}

interface OutcomeButton {
  readonly rect: Rect;
  readonly label: string;
  readonly kind: ButtonKind;
  readonly act: () => void;
}

function eventColor(event: FightEvent): string {
  if (event.kind === 'cover' || event.kind === 'lost') return F.warning.light;
  if (event.kind === 'shield' || event.kind === 'decoy' || event.kind === 'decoyed') return F.shield.light;
  if (event.kind === 'lock') return F.warning.light;
  if (event.kind === 'throttle') return F.bandwidth.light;
  if (event.kind === 'heal') return F.damage.light;
  if (event.kind === 'intel' || event.kind === 'combo' || event.kind === 'won') return F.cookies.light;
  if (event.kind === 'cookies') return F.cookies.base;
  return event.kind === 'hit' ? F.strong : F.text;
}

// A quiet bevel on the edge of a HUD box, so the box stays apart from the picture of the level behind it.
function drawEdge(ctx: CanvasRenderingContext2D, r: Rect): void {
  fillRect(ctx, { x: r.x, y: r.y + r.h - EDGE, w: r.w, h: EDGE }, F.frame.edge);
  fillRect(ctx, { x: r.x + r.w - EDGE, y: r.y, w: EDGE, h: r.h }, F.frame.edge);
  fillRect(ctx, { x: r.x, y: r.y, w: r.w - EDGE, h: EDGE }, F.frame.lit);
  fillRect(ctx, { x: r.x, y: r.y, w: EDGE, h: r.h - EDGE }, F.frame.lit);
}

function matchupColor(matchup: Matchup | null): string {
  if (matchup === 'weak') return F.cookies.light;
  return matchup === 'normal' ? F.text : F.muted;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

interface Toast {
  readonly lines: readonly string[];
  readonly color: string;
  readonly side: Side;
  readonly at: number;
}

type Popout = 'terminal' | 'intel' | 'deck';
type Spot = 'hand' | 'end' | 'deck' | 'terminal' | 'intel';
type Choice = 'play' | 'recycle';

// A card of the hand under the pointer. It is held once the pointer has moved far enough to be a drag.
interface Grab {
  readonly index: number;
  readonly from: { readonly x: number; readonly y: number };
  readonly offset: { readonly x: number; readonly y: number };
  held: boolean;
}

interface Step {
  readonly at: number;
  run(at: number): void;
}

function mix(from: Box, to: Box, t: number): Box {
  const eased = 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;
  const at = (a: number, b: number) => a + (b - a) * eased;
  return { x: Math.round(at(from.x, to.x)), y: Math.round(at(from.y, to.y)), scale: at(from.scale, to.scale) };
}

function grown(r: Rect, by: number): Rect {
  return { x: r.x - by, y: r.y - by, w: r.w + 2 * by, h: r.h + 2 * by };
}

function outline(ctx: CanvasRenderingContext2D, r: Rect, color: string, dash = 0): void {
  const on = (i: number) => dash === 0 || Math.floor(i / dash) % 2 === 0;
  for (let x = 0; x < r.w; x += 1) {
    if (!on(x)) continue;
    fillRect(ctx, { x: r.x + x, y: r.y, w: 1, h: 1 }, color);
    fillRect(ctx, { x: r.x + x, y: r.y + r.h - 1, w: 1, h: 1 }, color);
  }
  for (let y = 0; y < r.h; y += 1) {
    if (!on(y)) continue;
    fillRect(ctx, { x: r.x, y: r.y + y, w: 1, h: 1 }, color);
    fillRect(ctx, { x: r.x + r.w - 1, y: r.y + y, w: 1, h: 1 }, color);
  }
}

interface MoveLook {
  readonly icon: IconName;
  readonly text: string;
  // A trace takes its seconds for each card placed: the card icon after the number says so.
  readonly each: boolean;
  readonly chip: string;
  readonly light: string;
  readonly effect: string;
}

// How a move of the enemy is drawn: its icon, its number, and a few words for the list of moves in intel.
function moveLook(move: EnemyMove): MoveLook {
  const n = move.amount;
  const warm = { chip: F.warning.base, light: F.warning.base, each: false };
  const cool = { chip: F.shield.base, light: F.shield.light, each: false };
  switch (move.kind) {
    case 'detect':
      return { ...warm, icon: 'detect', text: `-${n}s`, effect: `-${n}s each turn` };
    case 'trace':
      return { ...warm, each: true, icon: 'detect', text: `-${n}s`, effect: `-${n}s a card` };
    case 'lock':
      return { ...warm, icon: 'lock', text: '', effect: 'locks a type' };
    case 'throttle':
      return {
        each: false,
        chip: F.bandwidth.base,
        light: F.bandwidth.light,
        icon: 'bandwidth',
        text: `-${n}`,
        effect: `-${n} next turn`,
      };
    case 'heal':
      return {
        each: false,
        chip: F.damage.base,
        light: F.damage.light,
        icon: 'heal',
        text: `+${n}`,
        effect: `+${n} HP`,
      };
    case 'decoy':
      return { ...cool, icon: 'decoy', text: '', effect: 'takes a card' };
    default:
      return { ...cool, icon: 'shield', text: `+${n}`, effect: `+${n} shield` };
  }
}

interface Details {
  readonly tags: readonly string[];
  readonly aka: string | null;
  readonly ability: readonly string[];
  // The family combo of the card: a heading and the rule, or nothing for a family with none.
  readonly combo: readonly string[];
  readonly flavor: readonly string[];
}

const COMBO_BADGE_H = 9;

function comboLines(card: Card, width: number): string[] {
  const combo = comboOf(card.family);
  return combo ? [`${card.family} COMBO: ${combo.name.toUpperCase()}`, ...wrap(combo.text, width)] : [];
}

// A gold tag above a card in the hand that would get a combo if it were placed now.
function drawComboBadge(ctx: CanvasRenderingContext2D, card: Rect, hints: ReturnType<typeof comboHints>): void {
  const all = hints.map((hint) => `${hint.effect} ${hint.name.toUpperCase()}`).join(' ');
  const label = pixelWidth(all) + 6 <= card.w + 16 ? all : `${hints[0]?.effect ?? ''} COMBO`;
  const w = pixelWidth(label) + 6;
  const badge = { x: Math.round(card.x + (card.w - w) / 2), y: card.y - COMBO_BADGE_H - 1, w, h: COMBO_BADGE_H };
  fillRect(ctx, grown(badge, 1), F.ink);
  fillRect(ctx, badge, F.cookies.base);
  pixelText(ctx, label, badge.x + 3, badge.y + 1, F.ink);
}

interface PopupLayout extends Details {
  readonly rect: Rect;
  readonly play: Rect;
  readonly recycle: Rect;
}

// The lines of the floor that run to the horizon, one span for each row of pixels, worked out once.
const FLOOR_SPANS: readonly Rect[] = (() => {
  const spans: Rect[] = [];
  const area = combatRegions().enemies;
  const mid = area.x + area.w / 2;
  const at = (line: number, y: number) => Math.round(mid + line * (y - HORIZON) * FLOOR_SLOPE);
  for (let line = -FLOOR_LINES; line <= FLOOR_LINES; line += 1) {
    for (let y = HORIZON + 1; y < GRID_H; y += 1) {
      const from = Math.min(at(line, y), at(line, y + 1));
      const w = Math.max(1, Math.abs(at(line, y + 1) - at(line, y)));
      if (from + w > area.x && from < area.x + area.w) spans.push({ x: Math.max(area.x, from), y, w, h: 1 });
    }
  }
  return spans;
})();

// The two pictures of a card that a fight draws: its scene and its portrait at fight size.
const FIGHT_PICTURES: readonly CardPicture[] = ['scene', 'small'];
// The longest the fight waits for the pictures of its first hand. After that it starts with what has loaded.
const ART_WAIT_MS = 3000;

// What the player saw, for a bug report.
export interface BattleReport {
  readonly enemy: string;
  readonly hp: number;
  readonly shield: number;
  readonly wave: number;
  readonly turn: number;
  readonly cover: number;
  readonly bandwidth: number;
  readonly outcome: string;
  readonly hand: readonly string[];
  readonly stage: readonly string[];
  readonly log: readonly string[];
}

export interface BattleScreen extends Screen {
  report(): BattleReport;
}

export function createBattleScreen(options: BattleOptions): BattleScreen {
  const intel = options.intel ?? new Set<string>();
  const { announcer } = options;
  const waves = 1 + (options.next?.length ?? 0);
  const gridColor = FIELDS[`${options.field}-light`] ?? F.grid;
  const levelIndex = Math.min(Math.max(options.level ?? 1, 1), RINGS[0]?.amount.length ?? 1) - 1;
  // Each wave after the first gives every ring of the turn bonus more turns.
  const rings = RINGS.map((ring) => ({
    under: ring.under + (waves - 1) * economy.rewards.turnBonus.perWave,
    amount: ring.amount[levelIndex] ?? 0,
  }));
  const turnBonus = (turns: number): { under: number; amount: number } | null =>
    rings.find((entry) => turns < entry.under) ?? null;
  const regions = combatRegions();
  const lanes = stageLanes(regions.table);
  const play: Rect = { x: regions.enemies.x, y: 0, w: regions.enemies.w, h: GRID_H };
  const mid = Math.round(play.x + play.w / 2);
  // Read again in each frame, so the switch of the pause menu acts on the fight that runs.
  let calm = reducedMotion();
  // Everything the screen shows of one enemy. A battle with waves shows each of its enemies in turn.
  const looksOf = (shown: EnemyDef) => {
    const art = artFor(shown.id);
    const finale = shown.id === FINAL_BOSS_ID ? createFinalBossView() : null;
    const size = finale ? FINAL_BOSS_SIZE : (art?.size ?? tokens.sprite.enemy);
    return {
      enemy: shown,
      art,
      finale,
      title: (art?.name ?? shown.name).toUpperCase(),
      picture: art ? loadEnemyPicture(art, { flash: F.strong, shadow: F.ink, trail: F.damage.base }) : null,
      anims: art ? loadEnemySheets(art) : ({} as EnemySheets),
      size,
      foe: enemySpot(regions.enemies, size),
      unit: motionUnit(size),
      motion: art?.motion ?? 'breathe',
      face: art ? faceOf(art.id) : undefined,
      dives: art !== undefined && stoops(art.id),
    };
  };
  const looks = [options.enemy, ...(options.next ?? [])].map(looksOf);
  let { enemy, art, finale, title, picture, anims, size, foe, unit, motion, face, dives } =
    looks[0] ?? looksOf(options.enemy);
  function showWave(wave: number): void {
    ({ enemy, art, finale, title, picture, anims, size, foe, unit, motion, face, dives } =
      looks[wave] ?? looksOf(fight.enemy));
  }
  const plateFrame = enemyPlate(regions.enemies);
  const railX = RAIL_PAD;
  const railW = regions.rail.w - EDGE - 1 - 2 * RAIL_PAD;
  const endButton: Rect = { x: railX + 1, y: GRID_H - S.md - END_H - LIP, w: railW - 2, h: END_H };
  const intelKey: Rect = { x: GRID_W - S.md - KEY.w, y: S.sm + 1, w: KEY.w, h: KEY.h };
  const termKey: Rect = { ...intelKey, y: GRID_H - S.md - KEY.h - LIP };
  const menuKey: Rect = { ...intelKey, x: intelKey.x - S.sm - KEY.w };
  const leave = options.onMenu ?? options.onBack;
  const toastArea: Rect = {
    x: regions.side.x + S.sm,
    y: regions.side.y,
    w: regions.side.w - S.sm - S.md,
    h: termKey.y - S.sm - regions.side.y,
  };
  const termView: Rect = {
    x: TERMINAL.x + EDGE,
    y: TERMINAL.y + HEAD_H + S.sm,
    w: TERMINAL.w - 2 * EDGE - 2 * S.sm - BAR_W,
    h: TERMINAL.h - HEAD_H - EDGE - 2 * S.sm,
  };
  const track: Rect = { x: termView.x + termView.w + S.sm, y: termView.y, w: BAR_W, h: termView.h };
  const deckTop = S.sm + 2 + LABEL + S.sm + 22 + S.sm + 6 + S.lg + 14 + S.sm + 2 * PIP + S.sm + S.lg + ICON_SIZE + S.lg;
  const deckPile: Rect = { x: Math.round((regions.rail.w - DECK.w) / 2), y: deckTop, ...DECK };
  const deckKey: Rect = { ...deckPile, h: DECK.h + 2 * DECK_MAX_LAYERS };
  const detailPane: Rect = { ...termView, w: DETAIL_W - S.sm };
  const deckView: Rect = { ...termView, x: termView.x + DETAIL_W, w: termView.w - DETAIL_W };
  const deckPad = Math.round((deckView.w - (DECK_COLUMNS * DECK_STEP.x - DECK_GAP)) / 2);
  // The deck is listed by cost and name, so the list never tells which card is drawn next.
  const loadout = [...options.deck].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const deckTotal = Math.ceil(loadout.length / DECK_COLUMNS) * DECK_STEP.y - DECK_GAP + 2 * S.sm;

  const newFight = () =>
    createFight({
      deck: options.deck,
      enemy: options.enemy,
      next: options.next ?? [],
      intel,
      ...(options.bandwidthStart ? { bandwidthStart: options.bandwidthStart } : {}),
    });
  let fight = newFight();
  let log: LogRow[] = [];
  let toasts: Toast[] = [];
  let selected = -1;
  let focused = 0;
  let spot: Spot = 'hand';
  let choice: Choice = 'play';
  let grab: Grab | null = null;
  let hovered = -1;
  let pressed: string | null = null;
  let mouse = { x: -1, y: -1 };
  let now = 0;
  let lastFrame: number | null = null;
  let lastDrawn: number | null = null;
  let pausedMs = 0;
  let wasPaused = false;
  // Only the pictures of this deck are loaded, not those of every card (D-89). The fight shows its backdrop alone
  // until the pictures of the first hand are ready, so no card is drawn with its stand-in art.
  preloadCards(
    options.deck.map((card) => card.id),
    FIGHT_PICTURES,
  );
  const handReady = preloadCards(
    fight.hand.map((card) => card.id),
    FIGHT_PICTURES,
  );
  let waitingSince: number | null = null;
  let artReady = handReady();
  function waitsForArt(timeMs: number): boolean {
    if (artReady) return false;
    waitingSince ??= timeMs;
    artReady = handReady() || timeMs - waitingSince >= ART_WAIT_MS;
    return !artReady;
  }
  let left = fight.cover;
  let busy = false;
  let steps: Step[] = [];
  let flight: { entry: Staged; from: Box; at: number } | null = null;
  let arrivals = new WeakMap<Staged, { from: Box; at: number }>();
  let actAt = Number.NEGATIVE_INFINITY;
  let stoopAt = Number.NEGATIVE_INFINITY;
  let acted: { move: EnemyMove; at: number } | null = null;
  let pop: { text: string; color: string; at: number } | null = null;
  let hurtAt = -HURT_MS;
  let endLockedUntil = 0;
  let endedAt = 0;
  let panelAt = 0;
  let fallen: DefeatSheets | null = null;
  let receipt: Payout | null = null;
  let open: Popout | null = null;
  let scroll = 0;
  let listTotal = 0;
  let picked = 0;
  let drag: { grab: number } | null = null;
  // A press on the list of a popout. A drag up or down from it scrolls the list, as a finger does.
  let pan: { y: number; scroll: number; moved: boolean } | null = null;

  const strip = createHandStrip(() => ({ count: fight.hand.length, hand: regions.hand }));

  function apply(events: readonly FightEvent[], side: Side, at: number): void {
    let who = side;
    for (const event of events) {
      const description = describe(event);
      const color = eventColor(event);
      announcer.say(description);
      playFightSounds(event, finale !== null);
      if (event.kind === 'turn') {
        log.push({ kind: 'turn', turn: event.turn });
        who = 'you';
      } else {
        log.push({ kind: 'line', text: description, color, side: who });
      }
      const short = brief(event);
      const lines = wrapText(short, 'body', toastArea.w - 2 - 2 * S.sm).slice(0, TOAST_LINES);
      if (short) toasts.push({ lines, color, side: who, at });
      if (event.kind === 'cover') hurtAt = at;
      if (event.kind === 'wave') {
        fallen = null;
        showWave(event.wave - 1);
      }
      if (event.kind === 'hit') {
        const popColor = event.matchup === 'resist' ? F.muted : (TYPE_COLORS[event.card.damageType]?.fill ?? F.text);
        pop = { text: `-${event.total}${event.matchup === 'weak' ? ' WEAK' : ''}`, color: popColor, at };
      }
    }
    log = log.slice(-LOG_KEPT);
    toasts = toasts.slice(-TOASTS_SHOWN);
    selected = -1;
    focused = fight.outcome === 'playing' ? Math.max(0, Math.min(focused, fight.hand.length - 1)) : 0;
    if (fight.outcome === 'playing') return;
    busy = false;
    steps = [];
    flight = null;
    open = null;
    grab = null;
    endedAt = at;
    panelAt = at;
    if (fight.outcome !== 'won') {
      announcer.say(fight.outOfCards ? 'Out of cards. The defense holds.' : 'Caught. No time is left in a turn.');
      options.onLost?.();
      return;
    }
    fallen = calm ? null : fallenSheets();
    if (fallen) panelAt = at + (finale ? CRUMBLE_MS : DEFEAT_MS);
    const result = fightResult(fight);
    receipt = options.pay?.(result) ?? null;
    const total = receipt?.total ?? (turnBonus(result.turns)?.amount ?? 0) + result.cookiesFromCards;
    announcer.say(`Won on turn ${result.turns}. Plus ${total} Cookies.`);
  }

  // The final boss has no picture file: his last stage is drawn once, on a view of its own, after the glitch of that view is over.
  function fallenSheets(): DefeatSheets | null {
    const still = finale ? createFinalBossView() : null;
    const image = picture?.image;
    if (!still && !image) return null;
    const draw = (ctx: CanvasRenderingContext2D): void => {
      if (image) ctx.drawImage(image, 0, 0);
      still?.draw(ctx, 0, 0, 0, 0, false);
      if (still) ctx.clearRect(0, 0, size, size);
      still?.draw(ctx, 0, 0, BOSS_STILL_S, 0, false);
    };
    const normal = sheetOf(size, null, draw);
    const flash = sheetOf(size, F.strong, draw);
    const dark = sheetOf(size, F.ink, draw);
    return normal && flash && dark ? { normal, flash, dark } : null;
  }

  // A press while the enemy falls shows the panel at once.
  function falling(): boolean {
    return fight.outcome === 'won' && now < panelAt;
  }

  function boxOf(entry: Staged): Box {
    const at = fight.stage.filter((other) => other.status === entry.status).indexOf(entry);
    const slot = entry.status ? statusSlot(lanes.status, at) : attackSlot(lanes.attacks, at);
    return { x: slot.x, y: slot.y, scale: entry.status ? STATUS_SCALE : 1 };
  }

  function enemyActs(at: number): void {
    apply(endTurn(fight), 'enemy', at);
    left = fight.cover;
    busy = false;
  }

  // The enemy of a wave is down and the battle goes on: it falls, then the next enemy steps in and a new turn starts.
  function nextWave(at: number): void {
    fallen = calm ? null : fallenSheets();
    endedAt = at;
    steps.push({ at: at + (fallen ? DEFEAT_MS : 0), run: enemyActs });
  }

  // One waiting card flies to the enemy and lands; then the next one, then the enemy acts.
  function nextStrike(at: number): void {
    const entry = fight.stage.find((waiting) => !waiting.done);
    if (fight.fallen) {
      nextWave(at);
      return;
    }
    if (!entry || !hasQueued(fight)) {
      const move = nextMove(fight);
      actAt = at;
      acted = move ? { move, at } : null;
      stoopAt = !calm && dives && comingDetection(fight) > 0 ? at : Number.NEGATIVE_INFINITY;
      steps.push({ at: at + (stoopAt === at ? STOOP_STRIKE_MS : ACT_MS), run: enemyActs });
      return;
    }
    flight = { entry, from: boxOf(entry), at };
    steps.push({
      at: at + STRIKE_MS,
      run(landed) {
        flight = null;
        apply(strikeNext(fight), 'you', landed);
        if (fight.outcome === 'playing') steps.push({ at: landed + HIT_MS, run: nextStrike });
      },
    });
  }

  function runSteps(until: number, skip: boolean): void {
    for (let step = steps[0]; step && (skip || step.at <= until); step = steps[0]) {
      steps.shift();
      step.run(skip ? until : step.at);
    }
  }

  // A second press right after the first would end the next turn before the player has seen it.
  function finishTurn(force = false): void {
    if (busy || fight.outcome !== 'playing') return;
    if (!force && now < endLockedUntil) return;
    endLockedUntil = now + END_LOCK_MS;
    selected = -1;
    grab = null;
    busy = true;
    nextStrike(now);
  }

  // A new try starts with every matchup hidden: what was found belongs to the enemy of the wave it was found on.
  function retry(): void {
    intel.clear();
    restart();
    options.onRetry?.();
  }

  function restart(): void {
    lowerMusic(false);
    endLockedUntil = 0;
    receipt = null;
    fallen = null;
    fight = newFight();
    showWave(0);
    log = [{ kind: 'turn', turn: 1 }];
    toasts = [];
    steps = [];
    arrivals = new WeakMap();
    flight = null;
    acted = null;
    busy = false;
    open = null;
    scroll = 0;
    left = fight.cover;
    selected = -1;
    focused = 0;
    spot = 'hand';
    grab = null;
    pop = null;
    const battle = waves > 1 ? `A battle of ${waves} waves starts with` : 'A fight against';
    announcer.say(
      `${battle} ${art?.name ?? enemy.name}${waves > 1 ? '' : ' starts'}. Each turn lasts ${fight.cover} seconds.`,
    );
  }

  function select(index: number): void {
    selected = index === selected ? -1 : index;
    choice = 'play';
    strip.reveal(selected);
    const card = fight.hand[selected];
    if (!card) return;
    const matchup = knownMatchup(fight, card.damageType);
    const versus = matchup ? MATCHUP_TEXT[matchup] : 'not tried on this enemy yet';
    const effect = isStatus(card)
      ? 'A status card: it acts when it is placed.'
      : `${card.damage} ${card.damageType} damage at the end of the turn, ${versus}.`;
    announcer.say(`${card.name}. Costs ${costOf(fight, card)} Bandwidth. ${effect} ${card.ability.text}`);
  }

  function recycle(): void {
    if (canRecycle(fight) && fight.hand[selected]) apply(recycleCard(fight, selected), 'you', now);
    else announcer.say('The draw pile is empty. There is no card to swap for.');
  }

  function playFrom(index: number, from: { readonly x: number; readonly y: number } | null): void {
    if (!canPlay(fight, index)) {
      announcer.say('That card cannot be placed now.');
      return;
    }
    const events = playCard(fight, index);
    const entry = fight.stage.at(-1);
    if (entry && from) arrivals.set(entry, { from: { x: from.x, y: from.y, scale: 1 }, at: now });
    apply(events, 'you', now);
  }

  function playSelected(): void {
    playFrom(selected, slotOf(selected));
  }

  function heldBox(held: Grab): Box {
    return { x: mouse.x - held.offset.x, y: mouse.y - held.offset.y - HELD_LIFT, scale: 1 };
  }

  // Where a card would land: the next free slot of its lane.
  function landing(card: Card): { readonly lane: Rect; readonly slot: Rect } {
    const status = isStatus(card);
    const taken = fight.stage.filter((entry) => entry.status === status).length;
    return status
      ? { lane: lanes.status, slot: statusSlot(lanes.status, taken) }
      : { lane: lanes.attacks, slot: attackSlot(lanes.attacks, taken) };
  }

  function overStage(): boolean {
    return contains(lanes.panel, mouse.x, mouse.y);
  }

  function drop(held: Grab): void {
    if (overStage()) playFrom(held.index, heldBox(held));
  }

  function takeBackLast(): void {
    if (canTakeBack(fight)) apply(takeBack(fight), 'you', now);
  }

  function lastWaiting(): Rect | null {
    const entry = fight.stage.at(-1);
    if (!entry || !canTakeBack(fight)) return null;
    const box = boxOf(entry);
    return { x: box.x, y: box.y, w: FIGHT_CARD.w, h: FIGHT_CARD.h };
  }

  function outcomeButtons(): OutcomeButton[] {
    const [first, second] = outcomeButtonRects(fight.outcome === 'won');
    const again = { rect: first, label: fight.outcome === 'won' ? 'Fight again' : 'Try again', act: retry };
    const buttons: OutcomeButton[] = [{ ...again, kind: 'neutral' }];
    const { onWin, onBack } = options;
    if (fight.outcome === 'won' && onWin) {
      buttons.push({ rect: second, label: 'Continue', kind: 'confirm', act: () => onWin(fightResult(fight)) });
    } else if (fight.outcome === 'lost' && onBack) {
      buttons.push({ rect: second, label: 'Back to the map', kind: 'neutral', act: onBack });
    }
    return buttons;
  }

  function slotOf(index: number): Rect | null {
    const slot = strip.slots()[index];
    if (!slot) return null;
    const lift = index === selected ? tokens.card['select-lift'] : index === hovered ? tokens.card['hover-lift'] : 0;
    return { ...slot, y: slot.y - lift };
  }

  function popupLayout(): PopupLayout | null {
    const card = fight.hand[selected];
    const slot = slotOf(selected);
    if (!card || !slot) return null;
    const width = POPUP_W - 2 * POPUP_PAD;
    const aka = card.aka.length > 0 ? (wrap(`AKA ${card.aka.join(', ')}`, width)[0] ?? null) : null;
    const ability = wrap(card.ability.text, width);
    const combo = comboLines(card, width);
    const comboH = combo.length > 0 ? combo.length * PIXEL_LINE + S.sm : 0;
    const tags = tagLines(card, width);
    const fixed =
      7 +
      PIXEL_LINE +
      2 +
      tags.length * PIXEL_LINE +
      2 +
      (aka ? PIXEL_LINE + 2 : 0) +
      STAT_H +
      2 * S.sm +
      PIXEL_LINE +
      2;
    const buttons = S.sm + BUTTON_H + LIP + POPUP_PAD;
    const room = slot.y - 3 * S.sm - fixed - (1 + ability.length) * PIXEL_LINE - comboH - S.sm - buttons;
    const flavor = wrap(card.flavor, width).slice(0, Math.max(0, Math.floor(room / PIXEL_LINE)));
    const h = fixed + (1 + ability.length + flavor.length) * PIXEL_LINE + comboH + S.sm + buttons;
    const rect = popupRect(slot, h);
    const playButton = { x: rect.x + POPUP_PAD, y: rect.y + h - POPUP_PAD - LIP - BUTTON_H, w: PLAY_W, h: BUTTON_H };
    const recycleButton = { ...playButton, x: playButton.x + PLAY_W + POPUP_PAD, w: width - PLAY_W - POPUP_PAD };
    return { rect, tags, aka, ability, combo, flavor, play: playButton, recycle: recycleButton };
  }

  function drawBackdrop(ctx: CanvasRenderingContext2D): void {
    fillRect(ctx, play, F.floor);
    if (options.backdrop) {
      const paint = options.backdrop;
      clipTo(ctx, play, () => paint(ctx, play, calm ? 0 : now));
      return;
    }
    fillRect(ctx, { ...play, h: HORIZON }, F.sky);
    for (let star = 0; star < 46; star += 1) {
      fillRect(ctx, { x: play.x + ((star * 97) % play.w), y: (star * 37) % (HORIZON - 8), w: 1, h: 1 }, F.star);
    }
    for (let y = HORIZON + 8, step = 10; y < GRID_H; y += step, step += 5)
      fillRect(ctx, { ...play, y, h: 1 }, gridColor);
    for (const span of FLOOR_SPANS) fillRect(ctx, span, gridColor);
    fillRect(ctx, { ...play, y: HORIZON, h: 1 }, gridColor);
  }

  function shownSeconds(): number {
    return busy || fight.outcome !== 'playing' ? fight.cover : left;
  }

  // Bright is the time left in this turn, dark is the rest of the turn, the blinking end is what the next detection takes, and the hatched end is gone for good.
  function drawTimeBar(ctx: CanvasRenderingContext2D, bar: Rect): void {
    const incoming = Math.min(comingDetection(fight), fight.cover);
    const px = (value: number) => Math.round((bar.w * value) / PLAYER.cover);
    const blink = Math.floor(now / BLINK_MS) % 2 === 0;
    const low = shownSeconds() <= LOW_SECONDS;
    fillRect(ctx, grown(bar, 1), F.ink);
    for (let x = 0; x < bar.w; x += 4) fillRect(ctx, { ...bar, x: bar.x + x, w: Math.min(2, bar.w - x) }, F.off);
    fillRect(ctx, { ...bar, w: px(fight.cover) }, F.cover.deep);
    fillRect(ctx, { ...bar, w: px(shownSeconds()) }, low ? F.damage.base : F.cover.base);
    if (incoming === 0) return;
    const from = px(fight.cover - incoming);
    fillRect(ctx, { ...bar, x: bar.x + from, w: px(fight.cover) - from }, blink ? F.warning.base : F.warning.deep);
  }

  function drawPips(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const card = fight.hand[selected];
    const spending = card && canPlay(fight, selected) ? costOf(fight, card) : 0;
    // The faint dots are the Bandwidth of the next turn: a throttle of the enemy takes some of them away.
    const coming = Math.max(0, PLAYER.bandwidthPerTurn - fight.throttle);
    for (let i = 0; i < PLAYER.bandwidthMax; i += 1) {
      const step = PIP + S.sm;
      const pip = { x: x + (i % PIPS_PER_ROW) * step, y: y + Math.floor(i / PIPS_PER_ROW) * step, w: PIP, h: PIP };
      const well = { x: pip.x + 2, y: pip.y + 2, w: PIP - 4, h: PIP - 4 };
      const dot = { x: pip.x + 4, y: pip.y + 4, w: PIP - 8, h: PIP - 8 };
      const held = i < fight.bandwidth;
      fillRect(ctx, pip, held ? F.bandwidth.base : F.bandwidth.deep);
      if (held && i >= fight.bandwidth - spending) fillRect(ctx, well, F.strong);
      if (!held) fillRect(ctx, well, F.ink);
      if (!held && i < fight.bandwidth + coming) fillRect(ctx, dot, F.bandwidth.deep);
    }
  }

  function drawDeck(ctx: CanvasRenderingContext2D): void {
    const { x } = deckPile;
    const y = deckPile.y + (pressed === 'deck' ? 1 : 0);
    const edge = contains(deckKey, mouse.x, mouse.y) || open === 'deck' ? F.bandwidth.light : F.bandwidth.base;
    const count = fight.drawPile.length;
    const layers = Math.min(DECK_MAX_LAYERS, Math.ceil(count / DECK_CARDS_PER_LAYER));
    for (let layer = 0; layer < layers; layer += 1) {
      fillRect(ctx, { x, y: y + DECK.h + layer * 2, w: DECK.w, h: 1 }, F.bandwidth.base);
      fillRect(ctx, { x, y: y + DECK.h + layer * 2 + 1, w: DECK.w, h: 1 }, F.ink);
    }
    fillRect(ctx, { x, y, w: DECK.w, h: DECK.h }, F.ink);
    fillRect(ctx, { x: x + 1, y: y + 1, w: DECK.w - 2, h: DECK.h - 2 }, edge);
    fillRect(ctx, { x: x + 3, y: y + 3, w: DECK.w - 6, h: DECK.h - 6 }, F.ink);
    drawText(ctx, `${count}`, x + DECK.w / 2, y + (DECK.h - BODY) / 2, 'body', F.strong, 'center');
    if (ringOn('deck')) drawFocusRing(ctx, deckPile);
  }

  function keyState(id: string, rect: Rect, enabled = true): KeyState {
    if (!enabled) return 'disabled';
    if (pressed === id) return 'pressed';
    return contains(rect, mouse.x, mouse.y) ? 'hover' : 'idle';
  }

  // The focus of the keyboard is in the open popout or details popup, when there is one, and nowhere else.
  function ringOn(where: Spot): boolean {
    return spot === where && !open && selected < 0 && !busy;
  }

  function drawIconKey(ctx: CanvasRenderingContext2D, rect: Rect, id: string, icon: IconName, color: string): void {
    const face = drawKey(ctx, rect, keyState(id, rect));
    drawIcon(ctx, icon, face.x + (face.w - ICON_SIZE) / 2, face.y + (face.h - ICON_SIZE) / 2, color);
    if ((id === 'close' && open !== 'deck') || ((id === 'intel' || id === 'terminal') && ringOn(id)))
      drawFocusRing(ctx, face);
  }

  function drawRail(ctx: CanvasRenderingContext2D, rail: Rect): void {
    const numberX = railX + ICON_SIZE + S.sm + 3;
    const doomed = comingDetection(fight) >= fight.cover;
    const hurt = now - hurtAt < HURT_MS;
    const timeColor = doomed || shownSeconds() <= LOW_SECONDS ? F.damage.light : F.cover.light;
    let y = rail.y + S.sm + 2;
    fillRect(ctx, rail, F.surface);
    fillRect(ctx, { x: rail.x + rail.w - 1 - EDGE, y: rail.y, w: EDGE, h: rail.h }, F.frame.edge);
    fillRect(ctx, { x: rail.x + rail.w - 1, y: rail.y, w: 1, h: rail.h }, F.ink);
    drawText(ctx, `TURN ${fight.turn}`, rail.x + rail.w / 2, y, 'label', F.strong, 'center');
    y += LABEL + S.sm;

    fillRect(ctx, { x: railX - 1, y, w: railW + 2, h: 22 }, hurt ? F.damage.deep : F.ink);
    drawIcon(ctx, 'hourglass', railX + 3, y + 5, timeColor);
    drawIcon(ctx, sandIcon(shownSeconds(), PLAYER.cover, LAST_SECONDS), railX + 3, y + 5, F.sand);
    pixelText(ctx, `${Math.ceil(shownSeconds())}`, numberX, y + 4, timeColor, 2);
    y += 22 + S.sm;
    drawTimeBar(ctx, { x: railX, y, w: railW, h: 6 });
    y += 6 + S.lg;

    drawIcon(ctx, 'bandwidth', railX + 3, y + 1, F.bandwidth.base);
    pixelText(ctx, `${fight.bandwidth}`, numberX, y, F.bandwidth.light, 2);
    y += 14 + S.sm;
    drawPips(ctx, railX, y);
    y += 2 * PIP + S.sm + S.lg;

    const bonus = turnBonus(fight.turn)?.amount ?? 0;
    drawIcon(ctx, 'cookie', railX + 3, y, F.cookies.base);
    pixelText(ctx, `+${bonus}`, numberX, y + 3, F.cookies.base);
    drawDeck(ctx);

    const ready = !busy && now >= endLockedUntil;
    const face = drawKey(ctx, endButton, keyState('end', endButton, ready));
    const top = face.y + Math.round((face.h - BODY) / 2);
    drawText(ctx, 'END TURN', face.x + face.w / 2, top, 'body', ready ? F.key.text : F.key.offText, 'center');
    if (ringOn('end')) drawFocusRing(ctx, face);
  }

  // The chip of a move is beside the enemy only while the enemy makes that move: it is what happens now, not a state of the fight.
  function drawActed(ctx: CanvasRenderingContext2D, right: number, y: number): void {
    if (!acted || fight.outcome === 'won' || fight.fallen) return;
    const age = now - acted.at;
    if (age < 0 || age >= MOVE_SHOWN_MS) return;
    const leaving = MOVE_SHOWN_MS - age;
    ctx.globalAlpha = calm || leaving >= MOVE_FADE_MS ? 1 : leaving / MOVE_FADE_MS;
    drawMove(ctx, acted.move, right, y);
    ctx.globalAlpha = 1;
  }

  function drawMove(ctx: CanvasRenderingContext2D, move: EnemyMove | null, right: number, y: number): void {
    if (!move) return;
    const look = moveLook(move);
    const textW = look.text ? 3 + textWidth(look.text, 'body') : 0;
    const w = 3 + ICON_SIZE + textW + (look.each ? 2 + ICON_SIZE : 0) + (look.text ? 4 : 3);
    const beside = { x: right - w, y, w, h: BODY };
    const clear = grown(plateFrame, 1 + S.sm);
    const hit = beside.x < clear.x + clear.w && beside.y < clear.y + clear.h;
    const chip = hit ? { ...beside, y: clear.y + clear.h } : beside;
    fillRect(ctx, grown(chip, 1), F.ink);
    fillPanel(ctx, chip, look.chip);
    drawIcon(ctx, look.icon, chip.x + 3, chip.y + 1, F.ink);
    if (look.text) drawText(ctx, look.text, chip.x + 3 + ICON_SIZE + 3, chip.y, 'body', F.ink);
    if (look.each) drawIcon(ctx, 'card', chip.x + 3 + ICON_SIZE + textW + 2, chip.y + 1, F.ink);
  }

  function drawBent(ctx: CanvasRenderingContext2D, image: CanvasImageSource, body: Rect, reach: number): void {
    const w = body.w + 2 * reach;
    for (let row = 0; row < body.h + 2 * reach; row += 1) {
      const x = body.x - reach + swayShift(now / 1000, row - reach, body.h, unit);
      ctx.drawImage(image, 0, row, w, 1, x, body.y - reach + row, w, 1);
    }
  }

  function drawFoe(
    ctx: CanvasRenderingContext2D,
    body: Rect,
    struck: boolean,
    bent: boolean,
    frame: { image: HTMLImageElement; sx: number } | null = null,
  ): void {
    if (finale) {
      ctx.globalAlpha = fight.hp === 0 ? DOWN_ALPHA : 1;
      finale.draw(ctx, body.x, body.y, now / 1000, fight.hp / enemy.hp, struck);
      ctx.globalAlpha = 1;
      return;
    }
    if (picture) {
      const image = struck ? picture.flash : picture.image;
      if (!image) return;
      ctx.globalAlpha = fight.hp === 0 ? DOWN_ALPHA : 1;
      if (bent) {
        if (picture.shadow) drawBent(ctx, picture.shadow, body, SHADOW_REACH);
        drawBent(ctx, image, body, 0);
      } else if (frame) {
        if (picture.shadow) ctx.drawImage(picture.shadow, body.x - SHADOW_REACH, body.y - SHADOW_REACH);
        ctx.drawImage(frame.image, frame.sx, 0, size, size, body.x, body.y, body.w, body.h);
      } else {
        const whole = body.w === size;
        const moving = !calm && whole && face && fight.hp > 0 ? face : undefined;
        if (picture.shadow && whole) ctx.drawImage(picture.shadow, body.x - SHADOW_REACH, body.y - SHADOW_REACH);
        if (moving && rattling(moving, now / 1000)) drawRattled(ctx, moving, image, body, now / 1000);
        else ctx.drawImage(image, body.x, body.y, body.w, body.h);
        if (moving) drawFace(ctx, moving, image, body, now / 1000);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const cell = body.w / 4;
    fillRect(ctx, grown(body, 1), F.ink);
    fillRect(ctx, body, struck ? F.strong : fight.hp === 0 ? F.surface : F.shield.deep);
    for (let line = cell; line < body.w; line += cell) {
      fillRect(ctx, { x: body.x, y: body.y + line, w: body.w, h: 1 }, F.ink);
      fillRect(ctx, { x: body.x + line, y: body.y, w: 1, h: body.h }, F.ink);
    }
    const slit = { x: body.x + 1.5 * cell, y: body.y + cell + 2, w: cell, h: 2 * cell - 4 };
    fillRect(ctx, slit, fight.hp === 0 ? F.ink : F.shield.light);
  }

  function drawEnemy(ctx: CanvasRenderingContext2D): void {
    if (!calm && (fight.outcome === 'won' || fight.fallen) && fallen) {
      const sheets = fallen;
      const seconds = (now - endedAt) / 1000;
      if (!fight.fallen && !falling()) return;
      clipTo(ctx, play, () => {
        if (finale) drawCrumble(ctx, sheets, foe, seconds);
        else if (art) {
          const gone = animFrame(anims, 'defeat', size, seconds * 1000);
          if (gone) ctx.drawImage(gone.image, gone.sx, 0, size, size, foe.x, foe.y, foe.w, foe.h);
          else drawDefeat(ctx, art.defeat, sheets, foe, seconds, unit, fleeSide(art.id));
        }
      });
      return;
    }
    const dive = (now - stoopAt) / 1000;
    const sheets =
      picture?.image && picture.flash && picture.trail
        ? { normal: picture.image, flash: picture.flash, trail: picture.trail }
        : null;
    if (!calm && sheets && stooping(dive) && fight.hp > 0) {
      clipTo(ctx, play, () => drawStoop(ctx, sheets, foe, dive));
      return;
    }
    const hit = pop ? now - pop.at : -1;
    const hurt = calm || fight.hp === 0 ? null : animFrame(anims, 'hit', size, hit);
    const acting = calm || hurt || stoopAt === actAt ? null : animFrame(anims, 'attack', size, now - actAt);
    const frame = hurt ?? acting;
    const drop = calm || stoopAt === actAt || acting ? 0 : lungeDrop((now - actAt) / ACT_MS, unit);
    const struck = !frame && hit >= 0 && hit < tokens.timing['hitstop-big'];
    const shake = calm || frame ? 0 : shakeShift(hit, unit);
    const idle = !calm && fight.hp > 0 && drop === 0 && shake === 0 && !frame;
    const shift = idle ? idleShift(motion, now / 1000, unit) : { x: shake, y: 0 };
    const body = { ...foe, x: foe.x + shift.x, y: foe.y + drop + shift.y };
    drawFoe(ctx, body, struck, idle && motion === 'sway', frame);
  }

  // One mark for each wave of the battle, above the plate: fallen enemies dim, this one bright, the coming ones dark.
  function drawWaves(ctx: CanvasRenderingContext2D, right: number, y: number): void {
    const { wave, of } = waveOf(fight);
    if (of < 2) return;
    for (let at = 1; at <= of; at += 1) {
      const x = right - (of - at + 1) * (WAVE_MARK.w + 2) + 2;
      const color = at < wave ? F.muted : at === wave ? F.damage.base : F.off;
      fillRect(ctx, { x: x - 1, y: y - 1, w: WAVE_MARK.w + 2, h: WAVE_MARK.h + 2 }, F.ink);
      fillRect(ctx, { x, y, ...WAVE_MARK }, color);
    }
  }

  function drawPlate(ctx: CanvasRenderingContext2D): void {
    const frame = plateFrame;
    const plate = grown(frame, -PLATE_PAD);
    const right = plate.x + plate.w;
    drawActed(ctx, foe.x - SHADOW_REACH - S.sm, foe.y + S.md);
    ctx.globalAlpha = TOAST_ALPHA;
    fillPanel(ctx, frame, F.ink);
    ctx.globalAlpha = 1;
    drawEdge(ctx, frame);
    pixelText(ctx, title, plate.x, plate.y + 2, F.strong);
    drawWaves(ctx, right, frame.y - WAVE_MARK.h - 2);
    if (fight.shield > 0) {
      const amount = `${fight.shield}`;
      drawText(ctx, amount, right, plate.y - 1, 'body', F.shield.light, 'right');
      drawIcon(ctx, 'shield', right - textWidth(amount, 'body') - 2 - ICON_SIZE, plate.y, F.shield.light);
    }
    // A decoy waits for the next attack card, so it stays beside the name until a card lands on it.
    if (fight.decoy) {
      const shieldW = fight.shield > 0 ? textWidth(`${fight.shield}`, 'body') + 2 + ICON_SIZE + S.sm : 0;
      drawIcon(ctx, 'decoy', right - shieldW - ICON_SIZE, plate.y, F.shield.light);
    }
    const bar = { x: plate.x, y: plate.y + ICON_SIZE + 3, w: plate.w - PLATE_HP_W, h: 6 };
    const shieldW = Math.min(bar.w, Math.round((bar.w * fight.shield) / enemy.hp));
    fillRect(ctx, bar, F.off);
    fillRect(ctx, { ...bar, w: Math.round((bar.w * fight.hp) / enemy.hp) }, F.damage.base);
    fillRect(ctx, { x: bar.x, y: bar.y - 2, w: shieldW, h: 2 }, F.shield.base);
    drawText(ctx, `${fight.hp}`, right, bar.y - 4, 'body', F.damage.light, 'right');

    if (!pop || now - pop.at > POP_MS || now < pop.at) return;
    const age = now - pop.at;
    const rise = calm ? 0 : Math.round((age / POP_MS) * 12);
    const at = { x: foe.x + foe.w + S.md, y: foe.y + 16 - rise };
    if (calm) ctx.globalAlpha = Math.min(1, (POP_MS - age) / MOVE_FADE_MS);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      drawText(ctx, pop.text, at.x + dx, at.y + dy, 'display', F.ink);
    }
    drawText(ctx, pop.text, at.x, at.y, 'display', pop.color);
    ctx.globalAlpha = 1;
  }

  function drawCard(ctx: CanvasRenderingContext2D, card: Card, box: Box, state: FightCardState): void {
    if (box.scale === 1) {
      drawFightCard(ctx, card, box.x, box.y, state);
      return;
    }
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.scale(box.scale, box.scale);
    drawFightCard(ctx, card, 0, 0, state);
    ctx.restore();
  }

  function stagedState(entry: Staged): FightCardState {
    const cut = entry.setup.some((p) => p.discount > 0) && entry.cost < entry.card.cost;
    const boost = entry.setup.reduce((sum, p) => sum + p.bonus, 0);
    const base = { cost: entry.cost, affordable: true, timeMs: calm ? 0 : now, cut, boost };
    if (entry.status) return { ...base, matchup: null, status: true };
    const order = fight.stage.filter((other) => !other.status).indexOf(entry) + 1;
    return { ...base, matchup: knownMatchup(fight, entry.card.damageType), order };
  }

  function drawLane(ctx: CanvasRenderingContext2D, lane: Rect, edge: string, icon: IconName, color: string): void {
    const mark = ICON_SIZE * WATERMARK.scale;
    outline(ctx, lane, edge, DASH);
    ctx.save();
    ctx.globalAlpha = WATERMARK.alpha;
    ctx.translate(lane.x + Math.round((lane.w - mark) / 2), lane.y + Math.round((lane.h - mark) / 2));
    ctx.scale(WATERMARK.scale, WATERMARK.scale);
    drawIcon(ctx, icon, 0, 0, color);
    ctx.restore();
  }

  // A status card flashes as it lands and then stays dim: it is done. An attack card that waits has a red edge.
  // A card stays lit with a blinking gold edge while what it gave still waits for an attack card, so stacked effects are seen.
  function drawStaged(ctx: CanvasRenderingContext2D, entry: Staged): void {
    const to = boxOf(entry);
    const arrival = arrivals.get(entry);
    const age = arrival ? now - arrival.at : PLACE_MS + ZAP_MS;
    const box = age < PLACE_MS && !calm ? mix(arrival?.from ?? to, to, age / PLACE_MS) : to;
    const area = { x: box.x, y: box.y, w: FIGHT_CARD.w * box.scale, h: FIGHT_CARD.h * box.scale };
    const charged = !busy && isCharged(fight, entry);
    const glow = Math.floor(now / BLINK_MS) % 2 === 0 ? F.cookies.light : F.cookies.base;
    if (!entry.status && !busy) outline(ctx, grown(area, 1), F.damage.base);
    if (charged && age >= PLACE_MS) outline(ctx, grown(area, entry.status ? 1 : 2), glow);
    if (calm && age < PLACE_MS) ctx.globalAlpha = Math.max(0, age / PLACE_MS);
    drawCard(ctx, entry.card, box, stagedState(entry));
    ctx.globalAlpha = 1;
    if (!entry.status) return;
    const landed = age - PLACE_MS;
    if (landed >= ZAP_MS && !charged) dimRect(ctx, area, SPENT_DIM);
    if (landed < 0 || landed >= ZAP_MS) return;
    if (!calm) outline(ctx, grown(area, 1 + Math.round((landed / ZAP_MS) * 6)), F.cookies.base);
    ctx.globalAlpha = 0.8 * (1 - landed / ZAP_MS);
    fillRect(ctx, area, F.strong);
    ctx.globalAlpha = 1;
  }

  function drawStage(ctx: CanvasRenderingContext2D, bare = false): void {
    ctx.globalAlpha = STAGE_ALPHA;
    fillRect(ctx, lanes.panel, F.surface);
    ctx.globalAlpha = 1;
    drawEdge(ctx, lanes.panel);
    drawLane(ctx, lanes.status, F.cookies.deep, 'bolt', F.cookies.base);
    drawLane(ctx, lanes.attacks, F.damage.deep, 'damage', F.damage.base);
    if (bare) return;
    for (const entry of fight.stage) {
      const gone = entry.done && !entry.status;
      if (!gone && flight?.entry !== entry) drawStaged(ctx, entry);
    }
  }

  // While a card is held, its lane lights up. Over the stage, the slot it would take shows, with a few words on what a drop does.
  function drawDropTarget(ctx: CanvasRenderingContext2D, held: Grab): void {
    const card = fight.hand[held.index];
    if (!card) return;
    const able = canPlay(fight, held.index);
    const cost = costOf(fight, card);
    const color = !able ? F.muted : isStatus(card) ? F.cookies.base : F.damage.base;
    const { lane, slot } = landing(card);
    outline(ctx, lane, color);
    outline(ctx, grown(lane, -1), color);
    if (!overStage()) return;
    const label = able ? `DROP TO PLAY FOR ${cost}` : cost > fight.bandwidth ? `NEEDS ${cost} BANDWIDTH` : 'STAGE FULL';
    const w = textWidth(label, 'body') + 2 * S.md;
    const chip = {
      x: lanes.panel.x + Math.round((lanes.panel.w - w) / 2),
      y: lanes.panel.y - BODY - S.sm,
      w,
      h: BODY + 2,
    };
    if (able) {
      ctx.globalAlpha = DROP_ALPHA;
      fillRect(ctx, slot, color);
      ctx.globalAlpha = 1;
      outline(ctx, slot, F.strong, DASH);
    }
    fillRect(ctx, grown(chip, 1), F.ink);
    fillPanel(ctx, chip, able ? color : F.raised);
    drawText(ctx, label, chip.x + chip.w / 2, chip.y + 1, 'body', able ? F.ink : F.text, 'center');
  }

  function drawHeld(ctx: CanvasRenderingContext2D, held: Grab): void {
    const card = fight.hand[held.index];
    if (!card) return;
    const box = heldBox(held);
    fillRect(ctx, { x: box.x, y: box.y + HELD_LIFT, w: FIGHT_CARD.w, h: FIGHT_CARD.h + tokens.shadow.rest }, F.ink);
    drawFightCard(ctx, card, box.x, box.y, cardState(card));
  }

  function drawFlight(ctx: CanvasRenderingContext2D): void {
    if (!flight) return;
    const target = { x: mid - Math.round((FIGHT_CARD.w * STRIKE_SCALE) / 2), y: foe.y, scale: STRIKE_SCALE };
    const done = (now - flight.at) / STRIKE_MS;
    if (calm) ctx.globalAlpha = Math.max(0, Math.min(1, 1 - done));
    drawCard(ctx, flight.entry.card, calm ? flight.from : mix(flight.from, target, done), stagedState(flight.entry));
    ctx.globalAlpha = 1;
  }

  function logVisuals(ctx: CanvasRenderingContext2D, area: { x: number; w: number }): Visual[] {
    const first = area.x + S.md;
    const width = area.w - 2 * S.md;
    const visuals: Visual[] = [];
    let last: Side | null = null;
    for (const row of log) {
      if (row.kind === 'turn') {
        const title = `TURN ${row.turn}`;
        const titleW = textWidth(title, 'label') + 2 * S.md;
        visuals.push({
          h: BODY + S.xs,
          draw(y) {
            fillRect(ctx, { x: first, y: y + BODY / 2, w: width, h: 1 }, F.line);
            fillRect(ctx, { x: first + (width - titleW) / 2, y, w: titleW, h: BODY }, F.surface);
            drawText(ctx, title, first + width / 2, y, 'label', F.muted, 'center');
          },
        });
        last = null;
        continue;
      }
      const { side, color } = row;
      const tint = side === 'you' ? F.bandwidth.base : F.warning.base;
      const opens = side !== last;
      if (opens && last !== null) {
        visuals.push({
          h: BLOCK_GAP,
          draw: (y) => fillRect(ctx, { x: first, y: y + 2, w: width, h: 1 }, F.raised),
        });
      }
      wrapText(row.text, 'body', width - TAG_W).forEach((text, i) => {
        visuals.push({
          h: BODY,
          draw(y) {
            fillRect(ctx, { x: first, y, w: 2, h: BODY }, tint);
            if (opens && i === 0) {
              fillRect(ctx, { x: first + 2, y: y + 1, w: TAG_W - S.md, h: BODY - 2 }, tint);
              drawText(
                ctx,
                side === 'you' ? 'YOU' : 'ENEMY',
                first + 2 + (TAG_W - S.md) / 2,
                y,
                'body',
                F.ink,
                'center',
              );
            }
            drawText(ctx, text, first + TAG_W, y, 'body', color);
          },
        });
      });
      last = side;
    }
    return visuals;
  }

  function drawToasts(ctx: CanvasRenderingContext2D): void {
    let bottom = toastArea.y + toastArea.h;
    for (const toast of [...toasts].reverse()) {
      const h = toast.lines.length * BODY + 2;
      const box = { x: toastArea.x, y: bottom - h, w: toastArea.w, h };
      ctx.globalAlpha = TOAST_ALPHA;
      fillPanel(ctx, box, F.ink);
      ctx.globalAlpha = 1;
      fillRect(ctx, { ...box, w: 2 }, toast.side === 'you' ? F.bandwidth.base : F.warning.base);
      toast.lines.forEach((line, i) => {
        drawText(ctx, line, box.x + 2 + S.sm, box.y + 1 + i * BODY, 'body', toast.color);
      });
      bottom = box.y - 3;
    }
  }

  function closeKey(rect: Rect): Rect {
    return { x: rect.x + rect.w - EDGE - S.sm - KEY.w, y: rect.y + EDGE + 2, w: KEY.w, h: KEY.h - 2 };
  }

  function drawPopout(ctx: CanvasRenderingContext2D, rect: Rect, title: string, icon: IconName, color: string): void {
    dimRect(ctx, play, SCRIM);
    fillRect(ctx, grown(rect, 1), F.ink);
    fillPanel(ctx, rect, F.surface);
    drawEdge(ctx, rect);
    fillRect(ctx, { x: rect.x + EDGE, y: rect.y + EDGE, w: rect.w - 2 * EDGE, h: HEAD_H - EDGE }, F.ink);
    drawIcon(ctx, icon, rect.x + EDGE + S.md, rect.y + EDGE + Math.round((HEAD_H - EDGE - ICON_SIZE) / 2), color);
    const top = rect.y + EDGE + Math.round((HEAD_H - EDGE - LABEL) / 2);
    drawText(ctx, title, rect.x + EDGE + S.md + ICON_SIZE + S.md, top, 'label', F.strong);
    drawIconKey(ctx, closeKey(rect), 'close', 'close', F.strong);
  }

  // The newest line is at the bottom. The bar is drawn here, in the colors of the screen, and it can be dragged.
  function drawTerminal(ctx: CanvasRenderingContext2D): void {
    drawPopout(ctx, TERMINAL, 'TERMINAL', 'terminal', F.bandwidth.light);
    const visuals = logVisuals(ctx, termView);
    listTotal = visuals.reduce((sum, visual) => sum + visual.h, 0);
    scroll = clampScroll(scroll, listTotal, termView.h);
    clipTo(ctx, termView, () => {
      let y = listTotal < termView.h ? termView.y : termView.y + termView.h - listTotal + scroll;
      for (const visual of visuals) {
        if (y + visual.h > termView.y && y < termView.y + termView.h) visual.draw(y);
        y += visual.h;
      }
    });
    drawScrollBar(ctx);
  }

  function drawScrollBar(ctx: CanvasRenderingContext2D): void {
    fillRect(ctx, grown(track, 1), F.frame.edge);
    fillRect(ctx, track, F.ink);
    const bar = scrollBar(listTotal, termView.h, scroll, track.h);
    if (!bar) return;
    const thumb = { x: track.x, y: track.y + bar.top, w: track.w, h: bar.h };
    fillRect(ctx, thumb, F.bandwidth.base);
    fillRect(ctx, { ...thumb, w: EDGE }, F.bandwidth.light);
    fillRect(ctx, { ...thumb, h: EDGE }, F.bandwidth.light);
    fillRect(ctx, { ...thumb, x: thumb.x + thumb.w - EDGE, w: EDGE }, F.bandwidth.deep);
    fillRect(ctx, { ...thumb, y: thumb.y + thumb.h - EDGE, h: EDGE }, F.bandwidth.deep);
  }

  function seenMoves(): readonly EnemyMove[] {
    return enemy.moves.slice(0, Math.min(fight.moveIndex, enemy.moves.length));
  }

  function intelRect(): Rect {
    const types = DAMAGE_TYPES.length * (BODY + INTEL_GAP) - INTEL_GAP;
    const moves = LABEL + S.xs + Math.max(1, seenMoves().length) * BODY;
    const h = HEAD_H + S.md + 2 * BODY + S.md + types + S.md + moves + S.md + EDGE;
    return { x: play.x + Math.round((play.w - INTEL_W) / 2), y: TERMINAL.y, w: INTEL_W, h };
  }

  function drawIntel(ctx: CanvasRenderingContext2D): void {
    const rect = intelRect();
    const moves = seenMoves();
    const x = rect.x + EDGE + S.md;
    const w = rect.w - 2 * (EDGE + S.md);
    let y = rect.y + HEAD_H + S.md;
    drawPopout(ctx, rect, 'INTEL', 'detect', F.cookies.base);
    drawFoe(ctx, { x, y: y + 2, w: 24, h: 24 }, false, false);
    drawText(ctx, title, x + 24 + S.md, y, 'label', F.strong);
    const shield = fight.shield > 0 ? `  +${fight.shield} SHIELD` : '';
    drawText(ctx, `${fight.hp} / ${enemy.hp} HP${shield}`, x + 24 + S.md, y + BODY, 'body', F.damage.light);
    drawMove(ctx, nextMove(fight), x + w, y + Math.round(BODY / 2));
    y += 2 * BODY + S.md;
    for (const type of DAMAGE_TYPES) {
      const row = { x, y, w, h: BODY };
      const matchup = knownMatchup(fight, type);
      fillPanel(ctx, row, F.ink);
      fillRect(ctx, { ...row, w: 4 }, TYPE_COLORS[type]?.fill ?? F.line);
      drawText(ctx, TYPE_NAME.get(type) ?? type, row.x + 4 + S.sm, row.y, 'body', F.text);
      const label = matchup ? MATCHUP_LABEL[matchup] : '?';
      drawText(ctx, label, row.x + row.w - S.sm, row.y, 'body', matchupColor(matchup), 'right');
      if (matchup) drawMark(ctx, row.x + row.w - S.sm - textWidth(label, 'body') - 11, row.y + 4, matchup);
      y += BODY + INTEL_GAP;
    }
    y += S.md - INTEL_GAP;
    fillPanel(ctx, { x, y, w, h: rect.y + rect.h - EDGE - S.sm - y }, F.surface);
    drawText(ctx, 'MOVES SEEN', x, y, 'label', F.muted);
    y += LABEL + S.xs;
    if (moves.length === 0) drawText(ctx, 'None yet', x, y, 'body', F.offText);
    for (const move of moves) {
      const look = moveLook(move);
      drawIcon(ctx, look.icon, x, y + 1, look.light);
      drawText(ctx, move.name, x + ICON_SIZE + S.sm, y, 'body', F.text);
      drawText(ctx, look.effect, x + w, y, 'body', look.light, 'right');
      y += BODY;
    }
  }

  function cardState(card: Card): FightCardState {
    const cost = costOf(fight, card);
    const status = isStatus(card);
    const matchup = status ? null : knownMatchup(fight, card.damageType);
    const setup = setupFor(fight, card);
    const locked = !status && fight.locked === card.damageType;
    const state = { cost, affordable: cost <= fight.bandwidth, matchup, timeMs: calm ? 0 : now, status, locked };
    return { ...state, cut: setup.discount > 0, boost: setup.bonus };
  }

  function drawHand(ctx: CanvasRenderingContext2D): void {
    const hand = regions.hand;
    clipTo(ctx, hand, () => {
      for (const i of drawOrder(fight.hand.length, selected)) {
        const rect = slotOf(i);
        const card = fight.hand[i];
        if (!rect || !card) continue;
        if (grab?.held && grab.index === i) {
          outline(ctx, rect, F.muted, DASH);
          continue;
        }
        fillRect(ctx, { ...rect, y: strip.slots()[i]?.y ?? rect.y, h: rect.h + tokens.shadow.rest }, F.ink);
        drawFightCard(ctx, card, rect.x, rect.y, cardState(card));
        if (i === focused && ringOn('hand')) drawFocusRing(ctx, rect);
      }
    });
    if (!busy) {
      fight.hand.forEach((card, i) => {
        const rect = slotOf(i);
        const hints = rect && !(grab?.held && grab.index === i) ? comboHints(fight, card) : [];
        if (rect && hints.length > 0) drawComboBadge(ctx, rect, hints);
      });
    }
    const more = strip.more();
    drawMoreTabs(ctx, hand, more.left, more.right);
    if (busy) dimRect(ctx, hand);
  }

  // What the details popup and the deck popout say of a card: name, tags, cost, damage, type, what is known of the type, and the ability.
  function drawDetails(
    ctx: CanvasRenderingContext2D,
    card: Card,
    at: { readonly x: number; readonly y: number; readonly w: number },
    parts: Details,
    cost: number,
  ): void {
    const rarity = rarityOf(card);
    const { x } = at;
    const status = isStatus(card);
    const matchup = knownMatchup(fight, card.damageType);
    const type = TYPE_COLORS[card.damageType];
    const typeName = TYPE_NAME.get(card.damageType) ?? card.damageType;
    let y = at.y;
    const line = (text: string, color: string, indent = 0) => {
      pixelText(ctx, text, x + indent, y, color);
      y += PIXEL_LINE;
    };
    line(card.name, F.strong);
    y += 2;
    for (const [i, text] of parts.tags.entries()) {
      if (i === 0) pixelText(ctx, rarity.name, x, y, rarity.light);
      line(i === 0 ? text.slice(rarity.name.length) : text, F.muted, i === 0 ? pixelWidth(rarity.name) + 1 : 0);
    }
    y += 2;
    if (parts.aka) {
      line(parts.aka, F.muted);
      y += 2;
    }
    fillRect(ctx, { x: x - 2, y, w: at.w + 4, h: STAT_H }, F.ink);
    const damage = card.turns > 1 ? `${card.damage} ×${card.turns} TURNS` : `${card.damage} AT END`;
    drawIcon(ctx, 'bandwidth', x + 1, y + 2, F.bandwidth.light);
    pixelText(ctx, `${cost}`, x + 1 + ICON_SIZE + 3, y + 5, F.bandwidth.light);
    drawIcon(ctx, status ? 'bolt' : 'damage', x + 34, y + 2, status ? F.cookies.base : F.damage.base);
    pixelText(
      ctx,
      status ? 'ACTS AT ONCE' : damage,
      x + 34 + ICON_SIZE + 3,
      y + 5,
      status ? F.cookies.light : F.damage.light,
    );
    y += STAT_H + S.sm;
    const chipW = pixelWidth(typeName) + 6;
    fillRect(ctx, { x, y: y - 2, w: chipW, h: PIXEL_LINE + 2 }, type?.fill ?? F.line);
    pixelText(ctx, typeName, x + 3, y, type?.text ?? F.ink);
    if (!status) {
      drawMark(ctx, x + chipW + S.sm, y, matchup);
      const known = matchup ? MATCHUP_LABEL[matchup] : MATCHUP_UNKNOWN;
      pixelText(ctx, known, x + chipW + S.sm + 11, y, matchupColor(matchup));
    }
    y += PIXEL_LINE + 2 + S.sm;
    line(card.ability.name, F.accent);
    for (const text of parts.ability) line(text, F.text);
    if (parts.combo.length > 0) {
      y += S.sm;
      for (const [i, text] of parts.combo.entries()) line(text, i === 0 ? F.cookies.light : F.text);
    }
    y += S.sm;
    for (const text of parts.flavor) line(text, F.muted);
  }

  function deckCell(index: number): Rect {
    const up = maxScroll(deckTotal, deckView.h) - clampScroll(scroll, deckTotal, deckView.h);
    return {
      x: deckView.x + deckPad + (index % DECK_COLUMNS) * DECK_STEP.x,
      y: deckView.y + S.sm - up + Math.floor(index / DECK_COLUMNS) * DECK_STEP.y,
      ...MINI,
    };
  }

  function deckAt(x: number, y: number): number {
    if (!contains(deckView, x, y)) return -1;
    return loadout.findIndex((_, index) => contains(deckCell(index), x, y));
  }

  // For each card of the list, true while a copy of it is still in the draw pile.
  function toDraw(): boolean[] {
    const left = new Map<Card, number>();
    for (const card of fight.drawPile) left.set(card, (left.get(card) ?? 0) + 1);
    return loadout.map((card) => {
      const copies = left.get(card) ?? 0;
      left.set(card, copies - 1);
      return copies > 0;
    });
  }

  function pick(index: number, bring: boolean): void {
    const card = loadout[index];
    if (!card || index === picked) return;
    picked = index;
    const where = toDraw()[index] ? 'Still in the deck.' : 'Already drawn.';
    announcer.say(`${card.name}. ${where} Costs ${card.cost} Bandwidth. ${card.ability.text}`);
    if (!bring) return;
    const most = maxScroll(deckTotal, deckView.h);
    const top = Math.floor(index / DECK_COLUMNS) * DECK_STEP.y;
    const up = most - clampScroll(scroll, deckTotal, deckView.h);
    scroll = clampScroll(
      most - Math.max(top + MINI.h + 2 * S.sm - deckView.h, Math.min(top, up)),
      deckTotal,
      deckView.h,
    );
  }

  function deckDetails(card: Card, width: number): Details {
    const tags = tagLines(card, width);
    const aka = card.aka.length > 0 ? (wrap(`AKA ${card.aka.join(', ')}`, width)[0] ?? null) : null;
    const ability = wrap(card.ability.text, width);
    const combo = comboLines(card, width);
    const used =
      7 +
      (1 + tags.length + 1 + 1 + ability.length + combo.length) * PIXEL_LINE +
      (combo.length > 0 ? S.sm : 0) +
      6 +
      (aka ? PIXEL_LINE + 2 : 0) +
      STAT_H +
      3 * S.sm +
      POPUP_PAD;
    const room = Math.max(0, Math.floor((detailPane.h - used) / PIXEL_LINE));
    return { tags, aka, ability, combo, flavor: wrap(card.flavor, width).slice(0, room) };
  }

  // The whole deck, small. A card that is no longer in the draw pile is dark. The card under the pointer or the focus is described on the left.
  function drawLoadout(ctx: CanvasRenderingContext2D): void {
    const waits = toDraw();
    const title = `DECK  ${fight.drawPile.length} / ${loadout.length}`;
    drawPopout(ctx, TERMINAL, title, 'card', F.bandwidth.light);
    listTotal = deckTotal;
    scroll = clampScroll(scroll, deckTotal, deckView.h);
    clipTo(ctx, deckView, () => {
      loadout.forEach((card, index) => {
        const cell = deckCell(index);
        if (cell.y + cell.h <= deckView.y || cell.y >= deckView.y + deckView.h) return;
        const status = isStatus(card);
        const matchup = status ? null : knownMatchup(fight, card.damageType);
        const state = { cost: card.cost, affordable: true, matchup, timeMs: calm ? 0 : now, status };
        drawCard(ctx, card, { x: cell.x, y: cell.y, scale: STATUS_SCALE }, state);
        if (!waits[index]) dimRect(ctx, cell, DRAWN_DIM);
        if (index === picked) drawFocusRing(ctx, cell);
      });
    });
    if (maxScroll(deckTotal, deckView.h) > 0) drawScrollBar(ctx);
    const card = loadout[picked];
    if (!card) return;
    const width = detailPane.w - 2 * POPUP_PAD;
    fillPanel(ctx, detailPane, F.raised);
    fillRect(ctx, { ...detailPane, h: POPUP_EDGE }, rarityOf(card).color);
    const text = { x: detailPane.x + POPUP_PAD, y: detailPane.y + 7, w: width };
    drawDetails(ctx, card, text, deckDetails(card, width), card.cost);
  }

  function drawPopup(ctx: CanvasRenderingContext2D, card: Card, layout: PopupLayout): void {
    const { rect } = layout;
    const slot = slotOf(selected);
    const rarity = rarityOf(card);
    const x = rect.x + POPUP_PAD;
    const cost = costOf(fight, card);

    dimRect(ctx, play, SCRIM);
    if (slot) {
      drawFightCard(ctx, card, slot.x, slot.y, cardState(card));
    }
    fillRect(ctx, grown(rect, POPUP_EDGE + 1), F.ink);
    const edge = grown(rect, POPUP_EDGE);
    fillRect(ctx, edge, rarity.color);
    fillPanel(ctx, rect, F.raised);
    const tip = slot ? slot.x + slot.w / 2 : rect.x + rect.w / 2;
    for (let row = 0; row < POINTER; row += 1) {
      fillRect(ctx, { x: tip - POINTER + row, y: edge.y + edge.h + row, w: 2 * (POINTER - row), h: 1 }, rarity.color);
    }
    drawDetails(ctx, card, { x, y: rect.y + 7, w: rect.w - 2 * POPUP_PAD }, layout, cost);

    const able = canPlay(fight, selected);
    const label = able ? `Play for ${cost}` : cost > fight.bandwidth ? `Needs ${cost}` : 'Stage full';
    const playState = !able ? 'disabled' : pressed === 'play' ? 'pressed' : 'idle';
    const swapState = !canRecycle(fight) ? 'disabled' : pressed === 'recycle' ? 'pressed' : 'idle';
    drawButton(ctx, layout.play, label, 'confirm', playState, FIGHT_BUTTONS.confirm);
    drawButton(ctx, layout.recycle, 'Recycle', 'neutral', swapState, FIGHT_BUTTONS.neutral);
    drawFocusRing(ctx, choice === 'play' ? layout.play : layout.recycle);
  }

  function outcomeTiles(result: FightResult): Tile[] {
    const speed = {
      icon: 'bolt',
      label: 'Speed',
      amount: receipt?.speed ?? turnBonus(result.turns)?.amount ?? 0,
    } as const;
    const cards = { icon: 'card', label: 'Cards', amount: receipt?.cards ?? result.cookiesFromCards } as const;
    if (!receipt) return [speed, cards];
    return [
      { icon: 'trophy', label: 'Win', amount: receipt.win },
      { icon: 'skull', label: 'Drop', amount: receipt.drop },
      speed,
      cards,
    ];
  }

  function drawOutcome(ctx: CanvasRenderingContext2D): void {
    const result = fightResult(fight);
    const tiles = outcomeTiles(result);
    drawOutcomePanel(ctx, {
      won: result.won,
      outOfCards: result.outOfCards,
      turns: result.turns,
      coverLeft: result.coverLeft,
      coverMost: PLAYER.cover,
      enemyName: title,
      hp: fight.hp,
      hpMost: enemy.hp,
      rings,
      tiles,
      total: receipt?.total ?? tiles.reduce((sum, tile) => sum + tile.amount, 0),
      share: receipt?.share ?? 1,
      bank: receipt?.bank ?? null,
      sinceMs: now - panelAt,
    });
    outcomeButtons().forEach((button, i) => {
      const look = button.kind === 'confirm' ? FIGHT_BUTTONS.confirm : FIGHT_BUTTONS.neutral;
      drawButton(ctx, button.rect, button.label, button.kind, pressed === button.label ? 'pressed' : 'idle', look);
      if (i === focused) drawFocusRing(ctx, button.rect);
    });
  }

  function outcomePointer(input: PointerInput): void {
    const buttons = outcomeButtons();
    const over = buttons.find((button) => contains(button.rect, input.x, input.y));
    if (input.kind === 'down') pressed = over?.label ?? null;
    if (input.kind === 'leave') pressed = null;
    if (input.kind !== 'up') return;
    const fire = over && over.label === pressed ? over : undefined;
    pressed = null;
    fire?.act();
  }

  function dragThumb(y: number): void {
    if (drag) scroll = scrollAt(y - track.y - drag.grab, listTotal, termView.h, track.h);
  }

  function popoutPointer(input: PointerInput): void {
    const rect = open === 'intel' ? intelRect() : TERMINAL;
    const overClose = contains(closeKey(rect), input.x, input.y);
    const outside = !contains(rect, input.x, input.y);
    if (pan && input.kind === 'move') {
      if (Math.abs(input.y - pan.y) > DRAG_SLOP) pan.moved = true;
      if (pan.moved) scroll = clampScroll(pan.scroll + input.y - pan.y, listTotal, termView.h);
    }
    const looks = open === 'deck' && !drag && !pan?.moved && (input.kind === 'move' || input.kind === 'down');
    if (looks) pick(deckAt(input.x, input.y), false);
    if (input.kind === 'leave') {
      pressed = null;
      drag = null;
      pan = null;
    } else if (input.kind === 'move') {
      dragThumb(input.y);
    } else if (input.kind === 'down') {
      const bar = open !== 'intel' ? scrollBar(listTotal, termView.h, scroll, track.h) : null;
      pressed = overClose ? 'close' : outside ? 'scrim' : null;
      pan = null;
      if (!bar) return;
      if (!contains(grown(track, 2), input.x, input.y)) {
        const list = open === 'deck' ? deckView : termView;
        if (contains(list, input.x, input.y)) pan = { y: input.y, scroll, moved: false };
        return;
      }
      const onThumb = input.y >= track.y + bar.top && input.y < track.y + bar.top + bar.h;
      drag = { grab: onThumb ? input.y - track.y - bar.top : bar.h / 2 };
      dragThumb(input.y);
    } else {
      if ((pressed === 'close' && overClose) || (pressed === 'scrim' && outside)) open = null;
      pressed = null;
      drag = null;
      pan = null;
    }
  }

  // The terminal opens at its newest line, at the bottom. The deck opens at its top.
  function show(which: Popout): void {
    open = open === which ? null : which;
    scroll = open === 'deck' ? maxScroll(deckTotal, deckView.h) : 0;
    selected = -1;
    if (open !== 'deck') return;
    listTotal = deckTotal;
    picked = 0;
    announcer.say(`Your deck. ${fight.drawPile.length} of ${loadout.length} cards are still to draw.`);
  }

  function pressAt(input: PointerInput, popup: PopupLayout | null): string | null {
    const over = (rect: Rect | null | undefined) =>
      rect !== null && rect !== undefined && contains(rect, input.x, input.y);
    if (over(popup?.play)) return 'play';
    if (over(popup?.recycle)) return 'recycle';
    if (over(endButton)) return 'end';
    if (over(deckKey)) return 'deck';
    if (over(intelKey)) return 'intel';
    if (over(termKey)) return 'terminal';
    if (options.onMenu && over(menuKey)) return 'menu';
    return !popup && over(lastWaiting()) ? 'back' : null;
  }

  function fire(id: string | null): void {
    if (id === 'play') playSelected();
    if (id === 'recycle') recycle();
    if (id === 'end') finishTurn();
    if (id === 'intel') show('intel');
    if (id === 'terminal') show('terminal');
    if (id === 'deck') show('deck');
    if (id === 'back') takeBackLast();
    if (id === 'menu') options.onMenu?.();
  }

  // A click on a card opens its details, and a second click closes them. A card is played with the Play button or by a drag to the stage.
  function tap(index: number): void {
    focused = index;
    spot = 'hand';
    select(index);
  }

  // A sideways drag scrolls a hand that is cut at its edges, so only an upward drag takes a card out of that hand.
  function takeHold(input: PointerInput): void {
    if (!grab || grab.held) return;
    const dx = input.x - grab.from.x;
    const dy = input.y - grab.from.y;
    const cut = strip.more().left + strip.more().right > 0;
    const far = Math.hypot(dx, dy) > DRAG_SLOP;
    if (!far || (cut && Math.abs(dx) >= -dy)) return;
    grab.held = true;
    selected = -1;
    hovered = -1;
    strip.pointer({ kind: 'leave', x: input.x, y: input.y });
  }

  function grabAt(input: PointerInput): Grab | null {
    const index = strip.cardAt(input.x, input.y);
    const slot = slotOf(index);
    if (!slot) return null;
    return { index, from: input, offset: { x: input.x - slot.x, y: input.y - slot.y }, held: false };
  }

  function fightPointer(input: PointerInput): void {
    mouse = input.kind === 'leave' ? { x: -1, y: -1 } : { x: input.x, y: input.y };
    if (busy) {
      if (input.kind === 'down') runSteps(now, true);
      return;
    }
    if (open) {
      popoutPointer(input);
      return;
    }
    if (grab?.held) {
      const held = grab;
      if (input.kind === 'up' || input.kind === 'leave') grab = null;
      if (input.kind === 'up') drop(held);
      return;
    }
    const popup = popupLayout();
    const tapped = strip.pointer(input);
    if (input.kind === 'leave') {
      hovered = -1;
      pressed = null;
      grab = null;
    } else if (input.kind === 'move') {
      takeHold(input);
      hovered = strip.dragging || grab?.held ? -1 : strip.cardAt(input.x, input.y);
    } else if (input.kind === 'down') {
      pressed = pressAt(input, popup);
      grab = pressed ? null : grabAt(input);
      const inHand = contains(regions.hand, input.x, input.y);
      if (!pressed && !inHand && popup && !contains(popup.rect, input.x, input.y)) selected = -1;
    } else {
      grab = null;
      if (tapped !== null && tapped >= 0) tap(tapped);
      const held = pressed;
      pressed = null;
      if (held === pressAt(input, popup) || (held === 'play' && popup === null)) fire(held);
    }
  }

  function popoutKey(key: string): boolean {
    const step = 3 * BODY;
    if (key === 'Escape' || key === 'Enter' || key === ' ') open = null;
    else if (key.toLowerCase() === 't') show('terminal');
    else if (key.toLowerCase() === 'i') show('intel');
    else if (key.toLowerCase() === 'd') show('deck');
    else if (open === 'deck') return deckArrow(key);
    else if (key === 'ArrowUp') scroll = clampScroll(scroll + step, listTotal, termView.h);
    else if (key === 'ArrowDown') scroll = clampScroll(scroll - step, listTotal, termView.h);
    else return false;
    return true;
  }

  function deckArrow(key: string): boolean {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -DECK_COLUMNS, ArrowDown: DECK_COLUMNS }[key];
    if (by === undefined) return false;
    pick(picked + by, true);
    return true;
  }

  function shortcut(key: string): boolean {
    const letter = key.toLowerCase();
    if (letter === 'e') finishTurn();
    else if (letter === 'r' && selected >= 0) recycle();
    else if (letter === 't') show('terminal');
    else if (letter === 'i') show('intel');
    else if (letter === 'd') show('deck');
    else if (key === 'Backspace' && canTakeBack(fight)) takeBackLast();
    else if (letter === 'p' && options.onMenu) options.onMenu();
    else return false;
    return true;
  }

  // While the details popup is open, the arrow keys move between its two buttons.
  function popupKey(key: string): boolean {
    if (key === 'ArrowRight' || key === 'ArrowLeft') choice = choice === 'play' ? 'recycle' : 'play';
    else if (key === 'Enter' || key === ' ') fire(choice);
    else if (key === 'Escape') selected = -1;
    else return shortcut(key);
    return true;
  }

  // Left and right go round End turn, the deck, the cards of the hand, the terminal key and the intel key, in that order.
  function moveFocus(by: number): void {
    const cards = fight.hand.map((_, index) => ({ spot: 'hand' as Spot, index }));
    const ring = [
      { spot: 'end' as Spot, index: 0 },
      { spot: 'deck' as Spot, index: 0 },
      ...cards,
      { spot: 'terminal' as Spot, index: 0 },
      { spot: 'intel' as Spot, index: 0 },
    ];
    const at = ring.findIndex((stop) => stop.spot === spot && (spot !== 'hand' || stop.index === focused));
    const next = ring[(Math.max(0, at) + by + ring.length) % ring.length];
    if (!next) return;
    spot = next.spot;
    if (next.spot === 'hand') focused = next.index;
  }

  function handKey(key: string): boolean {
    if (selected >= 0) return popupKey(key);
    const confirm = key === 'Enter' || key === ' ';
    if (key === 'ArrowRight') moveFocus(1);
    else if (key === 'ArrowLeft') moveFocus(-1);
    else if (key === 'ArrowUp' && spot === 'terminal') spot = 'intel';
    else if (key === 'ArrowDown' && spot === 'intel') spot = 'terminal';
    else if (confirm && spot === 'hand' && fight.hand.length > 0) select(focused);
    else if (confirm && spot !== 'hand') fire(spot);
    else if (key === 'Escape' && leave) leave();
    else return shortcut(key);
    if (spot === 'hand') strip.reveal(focused);
    return true;
  }

  function outcomeKey(key: string): boolean {
    const count = outcomeButtons().length;
    if (key === 'ArrowRight') focused = (focused + 1) % count;
    else if (key === 'ArrowLeft') focused = (focused + count - 1) % count;
    else if (key === 'Enter' || key === ' ') outcomeButtons()[focused]?.act();
    else if (key === 'Escape' && options.onBack) options.onBack();
    else return false;
    return true;
  }

  // The turn clock runs while the player can act. It stops while cards land and the enemy moves.
  function tick(timeMs: number): void {
    const passed = lastFrame === null ? 0 : Math.max(0, Math.min(MAX_FRAME_MS, timeMs - lastFrame));
    lastFrame = timeMs;
    now = timeMs;
    runSteps(now, false);
    toasts = toasts.filter((toast) => now - toast.at <= TOAST_MS);
    if (busy || fight.outcome !== 'playing') return;
    left = Math.max(0, left - passed / 1000);
    playCoverWarning(left);
    if (left === 0) finishTurn(true);
  }

  // Losing to the final boss ends on the honey screen, not on the panel (docs/VENDORS.md, Final boss).
  function gameOver(): boolean {
    return finale !== null && fight.outcome === 'lost';
  }

  function leaveGameOver(): void {
    if (gameOverDone((now - endedAt) / 1000)) options.onBack?.();
  }

  restart();

  return {
    report: () => ({
      enemy: fight.enemy.id,
      hp: fight.hp,
      shield: fight.shield,
      wave: fight.beaten + 1,
      turn: fight.turn,
      cover: Math.round(left),
      bandwidth: fight.bandwidth,
      outcome: fight.outcome,
      hand: fight.hand.map((card) => card.id),
      stage: fight.stage.map((entry) => entry.card.id),
      log: log.flatMap((row) => (row.kind === 'line' ? [row.text] : [`Turn ${row.turn}`])).slice(-REPORT_LINES),
    }),
    draw(ctx, timeMs) {
      calm = reducedMotion();
      const loading = waitsForArt(timeMs);
      const paused = options.paused?.() ?? false;
      // The time since a paused frame is paused time too: the shell does not draw each frame of a pause (D-88).
      // The wait for the pictures of the first hand counts as a pause: the turn clock has not started.
      if ((paused || loading || wasPaused) && lastDrawn !== null) pausedMs += timeMs - lastDrawn;
      lastDrawn = timeMs;
      wasPaused = paused || loading;
      if (loading) {
        drawBackdrop(ctx);
        return;
      }
      if (paused) {
        drawBackdrop(ctx);
        drawEnemy(ctx);
        drawStage(ctx, true);
        drawPlate(ctx);
        drawRail(ctx, regions.rail);
        return;
      }
      tick(timeMs - pausedMs);
      const card = fight.hand[selected];
      const popup = popupLayout();
      drawBackdrop(ctx);
      drawEnemy(ctx);
      drawStage(ctx);
      drawPlate(ctx);
      drawHand(ctx);
      drawToasts(ctx);
      drawIconKey(ctx, intelKey, 'intel', 'detect', F.cookies.base);
      drawIconKey(ctx, termKey, 'terminal', 'terminal', F.bandwidth.light);
      if (options.onMenu && fight.outcome === 'playing')
        drawMenuIcon(ctx, drawKey(ctx, menuKey, keyState('menu', menuKey)));
      if (grab?.held) drawDropTarget(ctx, grab);
      if (card && popup) drawPopup(ctx, card, popup);
      if (grab?.held) drawHeld(ctx, grab);
      drawFlight(ctx);
      if (open === 'terminal') drawTerminal(ctx);
      if (open === 'intel') drawIntel(ctx);
      if (open === 'deck') drawLoadout(ctx);
      drawRail(ctx, regions.rail);
      if (finale && !calm) finale.drawOver(ctx, now / 1000, fight.outcome === 'playing');
      if (gameOver()) {
        if (calm) ctx.globalAlpha = Math.min(1, (now - endedAt) / GAME_OVER_FADE_MS);
        drawGameOver(ctx, calm ? BOSS_STILL_S : (now - endedAt) / 1000);
        ctx.globalAlpha = 1;
        if (gameOverDone((now - endedAt) / 1000))
          drawText(ctx, 'CLICK TO GO BACK TO THE MAP', mid, GAME_OVER_PROMPT_Y, 'body', F.ink, 'center');
      } else if (fight.outcome !== 'playing' && !falling()) drawOutcome(ctx);
    },
    // A paused fight is a still picture: its clock and its art do not move.
    needsFrame: () => !artReady || !(options.paused?.() ?? false),
    pointer(input) {
      if (!artReady) return;
      if (gameOver()) {
        if (input.kind === 'up') leaveGameOver();
      } else if (falling()) {
        if (input.kind === 'up') panelAt = now;
      } else if (fight.outcome === 'playing') fightPointer(input);
      else outcomePointer(input);
    },
    key(key) {
      if (!artReady) return false;
      if (gameOver()) {
        if (key === 'Enter' || key === ' ' || key === 'Escape') leaveGameOver();
        return true;
      }
      if (falling()) {
        panelAt = now;
        return true;
      }
      if (fight.outcome !== 'playing') return outcomeKey(key);
      if (!busy) return open ? popoutKey(key) : handKey(key);
      runSteps(now, true);
      return true;
    },
    scroll(input) {
      if (!artReady || fight.outcome !== 'playing') return false;
      if (!open) return contains(regions.hand, input.x, input.y) && strip.scrollBy(input.delta);
      if (open === 'intel') return false;
      scroll = clampScroll(scroll - input.delta * WHEEL_STEP, listTotal, termView.h);
      return true;
    },
  };
}
