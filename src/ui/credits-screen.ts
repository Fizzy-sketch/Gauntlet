// The credits: who made the game, what it is made with, and whose work it borrows (DESIGN.md, D-105). Owner: Cameron (lead).
import type { Announcer } from './announcer';
import { createButtonSet } from './buttons';
import { BUTTON_H, drawPanel, fillRect } from './components';
import { F } from './fight-theme';
import type { Rect } from './layout';
import type { Screen } from './shell';
import { drawText, lineHeight, wrapText } from './text';

export interface CreditsOptions {
  readonly announcer: Announcer;
  readonly onClose: () => void;
}

export const TEAM: readonly (readonly [string, string])[] = [
  ['Cameron Wichman', 'UI'],
  ['Tony Veliz', 'Level design'],
  ['Cameron Acquaviva', 'Character design'],
  ['Emma Franco', 'Music'],
  ['Jacqueline Ponce', 'Level design'],
  ['Jake Mancilla', 'Executive director and quality control'],
];

export const NOTES: readonly (readonly [string, string])[] = [
  [
    'Made with',
    'Higgsfield for the card art, scenes and enemy animations. Claude Code and Codex for code and concept art.',
  ],
  ['Fonts', 'Jersey 15 by The Soft Type Project Authors and Departure Mono by Helena Zhang (SIL OFL 1.1).'],
  ['Palette', 'Resurrect 64 by Kerrie Lake and a Cyber Punk swatch set.'],
  ['Fan art', 'The Nightmare Eclipse crate is fan art of Reze from Chainsaw Man by Tatsuki Fujimoto.'],
  ['Names', 'Vendor and threat-group names belong to their owners. No affiliation or endorsement.'],
];

const LEFT: Rect = { x: 16, y: 30, w: 228, h: 284 };
const RIGHT: Rect = { x: 256, y: 30, w: 368, h: 284 };
const PAD = 12;
const BODY = lineHeight('body');
const LABEL = lineHeight('label');

export function createCreditsScreen(options: CreditsOptions): Screen {
  const buttons = createButtonSet(() => [
    { rect: { x: 320 - 60, y: 324, w: 120, h: BUTTON_H }, label: 'Back', kind: 'primary', act: options.onClose },
  ]);
  options.announcer.say(
    `Credits. ${TEAM.map(([name, role]) => `${name}, ${role}`).join('. ')}. Starring Hsiawen Hull as the final boss. ${NOTES.map(([head, text]) => `${head}: ${text}`).join(' ')}`,
  );

  return {
    draw(ctx) {
      fillRect(ctx, { x: 0, y: 0, w: 640, h: 360 }, F.sky);
      drawText(ctx, 'CREDITS', 320, 10, 'label', F.accent, 'center');
      drawPanel(ctx, LEFT);
      drawPanel(ctx, RIGHT);

      let y = LEFT.y + PAD;
      drawText(ctx, 'THE TEAM', LEFT.x + PAD, y, 'label', F.cookies.light);
      y += LABEL + 6;
      for (const [name, role] of TEAM) {
        drawText(ctx, name, LEFT.x + PAD, y, 'body', F.strong);
        y += BODY;
        for (const line of wrapText(role, 'body', LEFT.w - 2 * PAD - 12)) {
          drawText(ctx, line, LEFT.x + PAD + 12, y, 'body', F.muted);
          y += BODY;
        }
        y += 3;
      }
      y += 4;
      drawText(ctx, 'STARRING', LEFT.x + PAD, y, 'label', F.cookies.light);
      y += LABEL + 2;
      for (const line of wrapText('Hsiawen Hull as the final boss', 'body', LEFT.w - 2 * PAD)) {
        drawText(ctx, line, LEFT.x + PAD, y, 'body', F.strong);
        y += BODY;
      }

      y = RIGHT.y + PAD;
      for (const [head, text] of NOTES) {
        drawText(ctx, head.toUpperCase(), RIGHT.x + PAD, y, 'label', F.cookies.light);
        y += LABEL;
        for (const line of wrapText(text, 'body', RIGHT.w - 2 * PAD)) {
          drawText(ctx, line, RIGHT.x + PAD, y, 'body', F.text);
          y += BODY;
        }
        y += 4;
      }
      buttons.draw(ctx);
    },
    needsFrame: () => false,
    pointer(input) {
      buttons.pointer(input);
    },
    key(key) {
      if (key === 'Escape') options.onClose();
      else return buttons.key(key);
      return true;
    },
  };
}
