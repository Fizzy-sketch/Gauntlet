// The fight screen: a narrow rail, the enemy, the log, and a hand of compact cards with a details popup (DESIGN.md, D-13, D-29, D-30, D-43). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import rules from '../cards/card-rules.json';
import { TYPE_COLORS } from '../cards/palette';
import { drawText as pixelText, textWidth as pixelWidth, wrap } from '../cards/pixel-font';
import {
  type Card,
  canPlay,
  canRecycle,
  costOf,
  createFight,
  DAMAGE_TYPES,
  describe,
  type EnemyDef,
  endTurn,
  type FightEvent,
  type FightResult,
  fightResult,
  knownMatchup,
  type Matchup,
  nextMove,
  PLAYER,
  playCard,
  recycleCard,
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
  drawPanel,
  fillPanel,
  fillRect,
} from './components';
import { drawFightCard, drawMark, MATCHUP_LABEL, MATCHUP_UNKNOWN, rarityOf, tagLines } from './fight-card';
import { F, FIGHT_BUTTONS } from './fight-theme';
import { createHandStrip } from './hand-strip';
import { coverIcon, drawIcon, ICON_SIZE } from './icons';
import { combatRegions, contains, drawOrder, POPUP_W, popupRect, type Rect } from './layout';
import type { PointerInput, Screen } from './shell';
import { drawText, lineHeight, textWidth, wrapText } from './text';
import { GRID_H, GRID_W } from './viewport';

const S = tokens.spacing;
const LIP = tokens.shadow.lip;
const FIELDS: Record<string, string | undefined> = tokens.colors.field;
const REWARD = economy.rewards;
const TYPE_NAME = new Map(rules.damageTypes.map((type) => [type.id, type.name.toUpperCase()]));
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
const PANEL = { fill: F.surface, ink: F.ink };
const LOG_KEPT = 30;
const POP_MS = 700;
const HURT_MS = tokens.shake['medium-ms'];
const END_LOCK_MS = 1000;
const DECK = { w: 22, h: 30 };
const DECK_CARDS_PER_LAYER = 3;
const DECK_MAX_LAYERS = 6;
const INTEL_W = 104;
const INTEL_GAP = 2;
const TAG_W = 46;
const BLOCK_GAP = 5;
const BLINK_MS = 500;
const PIP = tokens.sprite.icon;
const PIPS_PER_ROW = 4;
const SCRIM = 0.6;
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
const OUTCOME: Rect = { x: 160, y: 92, w: 320, h: 176 };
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
  readonly field?: string;
  readonly backdrop?: Backdrop;
  readonly intel?: Set<string>;
  readonly onWin?: (result: FightResult) => void;
  readonly onBack?: () => void;
}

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
  if (event.kind === 'shield') return F.shield.light;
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

