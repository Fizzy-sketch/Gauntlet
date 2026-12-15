// Plays whole runs with their fights, to tune cards, the starter deck and the shop together. Owner: Cameron (aqua).
// A fight has the waves of its stop (docs/COMBAT.md, Waves) and uses the starter deck and every card the shop sold so far. A lost fight pays nothing, and the run goes on as if the player won it on a retry.
import rules from '../cards/card-rules.json';
import { cardById, clearRate, enemyById, wavesAt } from '../combat';
import { deckOf, type FightKind, mulberry32, newState, payWin } from '../shop';
import economy from './economy.json';
import { type Habit, newTally, visitShop } from './simulate';

export interface StopRate {
  readonly stop: string;
  readonly winRate: number;
  readonly deck: number;
}

interface Stop {
  readonly id: string;
  readonly kind: FightKind;
  readonly level: number;
}

const STARTER = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
const FINAL_BOSS = 'hsiawen-hull';

function runStops(): Stop[] {
  const { levels, battlesPerLevel, miniBossBattle } = economy.run;
  const stops: Stop[] = [];
  for (let level = 1; level <= levels; level++) {
    for (let battle = 1; battle <= battlesPerLevel; battle++) {
      const miniBoss = battle === miniBossBattle;
      stops.push({
        id: miniBoss ? `level-${level}-mini-boss` : `level-${level}-battle-${battle}`,
        kind: miniBoss ? 'mini-boss' : 'battle',
        level,
      });
    }
  }
  stops.push({ id: 'boss', kind: 'boss', level: levels });
  return stops;
}

export function wholeRun(habit: Habit | 'none', runs: number, firstSeed = 1): StopRate[] {
  const stops = runStops();
  const wins = stops.map(() => 0);
  const decks = stops.map(() => 0);
  for (let run = 0; run < runs; run++) {
    const rng = mulberry32(firstSeed + run);
    const state = newState(rng);
    const tally = newTally();
    stops.forEach((stop, i) => {
      const [enemy, ...next] = stop.kind === 'boss' ? [enemyById(FINAL_BOSS)] : wavesAt(stop.id, rng);
      if (!enemy) return;
      const deck = deckOf(state, STARTER).map(cardById);
      decks[i] = (decks[i] ?? 0) + deck.length;
      const fight = clearRate(deck, enemy, 1, rng, next);
      if (fight.winRate === 0) return;
      wins[i] = (wins[i] ?? 0) + 1;
      payWin(state, stop.kind, stop.level, { turns: fight.turns, cookiesFromCards: 0, waves: next.length + 1 }, rng);
      if (habit !== 'none') visitShop(state, rng, habit, tally);
    });
  }
  return stops.map((stop, i) => ({ stop: stop.id, winRate: (wins[i] ?? 0) / runs, deck: (decks[i] ?? 0) / runs }));
}
