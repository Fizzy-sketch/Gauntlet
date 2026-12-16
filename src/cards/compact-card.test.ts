import { describe, expect, it } from 'vitest';
import { type Card, COMPACT_H, COMPACT_SCREEN, COMPACT_W, drawCompactCard } from './card-art';
import cardsFile from './cards.json';

function recorder() {
  const boxes: [number, number, number, number][] = [];
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect: (x: number, y: number, w: number, h: number) => boxes.push([x, y, w, h]),
    drawImage: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    beginPath: () => undefined,
    rect: () => undefined,
    clip: () => undefined,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, boxes };
}

describe('drawCompactCard', () => {
  it('draws every card inside its 76x96 box', () => {
    for (const card of cardsFile.cards as Card[]) {
      const { ctx, boxes } = recorder();
      drawCompactCard(ctx, card, 10, 20, { foil: true });
      const outside = boxes.filter(
        ([x, y, w, h]) => x < 10 || y < 20 || x + w > 10 + COMPACT_W || y + h > 20 + COMPACT_H,
      );
      expect(boxes.length).toBeGreaterThan(0);
      expect(outside, card.id).toEqual([]);
    }
  });

  it('keeps its screen inside the card', () => {
    expect(COMPACT_SCREEN.x + COMPACT_SCREEN.w).toBeLessThan(COMPACT_W);
    expect(COMPACT_SCREEN.y + COMPACT_SCREEN.h).toBeLessThan(COMPACT_H);
  });
});
