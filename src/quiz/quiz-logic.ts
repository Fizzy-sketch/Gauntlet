// The orb quiz rules: which question comes up and what a right answer pays. The drawing is in quiz-screen.ts.
import { addCard, type Gain, pickCard, pickRarity, type Rng, type ShopState } from '../shop';
import quiz from './quiz.json';

export type Tier = 'easy' | 'medium' | 'hard';
export const TIERS: readonly Tier[] = ['easy', 'medium', 'hard'];
export const isTier = (id: string): id is Tier => (TIERS as readonly string[]).includes(id);

export interface Question {
  readonly id: string;
  readonly tier: Tier;
  readonly ask: string;
  readonly answers: readonly string[];
  readonly correct: number;
}

interface Reward {
  readonly cookies: number;
  readonly cardOdds?: Readonly<Record<string, number>>;
  readonly cardLabel?: string;
}

export const QUESTIONS = quiz.questions as readonly Question[];
const REWARDS = quiz.rewards as Readonly<Record<Tier, Reward>>;

// A tier can be asked when it was not paid yet in this run and was not tried since the last battle.
export function canAsk(tier: Tier, claimed: ReadonlySet<Tier>, tried: ReadonlySet<Tier>): boolean {
  return !claimed.has(tier) && !tried.has(tier);
}

export interface Payout {
  readonly cookies: number;
  readonly gain: Gain | null;
}

export function rewardOf(tier: Tier): Reward {
  return REWARDS[tier];
}

// A question that was not asked yet in this run, or null when the orb has none left in the tier.
export function drawQuestion(tier: Tier, used: ReadonlySet<string>, rng: Rng): Question | null {
  const pool = QUESTIONS.filter((question) => question.tier === tier && !used.has(question.id));
  return pool[Math.floor(rng() * pool.length)] ?? null;
}

// The answers in a new order, each marked right or not, so the right one is not always in the same place.
export function shuffled(question: Question, rng: Rng): readonly { readonly text: string; readonly right: boolean }[] {
  const choices = question.answers.map((text, index) => ({ text, right: index === question.correct }));
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = choices[i];
    const other = choices[j];
    if (held && other) {
      choices[i] = other;
      choices[j] = held;
    }
  }
  return choices;
}

export function pay(state: ShopState, tier: Tier, rng: Rng): Payout {
  const reward = rewardOf(tier);
  state.cookies += reward.cookies;
  const gain = reward.cardOdds ? addCard(state, pickCard(pickRarity(reward.cardOdds, rng), rng), false) : null;
  return { cookies: reward.cookies, gain };
}