interface PopupLayout {
  readonly rect: Rect;
  readonly tags: readonly string[];
  readonly aka: string | null;
  readonly ability: readonly string[];
  readonly flavor: readonly string[];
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

export function createBattleScreen(options: BattleOptions): Screen {
  const intel = options.intel ?? new Set<string>();
  const { announcer, enemy } = options;
  const gridColor = FIELDS[`${options.field}-light`] ?? F.grid;
  let fight = createFight({ deck: options.deck, enemy, intel });
  let log: LogRow[] = [];
  let selected = -1;
  let focused = 0;
  let hovered = -1;
  let pressed: string | null = null;
  let now = 0;
  let pop: { text: string; color: string; at: number } | null = null;
  let hurtAt = -HURT_MS;
  let endLockedUntil = 0;

  const regions = combatRegions();
  const strip = createHandStrip(() => ({ count: fight.hand.length, hand: regions.hand }));
  const endButton: Rect = {
    x: RAIL_PAD,
    y: GRID_H - S.md - BUTTON_H - LIP,
    w: regions.rail.w - EDGE - 1 - 2 * RAIL_PAD,
    h: BUTTON_H,
  };

  function apply(events: readonly FightEvent[], side: Side): void {
    let who = side;
    for (const event of events) {
      announcer.say(describe(event));
      if (event.kind === 'turn') {
        log.push({ kind: 'turn', turn: event.turn });
        who = 'you';
      } else if (event.kind !== 'played') {
        log.push({ kind: 'line', text: describe(event), color: eventColor(event), side: who });
      }
      if (event.kind === 'cover') hurtAt = now;
      if (event.kind === 'hit') {
        const color = event.matchup === 'resist' ? F.muted : (TYPE_COLORS[event.card.damageType]?.fill ?? F.text);
        pop = { text: `-${event.total}${event.matchup === 'weak' ? ' WEAK' : ''}`, color, at: now };
      }
    }
    log = log.slice(-LOG_KEPT);
    selected = -1;
    focused = fight.outcome === 'playing' ? Math.max(0, Math.min(focused, fight.hand.length - 1)) : 0;
  }

  // A second press right after the first would end the next turn before the player has seen it.
  function finishTurn(): void {
    if (now < endLockedUntil) return;
    endLockedUntil = now + END_LOCK_MS;
    apply(endTurn(fight), 'enemy');
  }

  function restart(): void {
    endLockedUntil = 0;
    fight = createFight({ deck: options.deck, enemy, intel });
    log = [{ kind: 'turn', turn: 1 }];
    selected = -1;
    focused = 0;
    pop = null;
    announcer.say(`A fight against ${enemy.name} starts.`);
  }

  function select(index: number): void {
    selected = index === selected ? -1 : index;
    strip.reveal(selected);
    const card = fight.hand[selected];
    if (!card) return;
    const matchup = knownMatchup(fight, card.damageType);
    const versus = matchup ? MATCHUP_TEXT[matchup] : 'not tried on this enemy yet';
    announcer.say(
      `${card.name}. Costs ${costOf(fight, card)} Bandwidth. ${card.damage} ${card.damageType} damage, ${versus}. ${card.ability.text}`,
    );
  }

  function recycle(): void {
    if (canRecycle(fight) && fight.hand[selected]) apply(recycleCard(fight, selected), 'you');
    else announcer.say('You have already recycled a card this turn.');
  }

  function play(): void {
    if (canPlay(fight, selected)) apply(playCard(fight, selected), 'you');
    else announcer.say('Not enough Bandwidth for that card.');
  }

  function outcomeButtons(): OutcomeButton[] {
    const y = OUTCOME.y + OUTCOME.h - S.lg - BUTTON_H;
    const w = (OUTCOME.w - 3 * S.lg) / 2;
    const left = { x: OUTCOME.x + S.lg, y, w, h: BUTTON_H };
    const right = { ...left, x: left.x + w + S.lg };
    const again = { rect: left, label: fight.outcome === 'won' ? 'Fight again' : 'Try again', act: restart };
    const buttons: OutcomeButton[] = [{ ...again, kind: 'neutral' }];
    const { onWin, onBack } = options;
    if (fight.outcome === 'won' && onWin) {
      buttons.push({ rect: right, label: 'Continue', kind: 'confirm', act: () => onWin(fightResult(fight)) });
    } else if (fight.outcome === 'lost' && onBack) {
      buttons.push({ rect: right, label: 'Back to the map', kind: 'neutral', act: onBack });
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
    const room = slot.y - 3 * S.sm - fixed - (1 + ability.length) * PIXEL_LINE - S.sm - buttons;
    const flavor = wrap(card.flavor, width).slice(0, Math.max(0, Math.floor(room / PIXEL_LINE)));
    const h = fixed + (1 + ability.length + flavor.length) * PIXEL_LINE + S.sm + buttons;
    const rect = popupRect(slot, h);
    const play = { x: rect.x + POPUP_PAD, y: rect.y + h - POPUP_PAD - LIP - BUTTON_H, w: PLAY_W, h: BUTTON_H };
    const recycle = { ...play, x: play.x + PLAY_W + POPUP_PAD, w: width - PLAY_W - POPUP_PAD };
    return { rect, tags, aka, ability, flavor, play, recycle };
  }

  function drawBackdrop(ctx: CanvasRenderingContext2D): void {
    const area = { x: regions.enemies.x, y: 0, w: regions.enemies.w, h: GRID_H };
    fillRect(ctx, area, F.floor);
    if (options.backdrop) {
      const paint = options.backdrop;
      clipTo(ctx, area, () => paint(ctx, area, now));
      return;
    }
    fillRect(ctx, { ...area, h: HORIZON }, F.sky);
    for (let star = 0; star < 46; star += 1) {
      fillRect(ctx, { x: area.x + ((star * 97) % area.w), y: (star * 37) % (HORIZON - 8), w: 1, h: 1 }, F.star);
    }
    for (let y = HORIZON + 8, step = 10; y < GRID_H; y += step, step += 5)
      fillRect(ctx, { ...area, y, h: 1 }, gridColor);
    for (const span of FLOOR_SPANS) fillRect(ctx, span, gridColor);
    fillRect(ctx, { ...area, y: HORIZON, h: 1 }, gridColor);
  }

  function drawCoverBar(ctx: CanvasRenderingContext2D, bar: Rect): void {
    const move = nextMove(fight);
    const incoming = move?.kind === 'detect' ? Math.min(move.amount, fight.cover) : 0;
    const px = (value: number) => Math.round((bar.w * value) / PLAYER.cover);
    const blink = Math.floor(now / BLINK_MS) % 2 === 0;
    fillRect(ctx, { x: bar.x - 1, y: bar.y - 1, w: bar.w + 2, h: bar.h + 2 }, F.ink);
    fillRect(ctx, { ...bar, w: px(fight.cover) }, F.cover.base);
    if (incoming === 0) return;
    const at = { ...bar, x: bar.x + px(fight.cover - incoming), w: px(fight.cover) - px(fight.cover - incoming) };
    fillRect(ctx, at, blink ? F.warning.base : F.warning.deep);
  }

  function drawPips(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const card = fight.hand[selected];
    const spending = card && canPlay(fight, selected) ? costOf(fight, card) : 0;
    for (let i = 0; i < PLAYER.bandwidthMax; i += 1) {
      const step = PIP + S.sm;
      const pip = { x: x + (i % PIPS_PER_ROW) * step, y: y + Math.floor(i / PIPS_PER_ROW) * step, w: PIP, h: PIP };
      const well = { x: pip.x + 2, y: pip.y + 2, w: PIP - 4, h: PIP - 4 };
      const dot = { x: pip.x + 4, y: pip.y + 4, w: PIP - 8, h: PIP - 8 };
      const held = i < fight.bandwidth;
      fillRect(ctx, pip, held ? F.bandwidth.base : F.bandwidth.deep);
      if (held && i >= fight.bandwidth - spending) fillRect(ctx, well, F.strong);
      if (!held) fillRect(ctx, well, F.ink);
      if (!held && i < fight.bandwidth + PLAYER.bandwidthPerTurn) fillRect(ctx, dot, F.bandwidth.deep);
    }
  }

  function drawDeck(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const count = fight.drawPile.length;
    const layers = Math.min(DECK_MAX_LAYERS, Math.ceil(count / DECK_CARDS_PER_LAYER));
    for (let layer = 0; layer < layers; layer += 1) {
      fillRect(ctx, { x, y: y + DECK.h + layer * 2, w: DECK.w, h: 1 }, F.bandwidth.base);
      fillRect(ctx, { x, y: y + DECK.h + layer * 2 + 1, w: DECK.w, h: 1 }, F.ink);
    }
    fillRect(ctx, { x, y, w: DECK.w, h: DECK.h }, F.ink);
    fillRect(ctx, { x: x + 1, y: y + 1, w: DECK.w - 2, h: DECK.h - 2 }, F.bandwidth.base);
    fillRect(ctx, { x: x + 3, y: y + 3, w: DECK.w - 6, h: DECK.h - 6 }, F.ink);
    drawText(ctx, `${count}`, x + DECK.w / 2, y + (DECK.h - BODY) / 2, 'body', F.strong, 'center');
  }

  function drawRail(ctx: CanvasRenderingContext2D, rail: Rect): void {
    const x = endButton.x;
    const w = endButton.w;
    const numberX = x + ICON_SIZE + S.sm + 3;
    const move = nextMove(fight);
    const doomed = move?.kind === 'detect' && move.amount >= fight.cover;
    const hurt = now - hurtAt < HURT_MS;
    const coverColor = doomed ? F.damage.light : F.cover.light;
    let y = rail.y + S.sm + 2;
    fillRect(ctx, rail, F.surface);
    fillRect(ctx, { x: rail.x + rail.w - 1 - EDGE, y: rail.y, w: EDGE, h: rail.h }, F.frame.edge);
    fillRect(ctx, { x: rail.x + rail.w - 1, y: rail.y, w: 1, h: rail.h }, F.ink);
    drawText(ctx, `TURN ${fight.turn}`, rail.x + rail.w / 2, y, 'label', F.strong, 'center');
    y += LABEL + S.sm;

    fillRect(ctx, { x: x - 1, y, w: w + 2, h: 22 }, hurt ? F.damage.deep : F.ink);
    drawIcon(ctx, coverIcon(fight.cover, PLAYER.cover), x + 3, y + 5, coverColor);
    pixelText(ctx, `${fight.cover}`, numberX, y + 4, coverColor, 2);
    y += 22 + S.sm;
    drawCoverBar(ctx, { x, y, w, h: 6 });
    y += 6 + S.lg;

    drawIcon(ctx, 'bandwidth', x + 3, y + 1, F.bandwidth.base);
    pixelText(ctx, `${fight.bandwidth}`, numberX, y, F.bandwidth.light, 2);
    y += 14 + S.sm;
    drawPips(ctx, x, y);
    y += 2 * PIP + S.sm + S.lg;

    const bonus =
      fight.hand.length * REWARD.perCardLeftInHand.amount + fight.bandwidth * REWARD.perUnspentBandwidth.amount;
    drawIcon(ctx, 'cookie', x + 3, y, F.cookies.base);
    pixelText(ctx, `+${bonus}`, numberX, y + 3, F.cookies.base);
    y += ICON_SIZE + S.lg;
    drawDeck(ctx, rail.x + Math.round((rail.w - DECK.w) / 2), y);

    const endState = now < endLockedUntil ? 'disabled' : pressed === 'end' ? 'pressed' : 'idle';
    drawButton(ctx, endButton, 'End turn', 'primary', endState, FIGHT_BUTTONS.primary);
  }

  function drawIntel(ctx: CanvasRenderingContext2D, box: Rect): void {
    drawPanel(ctx, box, undefined, PANEL);
    drawEdge(ctx, box);
    DAMAGE_TYPES.forEach((type, i) => {
      const row = { x: box.x + 4, y: box.y + 4 + i * (BODY + INTEL_GAP), w: box.w - 8, h: BODY };
      fillRect(ctx, row, F.ink);
      fillRect(ctx, { x: row.x, y: row.y, w: 4, h: row.h }, TYPE_COLORS[type]?.fill ?? F.line);
      drawText(ctx, TYPE_NAME.get(type) ?? type, row.x + 4 + S.sm, row.y, 'body', F.text);
      drawMark(ctx, row.x + row.w - 7 - S.sm, row.y + 4, knownMatchup(fight, type));
    });
  }

  function drawIntent(ctx: CanvasRenderingContext2D, mid: number, y: number): void {
    const move = nextMove(fight);
    if (!move) return;
    const detect = move.kind === 'detect';
    const text = detect ? `-${move.amount}` : `+${move.amount}`;
    const w = 3 + ICON_SIZE + 3 + textWidth(text, 'body') + 4;
    const chip = { x: mid - Math.floor(w / 2), y, w, h: BODY };
    fillRect(ctx, { x: chip.x - 1, y: chip.y - 1, w: w + 2, h: BODY + 2 }, F.ink);
    fillPanel(ctx, chip, detect ? F.warning.base : F.shield.base);
    drawIcon(ctx, detect ? 'detect' : 'shield', chip.x + 3, chip.y + 1, F.ink);
    drawText(ctx, text, chip.x + 3 + ICON_SIZE + 3, chip.y, 'body', F.ink);
  }

  function drawEnemy(ctx: CanvasRenderingContext2D, area: Rect): void {
    const intelH = DAMAGE_TYPES.length * (BODY + INTEL_GAP) - INTEL_GAP + 8;
    const intelBox = { x: area.x + area.w - S.md - INTEL_W, y: area.y + S.sm + 2, w: INTEL_W, h: intelH };
    const mid = Math.round(area.x + area.w / 2);
    drawIntel(ctx, intelBox);
    drawIntent(ctx, mid, area.y + S.sm + 2);

    const size = tokens.sprite.enemy;
    const body = { x: mid - size / 2, y: area.y + 24, w: size, h: size };
    const struck = pop !== null && now - pop.at < tokens.timing['hitstop-big'];
    fillRect(ctx, { x: body.x - 1, y: body.y - 1, w: size + 2, h: size + 2 }, F.ink);
    fillRect(ctx, body, struck ? F.strong : fight.hp === 0 ? F.surface : F.shield.deep);
    for (let line = 12; line < size; line += 12) {
      fillRect(ctx, { x: body.x, y: body.y + line, w: size, h: 1 }, F.ink);
      fillRect(ctx, { x: body.x + line, y: body.y, w: 1, h: size }, F.ink);
    }
    fillRect(ctx, { x: body.x + 18, y: body.y + 14, w: 12, h: 20 }, fight.hp === 0 ? F.ink : F.shield.light);

    const name = enemy.name.toUpperCase();
    const plate = { x: mid - 98, y: body.y + size + S.xs, w: 196, h: LABEL + S.sm + 6 + S.sm };
    const frame = { x: plate.x - 4, y: plate.y - 4, w: plate.w + 8, h: plate.h + 8 };
    fillRect(ctx, { x: frame.x - 1, y: frame.y - 1, w: frame.w + 2, h: frame.h + 2 }, F.ink);
    fillRect(ctx, frame, F.ink);
    drawEdge(ctx, frame);
    fillPanel(ctx, plate, F.ink);
    drawText(ctx, name, mid, plate.y, 'label', F.strong, 'center');
    const bar = { x: mid - 60, y: plate.y + LABEL + S.xs, w: 120, h: 6 };
    const shieldW = Math.min(bar.w, Math.round((bar.w * fight.shield) / enemy.hp));
    fillRect(ctx, bar, F.off);
    fillRect(ctx, { ...bar, w: Math.round((bar.w * fight.hp) / enemy.hp) }, F.damage.base);
    fillRect(ctx, { x: bar.x, y: bar.y - 3, w: shieldW, h: 2 }, F.shield.base);
    drawText(ctx, `${fight.hp}`, bar.x + bar.w + S.sm, bar.y - 4, 'body', F.damage.light);
    if (fight.shield > 0) {
      drawText(ctx, `${fight.shield}`, bar.x - S.sm, bar.y - 4, 'body', F.shield.light, 'right');
      const numberW = textWidth(`${fight.shield}`, 'body');
      drawIcon(ctx, 'shield', bar.x - S.sm - numberW - 2 - ICON_SIZE, bar.y - 3, F.shield.light);
    }

    if (!pop || now - pop.at > POP_MS) return;
    const rise = Math.round(((now - pop.at) / POP_MS) * 12);
    const at = { x: mid, y: body.y + 8 - rise };
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      drawText(ctx, pop.text, at.x + dx, at.y + dy, 'display', F.ink, 'center');
    }
    drawText(ctx, pop.text, at.x, at.y, 'display', pop.color, 'center');
  }

  function logVisuals(ctx: CanvasRenderingContext2D, panel: Rect): Visual[] {
    const left = panel.x + S.md;
    const width = panel.w - 2 * S.md;
    const visuals: Visual[] = [];
    let last: Side | null = null;
    for (const row of log) {
      if (row.kind === 'turn') {
        const title = `TURN ${row.turn}`;
        const titleW = textWidth(title, 'label') + 2 * S.md;
        visuals.push({
          h: BODY + S.xs,
          draw(y) {
            fillRect(ctx, { x: left, y: y + BODY / 2, w: width, h: 1 }, F.line);
            fillRect(ctx, { x: left + (width - titleW) / 2, y, w: titleW, h: BODY }, F.surface);
            drawText(ctx, title, left + width / 2, y, 'label', F.muted, 'center');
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
          draw: (y) => fillRect(ctx, { x: left, y: y + 2, w: width, h: 1 }, F.raised),
        });
      }
      wrapText(row.text, 'body', width - TAG_W).forEach((text, i) => {
        visuals.push({
          h: BODY,
          draw(y) {
            fillRect(ctx, { x: left, y, w: 2, h: BODY }, tint);
            if (opens && i === 0) {
              fillRect(ctx, { x: left + 2, y: y + 1, w: TAG_W - S.md, h: BODY - 2 }, tint);
              drawText(
                ctx,
                side === 'you' ? 'YOU' : 'ENEMY',
                left + 2 + (TAG_W - S.md) / 2,
                y,
                'body',
                F.ink,
                'center',
              );
            }
            drawText(ctx, text, left + TAG_W, y, 'body', color);
          },
        });
      });
      last = side;
    }
    return visuals;
  }

  function drawTable(ctx: CanvasRenderingContext2D, table: Rect): void {
    const panel = { x: table.x + S.md, y: table.y + S.md, w: table.w - 2 * S.md, h: table.h - 2 * S.md - LIP };
    drawPanel(ctx, panel, undefined, PANEL);
    drawEdge(ctx, panel);
    const shown: Visual[] = [];
    let room = panel.h - 2 * S.sm;
    for (const visual of logVisuals(ctx, panel).reverse()) {
      if (visual.h > room) break;
      room -= visual.h;
      shown.unshift(visual);
    }
    let y = panel.y + S.sm;
    for (const visual of shown) {
      visual.draw(y);
      y += visual.h;
    }
  }

  function cardState(card: Card) {
    const cost = costOf(fight, card);
    return { cost, affordable: cost <= fight.bandwidth, matchup: knownMatchup(fight, card.damageType), timeMs: now };
  }

  function drawHand(ctx: CanvasRenderingContext2D): void {
    const hand = regions.hand;
    clipTo(ctx, hand, () => {
      for (const i of drawOrder(fight.hand.length, selected)) {
        const rect = slotOf(i);
        const card = fight.hand[i];
        if (!rect || !card) continue;
        fillRect(ctx, { ...rect, y: strip.slots()[i]?.y ?? rect.y, h: rect.h + tokens.shadow.rest }, F.ink);
        drawFightCard(ctx, card, rect.x, rect.y, cardState(card));
        if (i === focused) drawFocusRing(ctx, rect);
      }
    });
    const more = strip.more();
    drawMoreTabs(ctx, hand, more.left, more.right);
  }

  function drawPopup(ctx: CanvasRenderingContext2D, card: Card, layout: PopupLayout): void {
    const { rect } = layout;
    const slot = slotOf(selected);
    const rarity = rarityOf(card);
    const x = rect.x + POPUP_PAD;
    const cost = costOf(fight, card);
    const matchup = knownMatchup(fight, card.damageType);
    const type = TYPE_COLORS[card.damageType];
    const typeName = TYPE_NAME.get(card.damageType) ?? card.damageType;
    let y = rect.y + 7;
    const line = (text: string, color: string, indent = 0) => {
      pixelText(ctx, text, x + indent, y, color);
      y += PIXEL_LINE;
    };

    dimRect(ctx, { x: regions.enemies.x, y: 0, w: regions.enemies.w, h: GRID_H }, SCRIM);
    if (slot) {
      drawFightCard(ctx, card, slot.x, slot.y, cardState(card));
      if (selected === focused) drawFocusRing(ctx, slot);
    }
    const outer = POPUP_EDGE + 1;
    fillRect(ctx, { x: rect.x - outer, y: rect.y - outer, w: rect.w + 2 * outer, h: rect.h + 2 * outer }, F.ink);
    const edge = {
      x: rect.x - POPUP_EDGE,
      y: rect.y - POPUP_EDGE,
      w: rect.w + 2 * POPUP_EDGE,
      h: rect.h + 2 * POPUP_EDGE,
    };
    fillRect(ctx, edge, rarity.color);
    fillPanel(ctx, rect, F.raised);
    const tip = slot ? slot.x + slot.w / 2 : rect.x + rect.w / 2;
    for (let row = 0; row < POINTER; row += 1) {
      fillRect(ctx, { x: tip - POINTER + row, y: edge.y + edge.h + row, w: 2 * (POINTER - row), h: 1 }, rarity.color);
    }

    line(card.name, F.strong);
    y += 2;
    for (const [i, text] of layout.tags.entries()) {
      if (i === 0) pixelText(ctx, rarity.name, x, y, rarity.light);
      line(i === 0 ? text.slice(rarity.name.length) : text, F.muted, i === 0 ? pixelWidth(rarity.name) + 1 : 0);
    }
    y += 2;
    if (layout.aka) {
      line(layout.aka, F.muted);
      y += 2;
    }
    fillRect(ctx, { x: rect.x + POPUP_PAD - 2, y, w: rect.w - 2 * POPUP_PAD + 4, h: STAT_H }, F.ink);
    const damage = card.turns > 1 ? `${card.damage} ×${card.turns} TURNS` : `${card.damage}`;
    drawIcon(ctx, 'bandwidth', x + 1, y + 2, F.bandwidth.light);
    pixelText(ctx, `${cost}`, x + 1 + ICON_SIZE + 3, y + 5, F.bandwidth.light);
    drawIcon(ctx, 'damage', x + 34, y + 2, F.damage.base);
    pixelText(ctx, damage, x + 34 + ICON_SIZE + 3, y + 5, F.damage.light);
    y += STAT_H + S.sm;
    const chipW = pixelWidth(typeName) + 6;
    fillRect(ctx, { x, y: y - 2, w: chipW, h: PIXEL_LINE + 2 }, type?.fill ?? F.line);
    pixelText(ctx, typeName, x + 3, y, type?.text ?? F.ink);
    drawMark(ctx, x + chipW + S.sm, y, matchup);
    pixelText(ctx, matchup ? MATCHUP_LABEL[matchup] : MATCHUP_UNKNOWN, x + chipW + S.sm + 11, y, matchupColor(matchup));
    y += PIXEL_LINE + 2 + S.sm;
    line(card.ability.name, F.accent);
    for (const text of layout.ability) line(text, F.text);
    y += S.sm;
    for (const text of layout.flavor) line(text, F.muted);

    const able = canPlay(fight, selected);
    const playState = !able ? 'disabled' : pressed === 'play' ? 'pressed' : 'idle';
    const swapState = !canRecycle(fight) ? 'disabled' : pressed === 'recycle' ? 'pressed' : 'idle';
    drawButton(
      ctx,
      layout.play,
      able ? `Play for ${cost}` : `Needs ${cost}`,
      'confirm',
      playState,
      FIGHT_BUTTONS.confirm,
    );
    drawButton(ctx, layout.recycle, 'Recycle', 'neutral', swapState, FIGHT_BUTTONS.neutral);
  }

  function drawOutcome(ctx: CanvasRenderingContext2D): void {
    const won = fight.outcome === 'won';
    const result = fightResult(fight);
    const cards = result.cardsLeftInHand * REWARD.perCardLeftInHand.amount;
    const saved = result.unspentBandwidth * REWARD.perUnspentBandwidth.amount;
    const lines = won
      ? [
          `Breached on turn ${result.turns} with ${result.coverLeft} Cover left.`,
          `${result.cardsLeftInHand} cards left in hand: +${cards} Cookies`,
          `${result.unspentBandwidth} Bandwidth unspent: +${saved} Cookies`,
          `Earned by your cards: +${result.cookiesFromCards} Cookies`,
          'Your whole deck comes with you to the next fight.',
        ]
      : [`Your Cover ran out on turn ${result.turns}.`, `${enemy.name} had ${fight.hp} HP left.`];
    ctx.globalAlpha = 0.7;
    fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, F.ink);
    ctx.globalAlpha = 1;
    drawPanel(ctx, OUTCOME, undefined, PANEL);
    const title = won ? 'BREACHED' : 'CAUGHT';
    drawText(
      ctx,
      title,
      OUTCOME.x + OUTCOME.w / 2,
      OUTCOME.y + S.md,
      'display',
      won ? F.cookies.light : F.damage.light,
      'center',
    );
    let y = OUTCOME.y + S.md + lineHeight('display') + S.md;
    for (const line of lines) {
      const color = line.includes('+') ? F.cookies.light : F.text;
      for (const part of wrapText(line, 'body', OUTCOME.w - 2 * S.lg)) {
        drawText(ctx, part, OUTCOME.x + S.lg, y, 'body', color);
        y += BODY;
      }
    }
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

  function fightPointer(input: PointerInput): void {
    const popup = popupLayout();
    const overPlay = popup !== null && contains(popup.play, input.x, input.y);
    const overRecycle = popup !== null && contains(popup.recycle, input.x, input.y);
    const overEnd = contains(endButton, input.x, input.y);
    const tapped = strip.pointer(input);
    if (input.kind === 'leave') {
      hovered = -1;
      pressed = null;
    } else if (input.kind === 'move') {
      hovered = strip.dragging ? -1 : strip.cardAt(input.x, input.y);
    } else if (input.kind === 'down') {
      pressed = overPlay ? 'play' : overRecycle ? 'recycle' : overEnd ? 'end' : null;
      const inHand = contains(regions.hand, input.x, input.y);
      if (!pressed && !inHand && popup && !contains(popup.rect, input.x, input.y)) selected = -1;
    } else {
      if (tapped !== null && tapped >= 0) {
        focused = tapped;
        select(tapped);
      }
      const fire = pressed;
      pressed = null;
      if (fire === 'play' && overPlay) play();
      if (fire === 'recycle' && overRecycle) recycle();
      if (fire === 'end' && overEnd) finishTurn();
    }
  }

  restart();

  return {
    draw(ctx, timeMs) {
      now = timeMs;
      const card = fight.hand[selected];
      const popup = popupLayout();
      drawBackdrop(ctx);
      drawTable(ctx, regions.table);
      drawEnemy(ctx, regions.enemies);
      drawHand(ctx);
      if (card && popup) drawPopup(ctx, card, popup);
      drawRail(ctx, regions.rail);
      if (fight.outcome !== 'playing') drawOutcome(ctx);
    },
    pointer(input) {
      if (fight.outcome === 'playing') fightPointer(input);
      else outcomePointer(input);
    },
    key(key) {
      const count = fight.outcome === 'playing' ? fight.hand.length : outcomeButtons().length;
      const confirm = key === 'Enter' || key === ' ';
      if (key === 'ArrowRight' && count > 0) focused = (focused + 1) % count;
      else if (key === 'ArrowLeft' && count > 0) focused = (focused + count - 1) % count;
      else if (confirm && fight.outcome !== 'playing') outcomeButtons()[focused]?.act();
      else if (confirm && focused === selected) play();
      else if (confirm && count > 0) select(focused);
      else if (key === 'Escape' && selected >= 0) selected = -1;
      else if (key === 'Escape' && options.onBack) options.onBack();
      else if (key.toLowerCase() === 'e' && fight.outcome === 'playing') finishTurn();
      else if (key.toLowerCase() === 'r' && selected >= 0) recycle();
      else return false;
      if (fight.outcome === 'playing') strip.reveal(selected >= 0 ? selected : focused, selected >= 0);
      return true;
    },
    scroll(input) {
      const inHand = fight.outcome === 'playing' && contains(regions.hand, input.x, input.y);
      return inHand && strip.scrollBy(input.delta);
    },
  };
}
