import { afterEach, describe, expect, it, vi } from 'vitest';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { textWidth, wrap } from '../cards/pixel-font';
import { cardById } from '../combat';
import { drawFightCard, type FightCardState, MATCHUP_LABEL, MATCHUP_UNKNOWN, tagLines } from './fight-card';
import { POPUP_W } from './layout';

const TEXT_W = POPUP_W - 16;
const CARDS = cardsFile.cards.map((card) => cardById(card.id));

describe('text in the details popup stays inside the popup', () => {
  it('for the name, the ability name and the rarity, family and specialty of each card', () => {
    for (const card of CARDS) {
      const lines = [card.name, card.ability.name, ...tagLines(card, TEXT_W), ...wrap(card.ability.text, TEXT_W)];
      for (const line of lines) expect(textWidth(line), `${card.name}: ${line}`).toBeLessThanOrEqual(TEXT_W);
    }
  });

  it('puts the rarity on its own line when the family and specialty do not fit beside it', () => {
    const long = CARDS.find((card) => tagLines(card, TEXT_W).length === 2);
    const short = CARDS.find((card) => tagLines(card, TEXT_W).length === 1);
    expect(long).toBeDefined();
    expect(short).toBeDefined();
  });

  it('for the damage type with what is known of it, for each damage type', () => {
    const chipPad = 6;
    const markAndGaps = 15;
    const longest = Math.max(...[...Object.values(MATCHUP_LABEL), MATCHUP_UNKNOWN].map((label) => textWidth(label)));
    for (const type of rules.damageTypes) {
      const used = textWidth(type.name.toUpperCase()) + chipPad + markAndGaps + longest;
      expect(used, type.name).toBeLessThanOrEqual(TEXT_W);
    }
  });
});

describe('a fight card is drawn from bitmaps', () => {
  const STATE: FightCardState = { cost: 1, affordable: true, matchup: null, timeMs: 0 };
  const noop = () => undefined;

  function setup() {
    let made = 0;
    const images: unknown[] = [];
    const inner = new Proxy({}, { get: () => noop, set: () => true });
    vi.stubGlobal('document', {
      createElement() {
        made += 1;
        return { width: 0, height: 0, getContext: () => inner };
      },
    });
    const ctx = { drawImage: (image: unknown) => images.push(image) } as unknown as CanvasRenderingContext2D;
    return { ctx, images, made: () => made };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('renders the body and the marks once, then only copies them', () => {
    const { ctx, images, made } = setup();
    const card = CARDS[0];
    if (!card) throw new Error('no cards');
    drawFightCard(ctx, card, 0, 0, STATE);
    const first = made();
    expect(new Set(images).size).toBe(2);
    drawFightCard(ctx, card, 30, 40, { ...STATE, timeMs: 5000 });
    expect(made()).toBe(first);
    expect(images).toHaveLength(4);
    expect(images[2]).toBe(images[0]);
    expect(images[3]).toBe(images[1]);
  });

  it('renders new marks when the fight changes what the card shows, and keeps the body', () => {
    const { ctx, images, made } = setup();
    const card = CARDS[1];
    if (!card) throw new Error('no cards');
    drawFightCard(ctx, card, 0, 0, { ...STATE, cost: 41 });
    const before = made();
    drawFightCard(ctx, card, 0, 0, { ...STATE, cost: 41, affordable: false });
    expect(made()).toBeGreaterThan(before);
    expect(images[2]).toBe(images[0]);
    expect(images[3]).not.toBe(images[1]);
  });

  it('animates the frame of a Zero-Day card in steps', () => {
    const { ctx, images } = setup();
    const holo = CARDS.find((card) => card.rarity === 'zero-day');
    if (!holo) throw new Error('no Zero-Day card');
    drawFightCard(ctx, holo, 0, 0, STATE);
    drawFightCard(ctx, holo, 0, 0, { ...STATE, timeMs: 50 });
    drawFightCard(ctx, holo, 0, 0, { ...STATE, timeMs: 110 });
    expect(images[2]).toBe(images[0]);
    expect(images[4]).not.toBe(images[0]);
  });

  it('holds a bounded number of marks', () => {
    const { ctx, made } = setup();
    const card = CARDS[2];
    if (!card) throw new Error('no cards');
    for (let cost = 100; cost < 400; cost += 1) drawFightCard(ctx, card, 0, 0, { ...STATE, cost });
    const before = made();
    drawFightCard(ctx, card, 0, 0, { ...STATE, cost: 399 });
    expect(made()).toBe(before);
    drawFightCard(ctx, card, 0, 0, { ...STATE, cost: 100 });
    expect(made()).toBe(before + 1);
  });
});
