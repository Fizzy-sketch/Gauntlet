// A primitive, playable fight on the combat layout. Card faces and the enemy are stand-in drawings (DESIGN.md, D-13, D-29, D-30). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import rules from '../cards/card-rules.json';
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
  type Fight,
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
import { createHandStrip } from './hand-strip';
import { drawIcon, ICON_SIZE } from './icons';
import { combatRegions, contains, drawOrder, type Rect } from './layout';
import type { PointerInput, Screen } from './shell';
import { drawText, lineHeight, textWidth, wrapText } from './text';
import { GRID_H, GRID_W } from './viewport';

const C = tokens.colors;
const S = tokens.spacing;
const LIP = tokens.shadow.lip;
const FIELDS: Record<string, string | undefined> = C.field;
const TYPE_COLOR: Record<string, string | undefined> = C.type;
const RARITY_COLOR: Record<string, string | undefined> = C.rarity;
const REWARD = economy.rewards;
const TYPE_NAME = new Map(rules.damageTypes.map((type) => [type.id, type.name.toUpperCase()]));
const BODY = lineHeight('body');
const LABEL = lineHeight('label');
const LOG_KEPT = 30;
const POP_MS = 700;
const HURT_MS = tokens.shake['medium-ms'];
const MARK = 7;
const DECK = { w: 22, h: 30 };
const DECK_CARDS_PER_LAYER = 3;
const DECK_MAX_LAYERS = 6;
const INTEL_W = 104;
const INTEL_GAP = 2;
const TAG_W = 46;
const BLOCK_GAP = 5;
const BLINK_MS = 500;
const PIP = tokens.sprite.icon;
const OUTCOME: Rect = { x: 160, y: 92, w: 320, h: 176 };
const MATCHUP_TEXT: Record<Matchup, string> = {
  weak: 'WEAK SPOT: DOUBLE',
  resist: 'RESISTED: HALF',
  normal: 'NORMAL DAMAGE',
};

