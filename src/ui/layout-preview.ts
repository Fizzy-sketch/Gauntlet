// A layout preview of the combat screen with stand-in content. It holds no combat rules. Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { runPath, type Stop } from '../levels';
import type { Announcer } from './announcer';
import {
  BUTTON_H,
  clipTo,
  dimRect,
  drawButton,
  drawFocusRing,
  drawMoreTabs,
  drawPanel,
  drawWell,
  fillPanel,
  fillRect,
} from './components';
import { createHandStrip } from './hand-strip';
import { combatRegions, contains, drawOrder, type Rect } from './layout';
import type { PointerInput, Screen } from './shell';
import { drawText, lineHeight, wrapText } from './text';

const C = tokens.colors;
const S = tokens.spacing;
const FIELDS: Record<string, string | undefined> = C.field;
const STAND_IN_HAND = 8;
const STAND_IN_STATS = [
  { label: 'Cover', value: '40', color: C.health.light },
  { label: 'Bandwidth', value: '3', color: C.energy.light },
  { label: 'Cookies', value: '150', color: C.currency.light },
];

function fieldColor(stop: Stop, shade: 'dark' | 'light'): string {
  return FIELDS[`${stop.field}-${shade}`] ?? C.surface;
}

function firstStop(): Stop {
  const stop = runPath()[0];
  if (!stop) throw new Error('The run path is empty');
  return stop;
}

