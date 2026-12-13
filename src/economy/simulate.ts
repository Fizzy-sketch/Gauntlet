// Plays the money side of a whole run many times, to check rewards against shop prices. Owner: Cameron (aqua).
// It has no fights: every battle is won, and the shop opens after each one.
import {
  buyFromShelf,
  isCrateOnly,
  marketPrice,
  mulberry32,
  newState,
  openCrate,
  type Rng,
  restock,
  rollWaveDrop,
  type ShopState,
  winReward,
} from '../shop';
import shop from '../shop/shop.json';
import economy from './economy.json';

export type Habit = 'market' | 'mixed' | 'stocking-stuffer' | 'holiday-haul' | 'krampus-crate' | 'nightmare-eclipse';

export const HABITS: readonly Habit[] = [
  'market',
  'mixed',
  'stocking-stuffer',
  'holiday-haul',
  'krampus-crate',
  'nightmare-eclipse',
];

export interface Plan {
  readonly habit: Habit;
  readonly cardsLeftInHand: number;
  readonly unspentBandwidth: number;
}

export interface RunTally {
  earned: number;
  spent: number;
  left: number;
  bossScore: number;
  crates: number;
  bought: number;
  crateOnly: number;
  zeroDays: number;
  jackpots: number;
  uniqueCards: number;
}

const priceOf = (crateId: string): number => shop.crates.find((crate) => crate.id === crateId)?.price ?? 0;
const DEAREST_FIRST = [...shop.crates].sort((a, b) => b.price - a.price).map((crate) => crate.id);

function openOne(state: ShopState, crateId: string, rng: Rng, tally: RunTally): boolean {
  const pull = openCrate(state, crateId, rng);
  if (!pull) return false;
  tally.spent += pull.crate.price;
  tally.crates += 1;
  if (isCrateOnly(pull.card.rarity)) tally.crateOnly += 1;
  if (pull.card.rarity === 'zero-day') tally.zeroDays += 1;
  if (pull.jackpot) tally.jackpots += 1;
  tally.earned += pull.bonus;
  return true;
}

function buyBest(state: ShopState, tally: RunTally): boolean {
  let best = -1;
  let bestPrice = 0;
  state.shelf.forEach((card, slot) => {
    const price = card ? (marketPrice(card) ?? 0) : 0;
    if (price > bestPrice && price <= state.cookies) {
      best = slot;
      bestPrice = price;
    }
  });
  if (best < 0 || !buyFromShelf(state, best)) return false;
  tally.spent += bestPrice;
  tally.bought += 1;
  return true;
}

function visitShop(state: ShopState, rng: Rng, habit: Habit, tally: RunTally): void {
  restock(state, rng);
  if (habit === 'market') {
    while (buyBest(state, tally));
    return;
  }
  if (habit === 'mixed') {
    const crateFirst = rng() < 0.5;
    const dearest = DEAREST_FIRST.find((id) => priceOf(id) <= state.cookies);
    if (crateFirst && dearest) openOne(state, dearest, rng, tally);
    else if (!buyBest(state, tally) && dearest) openOne(state, dearest, rng, tally);
    return;
  }
  while (state.cookies >= priceOf(habit) && openOne(state, habit, rng, tally));
}

export function simulateRun(seed: number, plan: Plan): RunTally {
  const rng = mulberry32(seed);
  const state = newState(rng);
  const tally: RunTally = {
    earned: 0,
    spent: 0,
    left: 0,
    bossScore: 0,
    crates: 0,
    bought: 0,
    crateOnly: 0,
    zeroDays: 0,
    jackpots: 0,
    uniqueCards: 0,
  };
  const { levels, battlesPerLevel, miniBossBattle, wavesPerBattle } = economy.run;
  for (let level = 1; level <= levels; level++) {
    for (let battle = 1; battle <= battlesPerLevel; battle++) {
      const miniBoss = battle === miniBossBattle;
      let pay = winReward(miniBoss ? 'mini-boss' : 'battle', level, plan.cardsLeftInHand, plan.unspentBandwidth);
      for (let wave = 0; wave < (miniBoss ? 1 : wavesPerBattle); wave++) pay += rollWaveDrop(level, rng);
      state.cookies += pay;
      tally.earned += pay;
      visitShop(state, rng, plan.habit, tally);
    }
  }
  tally.bossScore = winReward('boss', levels, plan.cardsLeftInHand, plan.unspentBandwidth);
  tally.left = state.cookies;
  tally.uniqueCards = Object.keys(state.owned).length;
  return tally;
}

export interface Summary {
  readonly habit: Habit;
  readonly runs: number;
  readonly earned: number;
  readonly left: number;
  readonly crates: number;
  readonly bought: number;
  readonly newCards: number;
  readonly uniqueCards: number;
  readonly shareWithCrateOnly: number;
  readonly shareWithZeroDay: number;
  readonly shareWithJackpot: number;
}

export function summarize(plan: Plan, runs: number, firstSeed = 1): Summary {
  const sum = { earned: 0, left: 0, crates: 0, bought: 0, unique: 0, crateOnly: 0, zeroDay: 0, jackpot: 0 };
  for (let i = 0; i < runs; i++) {
    const run = simulateRun(firstSeed + i, plan);
    sum.earned += run.earned;
    sum.left += run.left;
    sum.crates += run.crates;
    sum.bought += run.bought;
    sum.unique += run.uniqueCards;
    if (run.crateOnly > 0) sum.crateOnly += 1;
    if (run.zeroDays > 0) sum.zeroDay += 1;
    if (run.jackpots > 0) sum.jackpot += 1;
  }
  return {
    habit: plan.habit,
    runs,
    earned: sum.earned / runs,
    left: sum.left / runs,
    crates: sum.crates / runs,
    bought: sum.bought / runs,
    newCards: (sum.crates + sum.bought) / runs,
    uniqueCards: sum.unique / runs,
    shareWithCrateOnly: sum.crateOnly / runs,
    shareWithZeroDay: sum.zeroDay / runs,
    shareWithJackpot: sum.jackpot / runs,
  };
}
