import { describe, expect, it } from 'vitest';
import { clipTo, drawButton, drawPanel, fillPanel } from './components';
import { checkFit } from './fit-check';
import { createLayoutPreview } from './layout-preview';
import { drawText, textWidth, wrapText } from './text';

const INK = '#000';
const silent = { say: () => undefined, remove: () => undefined };

describe('textWidth', () => {
  it('gives 7 dp for each character of body text, the advance of Departure Mono at 11', () => {
    expect(textWidth('Recycle', 'body')).toBe(49);
  });

  it('adds the letter spacing of a label and doubles the advance of a heading', () => {
    expect(textWidth('PLAY', 'label')).toBe(32);
    expect(textWidth('PLAY', 'heading')).toBe(56);
  });

  it('adds the advance of each letter of display text, which is not the same for all letters', () => {
    expect(textWidth('I', 'display')).toBe(5);
    expect(textWidth('BREACHED', 'display')).toBe(94);
    expect(textWidth('I', 'display-lg')).toBe(10);
  });
});

describe('wrapText', () => {
  it('keeps each line inside the width', () => {
    const lines = wrapText('Your whole deck comes with you to the next fight.', 'body', 288);
    expect(lines.length).toBe(2);
    for (const line of lines) expect(textWidth(line, 'body')).toBeLessThanOrEqual(288);
  });
});

describe('checkFit', () => {
  it('reports a button label that is wider than the button', () => {
    const rect = { x: 440, y: 300, w: 192, h: 24 };
    const report = checkFit((ctx) => drawButton(ctx, rect, 'Recycle: swap for a new card', 'neutral'));
    expect(report.overflows.map((overflow) => overflow.text)).toEqual(['RECYCLE: SWAP FOR A NEW CARD']);
  });

  it('passes a button label that fits', () => {
    const rect = { x: 440, y: 300, w: 192, h: 24 };
    expect(checkFit((ctx) => drawButton(ctx, rect, 'Recycle', 'neutral')).overflows).toEqual([]);
  });

  it('reports a line that runs out of the side of a panel, and a line below its bottom', () => {
    const panel = { x: 160, y: 92, w: 320, h: 176 };
    const report = checkFit((ctx) => {
      drawPanel(ctx, panel);
      drawText(ctx, 'Your whole deck comes with you to the next fight.', panel.x + 16, 150, 'body', INK);
      drawText(ctx, 'Fits.', panel.x + 16, 164, 'body', INK);
      drawText(ctx, 'Too low.', panel.x + 16, panel.y + panel.h - 6, 'body', INK);
    });
    expect(report.overflows.map((overflow) => overflow.text)).toEqual([
      'Your whole deck comes with you to the next fight.',
      'Too low.',
    ]);
  });

  it('checks a text against the panel drawn last below it, not against a panel it covers', () => {
    const under = { x: 400, y: 0, w: 240, h: 360 };
    const over = { x: 160, y: 92, w: 320, h: 176 };
    const report = checkFit((ctx) => {
      fillPanel(ctx, under, INK);
      drawText(ctx, 'A long line in the panel below.', 410, 100, 'body', INK);
      drawPanel(ctx, over);
    });
    expect(report.overflows).toEqual([]);
  });
});

describe('checkFit and clipping', () => {
  it('checks only the part of a text that a clip leaves visible', () => {
    const button = { x: 8, y: 300, w: 128, h: 24 };
    const report = checkFit((ctx) => {
      drawButton(ctx, button, 'End turn', 'neutral');
      clipTo(ctx, { x: 144, y: 200, w: 496, h: 160 }, () => drawText(ctx, 'JUMPER', 129, 305, 'body', INK));
    });
    expect(report.overflows).toEqual([]);
    expect(report.texts.find((drawn) => drawn.text === 'JUMPER')?.x).toBe(144);
  });
});

describe('the stand-in combat layout', () => {
  it('keeps every text inside its panel, button and well, with the details panel closed and open', () => {
    const screen = createLayoutPreview(silent);
    expect(checkFit((ctx) => screen.draw(ctx, 0)).overflows).toEqual([]);
    screen.key?.('Enter');
    const open = checkFit((ctx) => screen.draw(ctx, 0));
    expect(open.texts.map((drawn) => drawn.text)).toContain('PLAY');
    expect(open.overflows).toEqual([]);
  });
});