export function createLayoutPreview(announcer: Announcer): Screen {
  const stop = firstStop();
  let selected = -1;
  let focused = 0;
  let hovered = -1;
  let playPressed = false;

  const regions = () => combatRegions(selected >= 0);
  const strip = createHandStrip(() => ({ count: STAND_IN_HAND, hand: regions().hand }));
  const playButton = (details: Rect): Rect => ({
    x: details.x + S.md,
    y: details.y + details.h - S.md - BUTTON_H - tokens.shadow.lip,
    w: details.w - 2 * S.md,
    h: BUTTON_H,
  });

  const select = (index: number) => {
    selected = index === selected ? -1 : index;
    strip.reveal(selected, true);
    if (selected >= 0) announcer.say(`Stand-in card ${selected + 1} selected. Details open.`);
    else announcer.say('Details closed.');
  };

  function drawRail(ctx: CanvasRenderingContext2D, rail: Rect): void {
    fillRect(ctx, rail, C.surface);
    fillRect(ctx, { x: rail.x + rail.w - 1, y: rail.y, w: 1, h: rail.h }, C.ink);
    let y = rail.y + S.md;
    drawText(ctx, 'LEVEL TRACK', rail.x + S.md, y, 'label', C['text-muted']);
    y += lineHeight('label') + S.sm;
    const nodes = [1, 2, 3, 4, null];
    const gap = (rail.w - 2 * S.md - tokens.sprite.icon) / (nodes.length - 1);
    nodes.forEach((level, i) => {
      const here = level === stop.level;
      const node = { x: Math.round(rail.x + S.md + gap * i), y, w: tokens.sprite.icon, h: tokens.sprite.icon };
      fillRect(ctx, node, C.ink);
      fillRect(ctx, { x: node.x + 2, y: node.y + 2, w: node.w - 4, h: node.h - 4 }, here ? C['text-strong'] : C.line);
    });
    y += tokens.sprite.icon + S.sm;
    drawText(ctx, `BATTLE ${stop.battle ?? 1} OF 5`, rail.x + S.md, y, 'label', C.text);
    y += lineHeight('label') + S.lg;
    for (const stat of STAND_IN_STATS) {
      drawText(ctx, stat.label.toUpperCase(), rail.x + S.md, y, 'label', C['text-muted']);
      y += lineHeight('label') + S.xs;
      drawWell(
        ctx,
        { x: rail.x + S.md, y, w: rail.w - 2 * S.md, h: lineHeight('heading') + S.sm },
        stat.value,
        stat.color,
      );
      y += lineHeight('heading') + S.sm + S.md;
    }
    drawText(ctx, 'LAYOUT PREVIEW', rail.x + S.md, rail.y + rail.h - S.md - lineHeight('label'), 'label', C.line);
  }

  function drawEnemies(ctx: CanvasRenderingContext2D, area: Rect): void {
    const size = tokens.sprite.enemy;
    const body = { x: Math.round(area.x + (area.w - size) / 2), y: area.y + S.xl, w: size, h: size };
    fillRect(ctx, { x: body.x - 1, y: body.y - 1, w: size + 2, h: size + 2 }, C.ink);
    fillRect(ctx, body, C['surface-raised']);
    drawText(ctx, 'ENEMY', body.x + size / 2, body.y - lineHeight('label') - S.xs, 'label', C['text-strong'], 'center');
    const badge = tokens.sprite.icon;
    for (let i = 0; i < 3; i += 1) {
      const x = body.x + size / 2 - (3 * badge + 2 * S.sm) / 2 + i * (badge + S.sm);
      fillRect(ctx, { x: Math.round(x), y: body.y + size + S.sm, w: badge, h: badge }, C.ink);
      drawText(ctx, '?', Math.round(x) + badge / 2, body.y + size + S.sm - 1, 'body', C['text-muted'], 'center');
    }
  }

  function drawHand(ctx: CanvasRenderingContext2D): void {
    const hand = regions().hand;
    const all = strip.slots();
    clipTo(ctx, hand, () => {
      for (const i of drawOrder(all.length, selected)) {
        const slot = all[i];
        if (!slot) continue;
        const lift = i === selected ? tokens.card['select-lift'] : i === hovered ? tokens.card['hover-lift'] : 0;
        const card = { ...slot, y: slot.y - lift };
        fillRect(ctx, { x: card.x, y: card.y + tokens.shadow.rest + lift, w: card.w, h: card.h }, C.ink);
        fillRect(ctx, card, C.card.ink);
        fillRect(ctx, { x: card.x + 1, y: card.y + 1, w: card.w - 2, h: card.h - 2 }, C.rarity.commodity);
        fillRect(ctx, { x: card.x + 3, y: card.y + 3, w: card.w - 6, h: card.h - 6 }, C.card.face);
        drawText(ctx, `CARD ${i + 1}`, card.x + card.w / 2, card.y + S.md, 'label', C.card.text, 'center');
        if (selected >= 0 && i !== selected) dimRect(ctx, card);
        if (i === focused) drawFocusRing(ctx, card);
      }
    });
    const more = strip.more();
    drawMoreTabs(ctx, hand, more.left, more.right);
  }

  function drawDetails(ctx: CanvasRenderingContext2D, details: Rect): void {
    fillPanel(ctx, details, C.ink);
    fillRect(ctx, { x: details.x, y: details.y, w: 1, h: details.h }, C.line);
    const x = details.x + S.md;
    let y = details.y + S.md;
    drawText(ctx, `CARD ${selected + 1}`, x, y, 'heading', C['text-strong']);
    y += lineHeight('heading') + S.sm;
    drawText(ctx, 'RARITY / TYPE / FAMILY', x, y, 'label', C['text-muted']);
    y += lineHeight('label') + S.md;
    const body = 'Rules text, also-known-as and flavor for the selected card go here. The fight stays visible.';
    for (const line of wrapText(body, 'body', details.w - 2 * S.md)) {
      drawText(ctx, line, x, y, 'body', C.text);
      y += lineHeight('body');
    }
    drawButton(ctx, playButton(details), 'Play', 'confirm', playPressed ? 'pressed' : 'idle');
  }

  return {
    draw(ctx) {
      const r = regions();
      fillRect(ctx, { x: 0, y: 0, w: tokens.grid.width, h: tokens.grid.height }, fieldColor(stop, 'dark'));
      fillRect(ctx, r.table, fieldColor(stop, 'light'));
      drawPanel(
        ctx,
        { x: r.table.x + S.md, y: r.table.y + S.md, w: r.table.w - 2 * S.md, h: r.table.h - 2 * S.md - 2 },
        'Table',
      );
      drawEnemies(ctx, r.enemies);
      drawRail(ctx, r.rail);
      drawHand(ctx);
      if (r.details) drawDetails(ctx, r.details);
    },
    pointer(input: PointerInput) {
      const r = regions();
      const overPlay = r.details !== null && contains(playButton(r.details), input.x, input.y);
      const tapped = strip.pointer(input);
      if (input.kind === 'leave') {
        hovered = -1;
        playPressed = false;
      } else if (input.kind === 'move') {
        hovered = strip.dragging ? -1 : strip.cardAt(input.x, input.y);
      } else if (input.kind === 'down') {
        playPressed = overPlay;
        const inHand = contains(r.hand, input.x, input.y);
        if (!overPlay && !inHand && r.details && !contains(r.details, input.x, input.y)) select(selected);
      } else {
        if (tapped !== null && tapped >= 0) {
          focused = tapped;
          select(tapped);
        }
        if (playPressed && overPlay) announcer.say('Play pressed. Combat is not connected to this preview.');
        playPressed = false;
      }
    },
    scroll(input) {
      return contains(regions().hand, input.x, input.y) && strip.scrollBy(input.delta);
    },
    key(key) {
      if (key === 'ArrowRight') focused = (focused + 1) % STAND_IN_HAND;
      else if (key === 'ArrowLeft') focused = (focused + STAND_IN_HAND - 1) % STAND_IN_HAND;
      else if (key === 'Enter' || key === ' ') select(focused);
      else if (key === 'Escape' && selected >= 0) select(selected);
      else return false;
      strip.reveal(selected >= 0 ? selected : focused, selected >= 0);
      return true;
    },
  };
}
