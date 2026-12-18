import { describe, expect, it } from 'vitest';
import cardsFile from '../cards/cards.json';
import { buyFromShelf, marketPrice, mulberry32, newState, payWin, restock } from '../shop/shop-logic';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, difficultyOf, isDifficultyId } from './difficulty';
import economy from './economy.json';

const card = (rarity: string) => {
  const found = cardsFile.cards.find((c) => c.rarity === rarity);
  if (!found) throw new Error(rarity);
  return found;
};
const FIGHT = { turns: 99, cookiesFromCards: 0, waves: 1 };

describe('difficulties', () => {
  it('has easy, medium and hard, with medium the default', () => {
    expect(DIFFICULTIES.map((mode) => mode.id)).toEqual(['easy', 'medium', 'hard']);
    expect(DEFAULT_DIFFICULTY).toBe('medium');
    expect(isDifficultyId('hard')).toBe(true);
    expect(isDifficultyId('nightmare')).toBe(false);
  });

  it('makes each mode harder than the one before', () => {
    const [easy, medium, hard] = DIFFICULTIES;
    if (!easy || !medium || !hard) throw new Error('missing mode');
    expect(easy.enemyHealth).toBeLessThan(medium.enemyHealth);
    expect(medium.enemyHealth).toBeLessThan(hard.enemyHealth);
    expect(easy.rewards).toBeGreaterThan(hard.rewards);
  });

  it('gives easy its bonus cards, which are real cards', () => {
    const ids = new Set(cardsFile.cards.map((c) => c.id));
    const state = newState(mulberry32(1), 'easy');
    const bonus = difficultyOf('easy')?.bonusCards ?? [];
    expect(bonus.length).toBeGreaterThan(0);
    for (const id of bonus) {
      expect(ids.has(id)).toBe(true);
      expect(state.owned[id]?.count).toBe(1);
    }
    expect(state.cookies).toBe(difficultyOf('easy')?.startingCookies);
  });

  it('keeps the numbers of the data files for a run without a difficulty', () => {
    const state = newState(mulberry32(1));
    expect(state.difficulty).toBeUndefined();
    expect(state.cookies).toBe(economy.startingAmount);
    expect(state.owned).toEqual({});
    expect(marketPrice(card('targeted'))).toBe(110);
    expect(marketPrice(card('zero-day'))).toBeUndefined();
  });

  it('sells every rarity cheaply on easy', () => {
    expect(marketPrice(card('targeted'), 'easy')).toBe(28);
    expect(marketPrice(card('zero-day'), 'easy')).toBe(125);
    const state = newState(mulberry32(3), 'easy');
    state.shelf = [card('zero-day')];
    expect(buyFromShelf(state, 0)).not.toBeNull();
  });

  it('stocks only commodity and opportunistic cards on hard', () => {
    const state = newState(mulberry32(5), 'hard');
    for (let i = 0; i < 40; i += 1) {
      restock(state, mulberry32(100 + i));
      for (const c of state.shelf) expect(['commodity', 'opportunistic']).toContain(c?.rarity);
    }
  });

  it('pays more on easy and less on hard, and pays a replay more on hard', () => {
    const paid = (mode?: 'easy' | 'hard', repeat = false) =>
      payWin(newState(mulberry32(1), mode), 'battle', 1, FIGHT, mulberry32(9), repeat).total;
    expect(paid('easy')).toBeGreaterThan(paid());
    expect(paid('hard')).toBeLessThan(paid());
    expect(paid('hard', true) / paid('hard')).toBeGreaterThan(paid(undefined, true) / paid());
  });

  it('puts every owned card in the fight on easy and medium, and keeps the deck of twenty on hard', () => {
    expect(DIFFICULTIES.map((mode) => [mode.id, mode.wholeCollection])).toEqual([
      ['easy', true],
      ['medium', true],
      ['hard', false],
    ]);
  });
});

describe('a won battle', () => {
  it('puts three new cards on the market shelf, every time, a replay too', () => {
    const state = newState(mulberry32(4), 'medium');
    state.shelf = [null, null, null];
    payWin(state, 'battle', 1, FIGHT, mulberry32(21));
    expect(state.shelf.filter((card) => card !== null)).toHaveLength(3);
    const first = state.shelf.map((card) => card?.id);
    state.shelf = [null, null, null];
    payWin(state, 'battle', 1, FIGHT, mulberry32(22), true);
    expect(state.shelf.filter((card) => card !== null)).toHaveLength(3);
    expect(state.shelf.map((card) => card?.id)).not.toEqual([undefined, undefined, undefined]);
    expect(first).toHaveLength(3);
  });
});