export interface BattleOptions {
  readonly announcer: Announcer;
  readonly deck: readonly Card[];
  readonly enemy: EnemyDef;
  readonly field?: string;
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

function markColor(matchup: Matchup | null): string {
  if (matchup === 'weak') return C.currency.light;
  return matchup === 'normal' ? C.text : C['text-muted'];
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, matchup: Matchup | null): void {
  const color = markColor(matchup);
  if (matchup === null) {
    drawText(ctx, '?', x, y - Math.round((BODY - MARK) / 2), 'body', color);
    return;
  }
  ctx.fillStyle = color;
  if (matchup === 'normal') {
    ctx.fillRect(x, y + 1, MARK, 2);
    ctx.fillRect(x, y + 4, MARK, 2);
    return;
  }
  for (let row = 0; row < 4; row += 1) {
    const w = matchup === 'weak' ? 1 + 2 * row : MARK - 2 * row;
    ctx.fillRect(x + (MARK - w) / 2, y + 1 + row, w, 1);
  }
}

function eventColor(event: FightEvent): string {
  if (event.kind === 'cover' || event.kind === 'lost') return C.damage.light;
  if (event.kind === 'shield') return C.shield.light;
  if (event.kind === 'intel' || event.kind === 'combo' || event.kind === 'won') return C.currency.light;
  if (event.kind === 'cookies') return C.currency.base;
  return event.kind === 'hit' ? C['text-strong'] : C.text;
}

function drawCardFace(ctx: CanvasRenderingContext2D, fight: Fight, card: Card, r: Rect, shadow: number): void {
  const cost = costOf(fight, card);
  const affordable = cost <= fight.bandwidth;
  const type = TYPE_COLOR[card.damageType] ?? C.line;
  const inner = { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h - 8 };
  fillRect(ctx, { x: r.x, y: r.y + shadow, w: r.w, h: r.h }, C.ink);
  fillRect(ctx, r, C.card.ink);
  fillRect(ctx, { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 }, RARITY_COLOR[card.rarity] ?? C.line);
  fillRect(ctx, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, C.card.face);

  const costChip = { x: inner.x, y: inner.y, w: 36, h: BODY + 2 };
  const costInk = affordable ? C.ink : C.damage.light;
  const damage = card.turns > 1 ? `${card.damage}x${card.turns}` : `${card.damage}`;
  const right = inner.x + inner.w;
  fillRect(ctx, costChip, affordable ? C.energy.base : C['surface-raised']);
  drawIcon(ctx, 'bandwidth', costChip.x + 2, costChip.y + 2, costInk);
  drawText(ctx, `${cost}`, costChip.x + ICON_SIZE + S.md, costChip.y + 1, 'body', costInk);
  drawIcon(ctx, 'damage', right - ICON_SIZE, inner.y + 2, C.damage.light);
  drawText(ctx, damage, right - ICON_SIZE - S.xs, inner.y + 1, 'body', C.damage.light, 'right');

  const band = { x: inner.x, y: inner.y + 20, w: inner.w, h: BODY };
  fillRect(ctx, band, type);
  drawText(ctx, TYPE_NAME.get(card.damageType) ?? card.damageType, band.x + 3, band.y, 'body', C.card.ink);
  const mark = { x: band.x + band.w - MARK - 5, y: band.y + 1, w: MARK + 4, h: BODY - 2 };
  fillRect(ctx, mark, C.card.ink);
  drawMark(ctx, mark.x + 2, mark.y + 3, knownMatchup(fight, card.damageType));

  const mid = r.x + r.w / 2;
  wrapText(card.name.toUpperCase(), 'body', inner.w)
    .slice(0, 2)
    .forEach((line, i) => {
      drawText(ctx, line, mid, inner.y + 40 + i * BODY, 'body', C.card.text, 'center');
    });
  drawText(ctx, card.family, mid, inner.y + 70, 'body', C['text-muted'], 'center');
  wrapText(card.ability.name.toUpperCase(), 'body', inner.w)
    .slice(0, 2)
    .forEach((line, i) => {
      drawText(ctx, line, mid, inner.y + 86 + i * BODY, 'body', C.energy.light, 'center');
    });
  if (affordable) return;
  ctx.globalAlpha = 0.45;
  fillRect(ctx, r, C.ink);
  ctx.globalAlpha = 1;
}

export function createBattleScreen(options: BattleOptions): Screen {
  const intel = options.intel ?? new Set<string>();
  const { announcer, enemy } = options;
  const fieldDark = FIELDS[`${options.field}-dark`] ?? C.field['indigo-dark'];
  const fieldLight = FIELDS[`${options.field}-light`] ?? C.field['indigo-light'];
  let fight = createFight({ deck: options.deck, enemy, intel });
  let log: LogRow[] = [];
  let selected = -1;
  let focused = 0;
  let hovered = -1;
  let pressed: string | null = null;
  let now = 0;
  let pop: { text: string; color: string; at: number } | null = null;
  let hurtAt = -HURT_MS;

  const regions = () => combatRegions(selected >= 0);
  const strip = createHandStrip(() => ({ count: fight.hand.length, hand: regions().hand }));
  const endButton: Rect = { x: S.md, y: GRID_H - S.md - BUTTON_H - LIP, w: regions().rail.w - 2 * S.md, h: BUTTON_H };
  const playButton = (details: Rect): Rect => ({ ...endButton, x: details.x + S.md, w: details.w - 2 * S.md });
  const recycleButton = (details: Rect): Rect => {
    const play = playButton(details);
    return { ...play, y: play.y - S.md - BUTTON_H - LIP };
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
        const color = event.matchup === 'resist' ? C['text-muted'] : (TYPE_COLOR[event.card.damageType] ?? C.text);
        pop = { text: `-${event.total}${event.matchup === 'weak' ? ' WEAK' : ''}`, color, at: now };
      }
    }
    log = log.slice(-LOG_KEPT);
    selected = -1;
    focused = fight.outcome === 'playing' ? Math.max(0, Math.min(focused, fight.hand.length - 1)) : 0;
  }

  function restart(): void {
    fight = createFight({ deck: options.deck, enemy, intel });
    log = [{ kind: 'turn', turn: 1 }];
    selected = -1;
    focused = 0;
    pop = null;
    announcer.say(`A fight against ${enemy.name} starts.`);
  }

  function select(index: number): void {
    selected = index === selected ? -1 : index;
    strip.reveal(selected, true);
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

  function drawCoverBar(ctx: CanvasRenderingContext2D, bar: Rect): void {
    const move = nextMove(fight);
    const incoming = move?.kind === 'detect' ? Math.min(move.amount, fight.cover) : 0;
    const px = (value: number) => Math.round((bar.w * value) / PLAYER.cover);
    const blink = Math.floor(now / BLINK_MS) % 2 === 0;
    fillRect(ctx, { x: bar.x - 1, y: bar.y - 1, w: bar.w + 2, h: bar.h + 2 }, C.ink);
    fillRect(ctx, { ...bar, w: px(fight.cover) }, C.health.base);
    if (incoming === 0) return;
    const at = { ...bar, x: bar.x + px(fight.cover - incoming), w: px(fight.cover) - px(fight.cover - incoming) };
    fillRect(ctx, at, blink ? C.warning.base : C.warning.deep);
  }

  function drawPips(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const card = fight.hand[selected];
    const spending = card && canPlay(fight, selected) ? costOf(fight, card) : 0;
    for (let i = 0; i < PLAYER.bandwidthMax; i += 1) {
      const pip = { x: x + i * (PIP + S.sm), y, w: PIP, h: PIP };
      const well = { x: pip.x + 2, y: pip.y + 2, w: PIP - 4, h: PIP - 4 };
      const dot = { x: pip.x + 4, y: pip.y + 4, w: PIP - 8, h: PIP - 8 };
      const held = i < fight.bandwidth;
      fillRect(ctx, pip, held ? C.energy.base : C.energy.deep);
      if (held && i >= fight.bandwidth - spending) fillRect(ctx, well, C['text-strong']);
      if (!held) fillRect(ctx, well, C.ink);
      if (!held && i < fight.bandwidth + PLAYER.bandwidthPerTurn) fillRect(ctx, dot, C.energy.deep);
    }
  }

  function drawDeck(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const count = fight.drawPile.length;
    const layers = Math.min(DECK_MAX_LAYERS, Math.ceil(count / DECK_CARDS_PER_LAYER));
    for (let layer = 0; layer < layers; layer += 1) {
      fillRect(ctx, { x, y: y + DECK.h + layer * 2, w: DECK.w, h: 1 }, C.primary);
      fillRect(ctx, { x, y: y + DECK.h + layer * 2 + 1, w: DECK.w, h: 1 }, C.ink);
    }
    fillRect(ctx, { x, y, w: DECK.w, h: DECK.h }, C.ink);
    fillRect(ctx, { x: x + 1, y: y + 1, w: DECK.w - 2, h: DECK.h - 2 }, C.primary);
    fillRect(ctx, { x: x + 3, y: y + 3, w: DECK.w - 6, h: DECK.h - 6 }, C.ink);
    drawText(ctx, `${count}`, x + DECK.w / 2, y + (DECK.h - BODY) / 2, 'body', C['text-strong'], 'center');
  }

  function drawRail(ctx: CanvasRenderingContext2D, rail: Rect): void {
    const x = rail.x + S.md;
    const w = rail.w - 2 * S.md;
    const move = nextMove(fight);
    const doomed = move?.kind === 'detect' && move.amount >= fight.cover;
    let y = rail.y + S.md;
    fillRect(ctx, rail, C.surface);
    fillRect(ctx, { x: rail.x + rail.w - 1, y: rail.y, w: 1, h: rail.h }, C.ink);
    drawText(ctx, `TURN ${fight.turn}`, x, y, 'label', C['text-strong']);
    y += LABEL + S.lg;

    const hurt = now - hurtAt < HURT_MS;
    drawText(ctx, 'COVER', x, y, 'label', C['text-muted']);
    y += LABEL + S.xs;
    fillRect(ctx, { x, y, w, h: lineHeight('heading') + S.sm }, hurt ? C.damage.deep : C.ink);
    const coverColor = doomed ? C.damage.light : C.health.light;
    drawText(ctx, `${fight.cover}`, x + w - S.sm, y + S.xs, 'heading', coverColor, 'right');
    y += lineHeight('heading') + S.sm + S.sm;
    drawCoverBar(ctx, { x, y, w, h: 6 });
    y += 6 + S.xl;

    drawIcon(ctx, 'bandwidth', x, y + 1, C.energy.base);
    drawText(ctx, 'BANDWIDTH', x + ICON_SIZE + S.sm, y, 'label', C['text-muted']);
    y += LABEL + S.sm;
    drawPips(ctx, x, y);
    y += PIP + S.xl;

    const bonus =
      fight.hand.length * REWARD.perCardLeftInHand.amount + fight.bandwidth * REWARD.perUnspentBandwidth.amount;
    drawText(ctx, 'WIN BONUS', x, y, 'label', C['text-muted']);
    y += LABEL + S.xs;
    drawIcon(ctx, 'cookie', x, y, C.currency.base);
    drawText(ctx, `+${bonus}`, x + ICON_SIZE + S.sm, y - 1, 'body', C.currency.base);
    y += ICON_SIZE + S.lg;
    drawDeck(ctx, x, y);

    if (enemy.placeholder) drawText(ctx, 'STAND-IN ENEMY', x, endButton.y - S.md - LABEL, 'label', C.line);
    drawButton(ctx, endButton, 'End turn', 'primary', pressed === 'end' ? 'pressed' : 'idle');
  }

  function drawIntel(ctx: CanvasRenderingContext2D, box: Rect): void {
    drawPanel(ctx, box);
    DAMAGE_TYPES.forEach((type, i) => {
      const row = { x: box.x + 3, y: box.y + 3 + i * (BODY + INTEL_GAP), w: box.w - 6, h: BODY };
      fillRect(ctx, row, C.ink);
      fillRect(ctx, { x: row.x, y: row.y, w: 4, h: row.h }, TYPE_COLOR[type] ?? C.line);
      drawText(ctx, TYPE_NAME.get(type) ?? type, row.x + 4 + S.sm, row.y, 'body', C.text);
      drawMark(ctx, row.x + row.w - MARK - S.sm, row.y + 4, knownMatchup(fight, type));
    });
  }

  function drawEnemy(ctx: CanvasRenderingContext2D, area: Rect): void {
    const intelH = DAMAGE_TYPES.length * (BODY + INTEL_GAP) - INTEL_GAP + 6;
    const intel = { x: area.x + area.w - S.md - INTEL_W, y: area.y + S.sm + 2, w: INTEL_W, h: intelH };
    const mid = Math.round(area.x + (intel.x - area.x) / 2);
    const move = nextMove(fight);
    const intent = !move ? 'SKIPS' : move.kind === 'detect' ? `-${move.amount} COVER` : `+${move.amount} SHIELD`;
    const chipW = textWidth(intent, 'body') + 2 * S.md + BODY;
    const chip = { x: mid - Math.round(chipW / 2), y: area.y + S.sm, w: chipW, h: BODY + 2 };
    drawIntel(ctx, intel);
    fillRect(ctx, chip, C.warning.base);
    fillRect(ctx, { x: chip.x + 2, y: chip.y + 2, w: BODY - 2, h: BODY - 2 }, C.ink);
    drawText(ctx, '!', chip.x + 2 + (BODY - 2) / 2, chip.y + 1, 'body', C.warning.light, 'center');
    drawText(ctx, intent, chip.x + BODY + S.sm, chip.y + 1, 'body', C.ink);

    const size = tokens.sprite.enemy;
    const body = { x: mid - size / 2, y: area.y + 24, w: size, h: size };
    const struck = pop !== null && now - pop.at < tokens.timing['hitstop-big'];
    fillRect(ctx, { x: body.x - 1, y: body.y - 1, w: size + 2, h: size + 2 }, C.ink);
    fillRect(ctx, body, struck ? C['text-strong'] : fight.hp === 0 ? C.surface : C.shield.deep);
    for (let line = 12; line < size; line += 12) {
      fillRect(ctx, { x: body.x, y: body.y + line, w: size, h: 1 }, C.ink);
      fillRect(ctx, { x: body.x + line, y: body.y, w: 1, h: size }, C.ink);
    }
    fillRect(ctx, { x: body.x + 18, y: body.y + 14, w: 12, h: 20 }, fight.hp === 0 ? C.ink : C.shield.light);
    drawText(ctx, enemy.name.toUpperCase(), mid, body.y + size + S.xs, 'label', C['text-strong'], 'center');

    const bar = { x: mid - 60, y: body.y + size + S.xs + LABEL + S.sm, w: 120, h: 6 };
    const shieldW = Math.min(bar.w, Math.round((bar.w * fight.shield) / enemy.hp));
    fillRect(ctx, { x: bar.x - 1, y: bar.y - 1, w: bar.w + 2, h: bar.h + 2 }, C.ink);
    fillRect(ctx, { ...bar, w: Math.round((bar.w * fight.hp) / enemy.hp) }, C.damage.base);
    fillRect(ctx, { x: bar.x, y: bar.y - 4, w: shieldW, h: 3 }, C.shield.base);
    drawText(ctx, `${fight.hp}`, bar.x + bar.w + S.sm, bar.y - 4, 'body', C.damage.light);
    if (fight.shield > 0) drawText(ctx, `${fight.shield}`, bar.x - S.sm, bar.y - 4, 'body', C.shield.light, 'right');

    if (!pop || now - pop.at > POP_MS) return;
    const rise = Math.round(((now - pop.at) / POP_MS) * 12);
    const at = { x: mid, y: body.y + 8 - rise };
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      drawText(ctx, pop.text, at.x + dx, at.y + dy, 'display', C.ink, 'center');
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
            fillRect(ctx, { x: left, y: y + BODY / 2, w: width, h: 1 }, C.line);
            fillRect(ctx, { x: left + (width - titleW) / 2, y, w: titleW, h: BODY }, C.surface);
            drawText(ctx, title, left + width / 2, y, 'label', C['text-muted'], 'center');
          },
        });
        last = null;
        continue;
      }
      const { side, color } = row;
      const tint = side === 'you' ? C.energy.base : C.warning.base;
      const opens = side !== last;
      if (opens && last !== null) {
        visuals.push({
          h: BLOCK_GAP,
          draw: (y) => fillRect(ctx, { x: left, y: y + 2, w: width, h: 1 }, C['surface-raised']),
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
                C.ink,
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
    drawPanel(ctx, panel);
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

  function drawHand(ctx: CanvasRenderingContext2D): void {
    const hand = regions().hand;
    const all = strip.slots();
    clipTo(ctx, hand, () => {
      for (const i of drawOrder(all.length, selected)) {
        const slot = all[i];
        const card = fight.hand[i];
        if (!slot || !card) continue;
        const lift = i === selected ? tokens.card['select-lift'] : i === hovered ? tokens.card['hover-lift'] : 0;
        const rect = { ...slot, y: slot.y - lift };
        drawCardFace(ctx, fight, card, rect, tokens.shadow.rest + lift);
        if (selected >= 0 && i !== selected) dimRect(ctx, rect);
        if (i === focused) drawFocusRing(ctx, rect);
      }
    });
    const more = strip.more();
    drawMoreTabs(ctx, hand, more.left, more.right);
  }

  function drawDetails(ctx: CanvasRenderingContext2D, details: Rect, card: Card): void {
    const x = details.x + S.md;
    const width = details.w - 2 * S.md;
    const button = playButton(details);
    const swap = recycleButton(details);
    const cost = costOf(fight, card);
    const matchup = knownMatchup(fight, card.damageType);
    let y = details.y + S.md;
    const write = (text: string, style: 'heading' | 'body', color: string) => {
      for (const line of wrapText(text, style, width)) {
        if (y + lineHeight(style) > swap.y - S.sm) return;
        drawText(ctx, line, x, y, style, color);
        y += lineHeight(style);
      }
    };
    fillPanel(ctx, details, C.ink);
    fillRect(ctx, { x: details.x, y: details.y, w: 1, h: details.h }, C.line);
    write(card.name.toUpperCase(), 'heading', C['text-strong']);
    if (card.aka.length > 0) write(`Also known as ${card.aka.join(', ')}`, 'body', C['text-muted']);
    y += S.sm;
    write(`COST: ${cost} BANDWIDTH`, 'body', C.energy.light);
    const lasts = card.turns > 1 ? `, EACH TURN FOR ${card.turns} TURNS` : '';
    write(`DAMAGE: ${card.damage} ${TYPE_NAME.get(card.damageType)}${lasts}`, 'body', C.damage.light);
    write(`VS THIS ENEMY: ${matchup ? MATCHUP_TEXT[matchup] : '? NOT TRIED YET'}`, 'body', markColor(matchup));
    write(`${card.rarity} ${card.family} ${card.specialty}`.toUpperCase(), 'body', C['text-muted']);
    y += S.sm;
    write(card.ability.name.toUpperCase(), 'body', C['text-strong']);
    write(card.ability.text, 'body', C.text);
    y += S.sm;
    write(card.flavor, 'body', C['text-muted']);
    const swapState = !canRecycle(fight) ? 'disabled' : pressed === 'recycle' ? 'pressed' : 'idle';
    drawButton(ctx, swap, 'Recycle for a new card', 'neutral', swapState);
    const able = canPlay(fight, selected);
    const state = !able ? 'disabled' : pressed === 'play' ? 'pressed' : 'idle';
    drawButton(ctx, button, able ? `Play for ${cost} Bandwidth` : `Needs ${cost} Bandwidth`, 'confirm', state);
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
    fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, C.ink);
    ctx.globalAlpha = 1;
    drawPanel(ctx, OUTCOME);
    const title = won ? 'BREACHED' : 'CAUGHT';
    drawText(
      ctx,
      title,
      OUTCOME.x + OUTCOME.w / 2,
      OUTCOME.y + S.md,
      'display',
      won ? C.currency.light : C.damage.light,
      'center',
    );
    let y = OUTCOME.y + S.md + lineHeight('display') + S.md;
    for (const line of lines) {
      const color = line.includes('+') ? C.currency.light : C.text;
      for (const part of wrapText(line, 'body', OUTCOME.w - 2 * S.lg)) {
        drawText(ctx, part, OUTCOME.x + S.lg, y, 'body', color);
        y += BODY;
      }
    }
    outcomeButtons().forEach((button, i) => {
      drawButton(ctx, button.rect, button.label, button.kind, pressed === button.label ? 'pressed' : 'idle');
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
    const r = regions();
    const overPlay = r.details !== null && contains(playButton(r.details), input.x, input.y);
    const overRecycle = r.details !== null && contains(recycleButton(r.details), input.x, input.y);
    const overEnd = contains(endButton, input.x, input.y);
    const tapped = strip.pointer(input);
    if (input.kind === 'leave') {
      hovered = -1;
      pressed = null;
    } else if (input.kind === 'move') {
      hovered = strip.dragging ? -1 : strip.cardAt(input.x, input.y);
    } else if (input.kind === 'down') {
      pressed = overPlay ? 'play' : overRecycle ? 'recycle' : overEnd ? 'end' : null;
      const inHand = contains(r.hand, input.x, input.y);
      if (!pressed && !inHand && r.details && !contains(r.details, input.x, input.y)) selected = -1;
    } else {
      if (tapped !== null && tapped >= 0) {
        focused = tapped;
        select(tapped);
      }
      const fire = pressed;
      pressed = null;
      if (fire === 'play' && overPlay) play();
      if (fire === 'recycle' && overRecycle) recycle();
      if (fire === 'end' && overEnd) apply(endTurn(fight), 'enemy');
    }
  }

  restart();

  return {
    draw(ctx, timeMs) {
      now = timeMs;
      const r = regions();
      const card = fight.hand[selected];
      fillRect(ctx, { x: 0, y: 0, w: GRID_W, h: GRID_H }, fieldDark);
      fillRect(ctx, r.table, fieldLight);
      drawTable(ctx, r.table);
      drawEnemy(ctx, r.enemies);
      drawRail(ctx, r.rail);
      drawHand(ctx);
      if (r.details && card) drawDetails(ctx, r.details, card);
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
      else if (key.toLowerCase() === 'e' && fight.outcome === 'playing') apply(endTurn(fight), 'enemy');
      else if (key.toLowerCase() === 'r' && selected >= 0) recycle();
      else return false;
      if (fight.outcome === 'playing') strip.reveal(selected >= 0 ? selected : focused, selected >= 0);
      return true;
    },
    scroll(input) {
      const inHand = fight.outcome === 'playing' && contains(regions().hand, input.x, input.y);
      return inHand && strip.scrollBy(input.delta);
    },
  };
}
