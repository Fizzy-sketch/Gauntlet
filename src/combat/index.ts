// Public parts of the combat area. Owner: Cameron (lead).

export type { DeckRule } from './deck-build';
export { cardValue, deckAgainst, deckOfRun, strongestDeck } from './deck-build';
export { tuneEnemy } from './difficulty';
export type {
  Card,
  EnemyDef,
  EnemyMove,
  Fight,
  FightEvent,
  FightOptions,
  FightResult,
  Matchup,
  Rng,
  Staged,
} from './fight';
export {
  canPlay,
  canRecycle,
  canTakeBack,
  cardById,
  comboHints,
  comboOf,
  comingDetection,
  costOf,
  createFight,
  DAMAGE_TYPES,
  ENEMIES,
  endTurn,
  enemiesAt,
  enemyById,
  fightResult,
  hasQueued,
  isCharged,
  isStatus,
  knownMatchup,
  nextMove,
  PLAYER,
  playCard,
  recycleCard,
  setupFor,
  strikeNext,
  takeBack,
  WAVES,
  waveOf,
  wavesAt,
} from './fight';
export { DECK_SIZE, fitDeck, inventoryOf } from './loadout';
export { brief, describe } from './log';
export type { ClearRate, Player } from './simulate';
export { clearRate } from './simulate';
