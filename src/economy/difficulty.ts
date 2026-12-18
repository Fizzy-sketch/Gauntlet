// The difficulty of a run: how strong the enemies are, what a win pays and what the market sells (DESIGN.md, D-102). Owner: Cameron (aqua).
import file from './difficulty.json';

export type DifficultyId = 'easy' | 'medium' | 'hard';

// A share of an enemy's number: one for every level, or one for each level of the run.
export type Scale = number | readonly number[];

export interface StopTuning {
  readonly health?: Scale;
  readonly moves?: Scale;
}

export interface Difficulty {
  readonly id: DifficultyId;
  readonly name: string;
  readonly tagline: string;
  readonly lines: readonly string[];
  // The enemies of the regular battles.
  readonly enemyHealth: Scale;
  readonly enemyMoves: Scale;
  // The mini bosses and the world boss, where they differ from the regular battles.
  readonly miniBoss?: StopTuning;
  readonly boss?: StopTuning;
  readonly startingCookies: number;
  readonly rewards: number;
  readonly repeatShare: number;
  readonly bandwidthStart: number;
  readonly wholeCollection: boolean;
  // The deck of twenty is the player's strongest cards until the player chooses one.
  readonly autoDeck: boolean;
  readonly bonusCards: readonly string[];
  readonly market: {
    readonly priceScale: number;
    readonly shelfOdds?: Readonly<Record<string, number>>;
    readonly extraPrices?: Readonly<Record<string, number>>;
  };
}

const IDS: readonly DifficultyId[] = ['easy', 'medium', 'hard'];

export const isDifficultyId = (value: unknown): value is DifficultyId => IDS.includes(value as DifficultyId);

export const DIFFICULTIES: readonly Difficulty[] = file.modes.flatMap((mode) =>
  isDifficultyId(mode.id) ? [{ ...mode, id: mode.id }] : [],
);

export const DEFAULT_DIFFICULTY: DifficultyId = isDifficultyId(file.default) ? file.default : 'medium';

export function difficultyOf(id: DifficultyId | undefined): Difficulty | null {
  return id === undefined ? null : (DIFFICULTIES.find((mode) => mode.id === id) ?? null);
}
