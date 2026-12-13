import { describe, expect, it } from 'vitest';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { textWidth, wrap } from '../cards/pixel-font';
import { cardById } from '../combat';
import { MATCHUP_LABEL, MATCHUP_UNKNOWN, tagLines } from './fight-card';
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
