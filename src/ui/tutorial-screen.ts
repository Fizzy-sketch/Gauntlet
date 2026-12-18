// How to play: five pages before a first run, each with a real piece of the game beside a few lines (DESIGN.md, D-102). Owner: Cameron (lead).
import { drawCardAt } from '../cards/card-cache';
import { preloadCards } from '../cards/card-scenes';
import { drawText as pixelText } from '../cards/pixel-font';
import { cardById, type Matchup } from '../combat';
import type { Announcer } from './announcer';
import { createButtonSet } from './buttons';
import { BUTTON_H, drawButton, drawPanel, fillRect } from './components';
import { drawFightCard, drawMark, MATCHUP_LABEL, MATCHUP_UNKNOWN } from './fight-card';
import { F } from './fight-theme';
import { drawIcon } from './icons';
import type { Rect } from './layout';
import type { Screen } from './shell';
import { drawText, lineHeight, wrapText } from './text';

export interface TutorialOptions {
  readonly announcer: Announcer;
  readonly onDone: () => void;
  readonly doneLabel?: string;
}

interface Page {
  readonly title: string;
  readonly body: string;
  art(ctx: CanvasRenderingContext2D, area: Rect): void;
}

const PANEL: Rect = { x: 24, y: 30, w: 592, h: 272 };
const ART: Rect = { x: 40, y: 64, w: 230, h: 220 };
const TEXT_X = 292;
const TEXT_W = 304;
const BUTTON_Y = 316;
const BODY = lineHeight('body');
const SAMPLE = { attack: 'fancy-bear', status: 'slippy-spider', other: 'sqlmap' };
const MARKS: readonly (Matchup | null)[] = ['weak', 'normal', 'resist', null];
// The family combos in a few words each; the card details in a fight give the full rule.
const COMBOS: readonly (readonly [string, string])[] = [
  ['SPIDER WEB', 'LATER CARDS +1 PER SPIDER, MAX +3'],
  ['JACKAL MOB', 'EACH JACKAL AFTER THE FIRST +2'],
  ['BEAR PACK HUNT', 'EACH BEAR AFTER THE FIRST +4'],
  ['AI AUTOMATION', 'NEXT AI CARDS COST 1 LESS'],
  ['TOOL TOOLKIT', '2ND TOOL IN A TURN DRAWS 1'],
  ['KITTEN LURE', 'THEN PHISH CARDS COST 1 LESS'],
  ['PANDA PATIENCE', 'LATER PANDAS LAST 1 TURN MORE'],
  ['CHOLLIMA REVENUE', '2 PLAYED: +25 COOKIES A KILL'],
];

function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  share: number,
  color: string,
  icon?: 'hourglass',
): void {
  if (icon) drawIcon(ctx, icon, x, y + 1, color);
  drawText(ctx, label, x + (icon ? 16 : 0), y, 'label', F.text);
  fillRect(ctx, { x, y: y + 16, w: 200, h: 10 }, F.ink);
  fillRect(ctx, { x: x + 1, y: y + 17, w: Math.round(198 * share), h: 8 }, color);
}

function fightCard(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, cost: number): void {
  drawFightCard(ctx, cardById(id), x, y, { cost, affordable: true, matchup: null, timeMs: 0 });
}

