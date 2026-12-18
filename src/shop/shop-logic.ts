// Shop rules: rolling crates, the market shelf, buying, pity, foil and stars. Owner: Cameron (aqua).

import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { type DifficultyId, difficultyOf } from '../economy/difficulty';
import economy from '../economy/economy.json';
import shop from './shop.json';

export type Card = (typeof cardsFile.cards)[number];
export type Crate = (typeof shop.crates)[number];
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORDER: readonly string[] = [...rules.rarities].sort((a, b) => a.order - b.order).map((r) => r.id);
const rank = (rarity: string): number => ORDER.indexOf(rarity);
const CARDS: readonly Card[] = cardsFile.cards;

export function crateById(id: string): Crate {
  const c = shop.crates.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown crate ${id}`);
  return c;
}

export function pickRarity(odds: Readonly<Record<string, number>>, rng: Rng, atLeast?: string): string {
  const minimumRank = atLeast ? rank(atLeast) : undefined;
  const pool = ORDER.filter((id) => (odds[id] ?? 0) > 0 && (minimumRank === undefined || rank(id) >= minimumRank));
  const total = pool.reduce((sum, id) => sum + (odds[id] ?? 0), 0);
  let roll = rng() * total;
  for (const id of pool) {
    roll -= odds[id] ?? 0;
    if (roll < 0) return id;
  }
  return pool[pool.length - 1] ?? ORDER[0] ?? 'commodity';
}

export function pickCard(rarity: string, rng: Rng): Card {
  const pool = CARDS.filter((c) => c.rarity === rarity);
  const card = pool[Math.floor(rng() * pool.length)];
  if (!card) throw new Error(`No cards of rarity ${rarity}`);
  return card;
}

export interface Owned {
  count: number;
  foil: boolean;
}

export interface ShopState {
  difficulty?: DifficultyId;
  cookies: number;
  owned: Record<string, Owned>;
  pity: number;
  shelf: (Card | null)[];
}

export function starsFor(count: number): number {
  const shards = Math.max(0, count - 1) * shop.unboxing.duplicates.shardsPerDuplicate;
  let stars = 1;
  for (const level of shop.unboxing.duplicates.levels) if (shards >= level.totalShardsNeeded) stars = level.stars;
  return stars;
}

export interface Gain {
  card: Card;
  foil: boolean;
  isNew: boolean;
  stars: number;
  starUp: boolean;
}

export function addCard(state: ShopState, card: Card, foil: boolean): Gain {
  const had = state.owned[card.id];
  const before = had ? starsFor(had.count) : 0;
  const now: Owned = { count: (had?.count ?? 0) + 1, foil: (had?.foil ?? false) || foil };
  state.owned[card.id] = now;
  const stars = starsFor(now.count);
  return { card, foil, isNew: !had, stars, starUp: !!had && stars > before };
}

function rollMarketCard(rng: Rng, difficulty?: DifficultyId): Card {
  return pickCard(pickRarity(difficultyOf(difficulty)?.market.shelfOdds ?? shop.market.shelfOdds, rng), rng);
}

export function restock(state: ShopState, rng: Rng): void {
  const shelf: Card[] = [];
  while (shelf.length < shop.market.shelfSize) {
    let card = rollMarketCard(rng, state.difficulty);
    for (let tries = 0; tries < 8 && shelf.some((c) => c.id === card.id); tries++) {
      card = rollMarketCard(rng, state.difficulty);
    }
    shelf.push(card);
  }
  state.shelf = shelf;
}

export function newState(rng: Rng, difficulty?: DifficultyId): ShopState {
  const tuning = difficultyOf(difficulty);
  const cookies = tuning?.startingCookies ?? economy.startingAmount;
  const owned = Object.fromEntries((tuning?.bonusCards ?? []).map((id) => [id, { count: 1, foil: false }]));
  const state: ShopState = { ...(difficulty ? { difficulty } : {}), cookies, owned, pity: 0, shelf: [] };
  restock(state, rng);
  return state;
}

export function deckOf(state: ShopState, starter: readonly string[]): string[] {
  const bought = Object.entries(state.owned).flatMap(([id, owned]) => Array<string>(owned.count).fill(id));
  return [...starter, ...bought];
}

export function marketPrice(card: Card, difficulty?: DifficultyId): number | undefined {
  const prices: Readonly<Record<string, number>> = shop.market.prices;
  if (difficulty === undefined) return prices[card.rarity];
  const market = difficultyOf(difficulty)?.market;
  const price = prices[card.rarity] ?? market?.extraPrices?.[card.rarity];
  return price === undefined ? undefined : Math.round(price * (market?.priceScale ?? 1));
}

export function buyFromShelf(state: ShopState, slot: number): Gain | null {
  const card = state.shelf[slot];
  if (!card) return null;
  const price = marketPrice(card, state.difficulty);
  if (price === undefined || state.cookies < price) return null;
  state.cookies -= price;
  state.shelf[slot] = null;
  return addCard(state, card, false);
}

export function sellPrice(card: Card): number {
  const prices: Readonly<Record<string, number>> = shop.sell.prices;
  return prices[card.rarity] ?? 0;
}

export function sellCard(state: ShopState, card: Card): number {
  const had = state.owned[card.id];
  if (!had) return 0;
  const { [card.id]: _sold, ...rest } = state.owned;
  state.owned = had.count > 1 ? { ...rest, [card.id]: { ...had, count: had.count - 1 } } : rest;
  const price = sellPrice(card);
  state.cookies += price;
  return price;
}

export function reroll(state: ShopState, rng: Rng): boolean {
  if (state.cookies < shop.market.reroll.cost) return false;
  state.cookies -= shop.market.reroll.cost;
  restock(state, rng);
  return true;
}

export const REEL_LENGTH = 40;
export const REEL_WIN = 34;
export const REEL_MS = 4200;
// How long the reel rests on the winning card before the card is shown.
export const REEL_LAND_MS = 500;
// The reel stops this far off the middle of the winning card at most, as a share of a card.
const REEL_OFFSET = 0.38;
export const REEL_SKIP_MS = 420;

function easedReelTravel(ms: number): number {
  return 1 - (1 - Math.min(1, Math.max(0, ms / REEL_MS))) ** 3;
}

// How far the reel has run, from 0 to 1, a time after it started. The card of a crate is rolled when the crate
// is paid for, so the reel only shows it: a skip runs the rest of the reel fast, and never picks the card.
export function reelTravel(ms: number, skippedAt?: number): number {
  if (skippedAt === undefined || ms <= skippedAt) return easedReelTravel(ms);
  const done = Math.min(1, (ms - skippedAt) / REEL_SKIP_MS);
  const start = easedReelTravel(skippedAt);
  return start + (1 - start) * (1 - (1 - done) ** 2);
}

export function reelEndsAt(skippedAt?: number): number {
  return skippedAt === undefined ? REEL_MS : Math.min(REEL_MS, skippedAt + REEL_SKIP_MS);
}

export interface CrateResult extends Gain {
  crate: Crate;
  pity: boolean;
  jackpot: boolean;
  bonus: number;
  reel: Card[];
  // Where on the winning card the reel stops, in cards from its middle. For show only.
  offset: number;
}

export function openCrate(state: ShopState, crateId: string, rng: Rng): CrateResult | null {
  const crate = crateById(crateId);
  if (state.cookies < crate.price) return null;
  state.cookies -= crate.price;

  const { opensWithoutHit, guarantee } = shop.unboxing.pity;
  const pity = state.pity >= opensWithoutHit;
  const rarity = pickRarity(crate.odds, rng, pity ? guarantee : undefined);
  state.pity = rank(rarity) >= rank(guarantee) ? 0 : state.pity + 1;

  const card = pickCard(rarity, rng);
  const foil = rng() < shop.unboxing.foil.chance;
  const reel: Card[] = [];
  for (let i = 0; i < REEL_LENGTH; i++) reel.push(pickCard(pickRarity(crate.odds, rng), rng));
  reel[REEL_WIN] = card;
  const jackpot = isJackpot(card, foil);
  const bonus = jackpot ? shop.unboxing.jackpot.bonusCookies : 0;
  state.cookies += bonus;
  const offset = (rng() * 2 - 1) * REEL_OFFSET;
  return { ...addCard(state, card, foil), crate, pity, jackpot, bonus, reel, offset };
}

export type FightKind = 'battle' | 'mini-boss' | 'boss';

function perLevel(table: readonly number[], level: number): number {
  return table[Math.min(Math.max(level, 1), table.length) - 1] ?? 0;
}

// A battle of more waves takes more turns, so each wave after the first gives every ring more turns.
export function turnBonus(level: number, turns: number, waves = 1): number {
  const { rings, perWave } = economy.rewards.turnBonus;
  const ring = rings.find((entry) => turns < entry.under + (waves - 1) * perWave);
  return ring ? perLevel(ring.amount, level) : 0;
}

export function winReward(kind: FightKind, level: number, turns = Number.POSITIVE_INFINITY): number {
  const { battleWin, miniBossWin, bossWin } = economy.rewards;
  const win = kind === 'boss' ? bossWin : perLevel(kind === 'mini-boss' ? miniBossWin : battleWin, level);
  return win + turnBonus(level, turns);
}

export function rollWaveDrop(level: number, rng: Rng): number {
  const { min, max } = economy.rewards.waveDrop;
  const low = perLevel(min, level);
  const high = perLevel(max, level);
  return low + Math.floor(rng() * (high - low + 1));
}

export function repeatShare(difficulty?: DifficultyId): number {
  return difficultyOf(difficulty)?.repeatShare ?? economy.rewards.repeatShare.share;
}

export function repeatPay(amount: number, difficulty?: DifficultyId): number {
  return Math.floor(amount * repeatShare(difficulty));
}

export interface WinPay {
  readonly win: number;
  readonly drop: number;
  readonly speed: number;
  readonly cards: number;
  readonly share: number;
  readonly total: number;
  readonly bank: number;
}

// Pays a won fight into the state and returns the receipt. The parts are the full amounts; a fight that was already
// paid for pays the repeat share of their sum, and that covers the Cookies its cards earned, so no part can be farmed.
export function payWin(
  state: ShopState,
  kind: FightKind,
  level: number,
  fight: { readonly turns: number; readonly cookiesFromCards: number; readonly waves?: number },
  rng: Rng,
  repeat = false,
): WinPay {
  const scale = difficultyOf(state.difficulty)?.rewards ?? 1;
  const win = Math.round(winReward(kind, level) * scale);
  // One drop for each wave of the battle, paid together when the battle is won (docs/COMBAT.md, Waves).
  let rolled = 0;
  for (let wave = 0; wave < (fight.waves ?? 1); wave += 1) rolled += rollWaveDrop(level, rng);
  const drop = Math.round(rolled * scale);
  const speed = Math.round(turnBonus(level, fight.turns, fight.waves) * scale);
  const cards = fight.cookiesFromCards;
  const full = win + drop + speed + cards;
  const total = repeat ? repeatPay(full, state.difficulty) : full;
  state.cookies += total;
  // Every win, a replay too, puts three new cards on the market shelf (shop.json, market.restock).
  restock(state, rng);
  return { win, drop, speed, cards, share: repeat ? repeatShare(state.difficulty) : 1, total, bank: state.cookies };
}

export function isJackpot(card: Card, foil: boolean): boolean {
  return foil && card.rarity === 'zero-day';
}

export function jackpotOneIn(crate: Crate): number {
  const odds: Readonly<Record<string, number>> = crate.odds;
  const chance = ((odds['zero-day'] ?? 0) / 100) * shop.unboxing.foil.chance;
  return chance > 0 ? Math.round(1 / chance) : 0;
}

export function isCrateOnly(rarity: string): boolean {
  return shop.crateOnlyRarities.includes(rarity);
}
