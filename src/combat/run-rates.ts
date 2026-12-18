// Plays whole runs, the shop and the fights, with a deck of twenty cards and a chosen player, to measure the win rate of each stop (docs/COMBAT.md, How to measure). A tool for balance; it is not in index.ts, because the economy area imports that file. Owner: Cameron (lead).
import rules from '../cards/card-rules.json';
import { type Habit, newTally, visitShop } from '../economy';
import { type DifficultyId, difficultyOf } from '../economy/difficulty';
import economy from '../economy/economy.json';
import { deckOf, type FightKind, mulberry32, newState, payWin } from '../shop';
import { deckAgainst, strongestDeck } from './deck-build';
import { tuneEnemy } from './difficulty';
import { cardById, enemyById, wavesAt } from './fight';
import { clearRate, type Player } from './simulate';

export interface RunPlan {
  // How the player spends Cookies in the shop after each stop (src/economy/simulate.ts); 'none' never buys.
  readonly habit: Habit | 'none';
  readonly player: Player;
  // 'strongest' is the deck of a player who does not know the enemy, 'against' is built for the last enemy of the stop.
  readonly deck: 'strongest' | 'against';
  // The difficulty of the run (src/economy/difficulty.json). None keeps the numbers of the data files.
  readonly difficulty?: DifficultyId;
}

export interface StopRate {
  readonly stop: string;
  readonly winRate: number;
  readonly turns: number;
  readonly owned: number;
}

interface Stop {
  readonly id: string;
  readonly kind: FightKind;
  readonly level: number;
}

const STARTER = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
const FINAL_BOSS = 'hsiawen-hull';
export const BOSS_STOP = 'boss';

function runStops(): Stop[] {
  const { levels, battlesPerLevel, miniBossBattle } = economy.run;
  const stops: Stop[] = [];
  for (let level = 1; level <= levels; level += 1) {
    for (let battle = 1; battle <= battlesPerLevel; battle += 1) {
      const miniBoss = battle === miniBossBattle;
      const id = miniBoss ? `level-${level}-mini-boss` : `level-${level}-battle-${battle}`;
      stops.push({ id, kind: miniBoss ? 'mini-boss' : 'battle', level });
    }
  }
  return [...stops, { id: BOSS_STOP, kind: 'boss', level: levels }];
}

// Each stop is fought once, so a rate is the rate of a first try. The run goes on after a loss as if the player won the
// stop on a later try: it pays the win and the drops, and no turn bonus.
export function runRates(plan: RunPlan, runs: number, firstSeed = 1): StopRate[] {
  const stops = runStops();
  const sums = stops.map(() => ({ wins: 0, turns: 0, owned: 0 }));
  for (let run = 0; run < runs; run += 1) {
    const rng = mulberry32(firstSeed + run);
    const state = newState(rng, plan.difficulty);
    const tally = newTally();
    stops.forEach((stop, at) => {
      const waves = (stop.kind === 'boss' ? [enemyById(FINAL_BOSS)] : wavesAt(stop.id, rng)).map((enemy) =>
        tuneEnemy(enemy, plan.difficulty, stop),
      );
      const [enemy, ...next] = waves;
      const last = waves.at(-1);
      const sum = sums[at];
      if (!enemy || !last || !sum) return;
      const owned = deckOf(state, STARTER).map(cardById);
      const whole = difficultyOf(plan.difficulty)?.wholeCollection === true;
      const deck = whole ? owned : plan.deck === 'against' ? deckAgainst(owned, last) : strongestDeck(owned);
      const fight = clearRate(deck, enemy, 1, rng, next, plan.player, difficultyOf(plan.difficulty)?.bandwidthStart);
      const won = fight.winRate === 1;
      sum.wins += won ? 1 : 0;
      sum.turns += fight.turns;
      sum.owned += owned.length;
      const turns = won ? fight.turns : Number.POSITIVE_INFINITY;
      payWin(state, stop.kind, stop.level, { turns, cookiesFromCards: 0, waves: waves.length }, rng);
      if (plan.habit !== 'none') visitShop(state, rng, plan.habit, tally);
    });
  }
  return stops.map((stop, at) => {
    const sum = sums[at] ?? { wins: 0, turns: 0, owned: 0 };
    return { stop: stop.id, winRate: sum.wins / runs, turns: sum.turns / runs, owned: sum.owned / runs };
  });
}