const PAGES: readonly Page[] = [
  {
    title: 'Beat the enemy before it finds you',
    body: 'In each fight, bring the enemy health to zero. Every turn the enemy hunts for you and takes seconds off your Cover. If your Cover runs out, you are caught and the fight is lost.',
    art(ctx, { x, y }) {
      bar(ctx, x + 14, y + 30, 'ENEMY HEALTH', 0.7, F.damage.base);
      bar(ctx, x + 14, y + 82, 'YOUR COVER: 45 SECONDS', 0.85, F.cover.base, 'hourglass');
      drawIcon(ctx, 'detect', x + 14, y + 150, F.warning.base);
      drawText(ctx, 'ENEMY DETECTS: -6 SECONDS', x + 32, y + 150, 'label', F.warning.light);
    },
  },
  {
    title: 'Play cards',
    body: 'A card costs Bandwidth, the number at its top left, and deals the damage at its top right. You get more Bandwidth every turn. The colored band shows the damage type.',
    art(ctx, { x, y }) {
      fightCard(ctx, SAMPLE.attack, x + 77, y + 50, 4);
      drawText(ctx, 'COST', x + 70, y + 30, 'label', F.bandwidth.light, 'center');
      drawText(ctx, 'DAMAGE', x + 160, y + 30, 'label', F.damage.light, 'center');
      drawText(ctx, 'DAMAGE TYPE', x + 115, y + 156, 'label', F.text, 'center');
    },
  },
  {
    title: 'Place cards, then end the turn',
    body: 'Click a card to put it on the stage. Attacks go on the right, and cards with a lightning bolt help you on the left. Press END TURN: your attacks hit, then the enemy makes its move.',
    art(ctx, { x, y }) {
      fightCard(ctx, SAMPLE.status, x + 10, y + 30, 1);
      fightCard(ctx, SAMPLE.other, x + 96, y + 30, 0);
      drawButton(ctx, { x: x + 50, y: y + 150, w: 130, h: BUTTON_H }, 'END TURN', 'primary');
    },
  },
  {
    title: 'Find the weakness',
    body: 'Each enemy is weak to some damage types and resists others. A ? on a card means you have not tried its type on this enemy yet. Hit a weakness for double damage.',
    art(ctx, { x, y }) {
      MARKS.forEach((matchup, i) => {
        const top = y + 40 + i * 36;
        fillRect(ctx, { x: x + 20, y: top - 3, w: 14, h: 14 }, F.ink);
        drawMark(ctx, x + 23, top, matchup);
        drawText(ctx, matchup ? MATCHUP_LABEL[matchup] : MATCHUP_UNKNOWN, x + 46, top - 1, 'label', F.text);
      });
    },
  },
  {
    title: 'Combos',
    body: 'Cards of the same family help each other. The family is on the stripe at the bottom of a card. Play them in the same turn or the same fight for a bonus. In a fight, a gold tag over a card in your hand shows the combo it gets if you play it now.',
    art(ctx, { x, y }) {
      COMBOS.forEach(([name, effect], i) => {
        const top = y + 4 + i * 27;
        pixelText(ctx, name, x + 6, top, F.cookies.light);
        pixelText(ctx, effect, x + 6, top + 10, F.text);
      });
    },
  },
  {
    title: 'Cookies and the shop',
    body: 'Wins pay Cookies. Click the merchant ship on the map to buy cards at the market or open crates. On Easy and Medium every card you own fights. On Hard, open your DECK and choose the twenty you fight with.',
    art(ctx, { x, y }) {
      drawIcon(ctx, 'cookie', x + 20, y + 40, F.cookies.base);
      drawText(ctx, '+60 COOKIES', x + 38, y + 40, 'label', F.cookies.light);
      drawCardAt(ctx, cardById(SAMPLE.attack), x + 65, y + 70, 1, 2);
    },
  },
];

export function createTutorialScreen(options: TutorialOptions): Screen {
  let page = 0;
  let drawnReady = false;
  const pictures = preloadCards(Object.values(SAMPLE), ['scene', 'big', 'small']);
  const last = () => page === PAGES.length - 1;

  function go(to: number): void {
    if (to >= PAGES.length) {
      options.onDone();
      return;
    }
    page = Math.max(0, to);
    drawnReady = false;
    const shown = PAGES[page];
    if (shown) options.announcer.say(`${shown.title}. ${shown.body}`);
  }

  const buttons = createButtonSet(() => [
    {
      rect: { x: PANEL.x, y: BUTTON_Y, w: 96, h: BUTTON_H },
      label: 'Back',
      kind: 'neutral',
      disabled: page === 0,
      act: () => go(page - 1),
    },
    {
      rect: { x: PANEL.x + PANEL.w / 2 - 48, y: BUTTON_Y, w: 96, h: BUTTON_H },
      label: 'Skip',
      kind: 'neutral',
      act: () => options.onDone(),
    },
    {
      rect: { x: PANEL.x + PANEL.w - 176, y: BUTTON_Y, w: 176, h: BUTTON_H },
      label: last() ? (options.doneLabel ?? 'Choose difficulty') : 'Next',
      kind: 'primary',
      act: () => go(page + 1),
    },
  ]);
  go(0);

  return {
    draw(ctx) {
      const shown = PAGES[page];
      if (!shown) return;
      fillRect(ctx, { x: 0, y: 0, w: 640, h: 360 }, F.sky);
      drawText(ctx, 'HOW TO PLAY', 320, 8, 'label', F.muted, 'center');
      drawPanel(ctx, PANEL);
      shown.art(ctx, ART);
      drawText(ctx, shown.title.toUpperCase(), TEXT_X, 64, 'label', F.accent);
      wrapText(shown.body, 'body', TEXT_W).forEach((line, i) => {
        drawText(ctx, line, TEXT_X, 92 + i * BODY, 'body', F.strong);
      });
      PAGES.forEach((_, i) => {
        fillRect(ctx, { x: 320 - PAGES.length * 6 + i * 12, y: 290, w: 8, h: 4 }, i === page ? F.accent : F.line);
      });
      buttons.draw(ctx, false);
      drawnReady = pictures();
    },
    needsFrame() {
      return !drawnReady;
    },
    pointer(input) {
      buttons.pointer(input);
    },
    key(key) {
      if (key === 'ArrowRight' || key === 'Enter' || key === ' ') go(page + 1);
      else if (key === 'ArrowLeft') go(page - 1);
      else if (key === 'Escape') options.onDone();
      else return false;
      return true;
    },
  };
}

export const TUTORIAL_PAGES = PAGES.length;
