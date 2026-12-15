// The rules of one fight. It draws nothing, and every change is reported as an event (DESIGN.md, D-33, D-66). Owner: Cameron (lead).
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { ABILITIES, type Ability, type Pending } from './abilities';
import combat from './combat.json';

export type Card = (typeof cardsFile.cards)[number];
export type Matchup = 'weak' | 'resist' | 'normal';
export type Rng = () => number;

export interface EnemyMove {
  readonly kind: string;
  readonly amount: number;
  readonly name: string;
}

export interface EnemyDef {
  readonly id: string;
  readonly placeholder: boolean;
  readonly name: string;
  readonly stop?: string;
  readonly hp: number;
  readonly tags: readonly string[];
  readonly weak: readonly string[];
  readonly resist: readonly string[];
  readonly moves: readonly EnemyMove[];
}

interface Bonus {
  readonly label: string;
  readonly amount: number;
  readonly combo: boolean;
}

export type FightEvent =
  | { readonly kind: 'played'; readonly card: Card; readonly cost: number; readonly status: boolean }
  | { readonly kind: 'returned'; readonly card: Card }
  | {
      readonly kind: 'hit';
      readonly card: Card;
      readonly bonuses: readonly Bonus[];
      readonly doubled: boolean;
      readonly matchup: Matchup;
      readonly blocked: number;
      readonly total: number;
    }
  | { readonly kind: 'intel'; readonly damageType: string; readonly matchup: Matchup }
  | { readonly kind: 'combo'; readonly name: string }
  | { readonly kind: 'cover'; readonly amount: number; readonly source: string }
  | { readonly kind: 'shield'; readonly amount: number; readonly source: string }
  | { readonly kind: 'cookies'; readonly amount: number; readonly source: string }
  | { readonly kind: 'note'; readonly text: string }
  | { readonly kind: 'turn'; readonly turn: number; readonly gained: number; readonly drew: number }
  | { readonly kind: 'won' }
  | { readonly kind: 'lost'; readonly outOfCards: boolean };

interface Dot {
  readonly card: Card;
  readonly bypass: boolean;
  readonly cookies: number;
  turnsLeft: number;
}

// A card on the stage. A status card is done when it lands; an attack card waits for the end of the turn.
export interface Staged {
  readonly card: Card;
  readonly cost: number;
  readonly status: boolean;
  readonly setup: readonly Pending[];
  readonly gave: Pending | null;
  done: boolean;
}

export interface Fight {
  readonly enemy: EnemyDef;
  readonly known: Set<string>;
  readonly rng: Rng;
  hp: number;
  shield: number;
  moveIndex: number;
  skips: number;
  resists: string[];
  cover: number;
  bandwidth: number;
  turn: number;
  drawPile: Card[];
  hand: Card[];
  discard: Card[];
  stage: Staged[];
  striking: boolean;
  freePlayed: Card[];
  playedThisTurn: Card[];
  playedThisFight: Card[];
  pending: Pending[];
  doubleType: string | null;
  shieldsOff: boolean;
  bonusBandwidth: number;
  rebranded: boolean;
  dots: Dot[];
  cookies: number;
  outcome: 'playing' | 'won' | 'lost';
  outOfCards: boolean;
}

export interface FightOptions {
  readonly deck: readonly Card[];
  readonly enemy: EnemyDef;
  readonly rng?: Rng;
  readonly intel?: Set<string>;
}

export interface FightResult {
  readonly won: boolean;
  readonly outOfCards: boolean;
  readonly turns: number;
  readonly coverLeft: number;
  readonly cardsLeftInHand: number;
  readonly unspentBandwidth: number;
  readonly cookiesFromCards: number;
}

export const PLAYER = combat.player;
export const ENEMIES: readonly EnemyDef[] = combat.enemies;
export const DAMAGE_TYPES: readonly string[] = rules.damageTypes.map((type) => type.id);

const CHOLLIMA_KILL_COOKIES = 25;
const BEAR_BONUS = 4;
const JACKAL_BONUS = 2;
const WEB_MOST = 3;
const TOOLKIT_AT = 2;
const comboNames = new Map(rules.families.map((family) => [family.id, family.combo?.name ?? family.id]));

export function enemyById(id: string): EnemyDef {
  const enemy = ENEMIES.find((entry) => entry.id === id);
  if (!enemy) throw new Error(`Unknown enemy ${id}`);
  return enemy;
}

// The pool of a stop of the run: a fight there draws one of these (docs/VENDORS.md). A stop with no enemy yet has none.
export function enemiesAt(stop: string): readonly EnemyDef[] {
  return ENEMIES.filter((entry) => entry.stop === stop);
}

export function cardById(id: string): Card {
  const card = cardsFile.cards.find((entry) => entry.id === id);
  if (!card) throw new Error(`Unknown card ${id}`);
  return card;
}

function abilityOf(card: Card): Ability {
  const ability = ABILITIES[card.ability.id];
  if (!ability) throw new Error(`Card ${card.id} has the unknown ability ${card.ability.id}`);
  return ability;
}

function shuffled(cards: readonly Card[], rng: Rng): Card[] {
  const pile = [...cards];
  for (let i = pile.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = pile[i];
    const b = pile[j];
    if (a && b) {
      pile[i] = b;
      pile[j] = a;
    }
  }
  return pile;
}

export function isStatus(card: Card): boolean {
  return abilityOf(card).status === true;
}

function familyCount(fight: Fight, family: string): number {
  return fight.playedThisTurn.filter((card) => card.family === family).length;
}

function staged(fight: Fight, status: boolean): number {
  return fight.stage.filter((entry) => entry.status === status).length;
}

function applies(pending: Pending, card: Card): boolean {
  return pending.family === null || pending.family === card.family;
}

// What earlier cards have set up for this card. A status card uses none of it, so it all waits for the next attack card.
function waiting(fight: Fight, card: Card): Pending[] {
  return isStatus(card) ? [] : fight.pending.filter((p) => applies(p, card));
}

export function createFight(options: FightOptions): Fight {
  const rng = options.rng ?? Math.random;
  const fight: Fight = {
    enemy: options.enemy,
    known: options.intel ?? new Set(),
    rng,
    hp: options.enemy.hp,
    shield: 0,
    moveIndex: 0,
    skips: 0,
    resists: [...options.enemy.resist],
    cover: PLAYER.cover,
    bandwidth: PLAYER.bandwidthStart,
    turn: 1,
    drawPile: shuffled(options.deck, rng),
    hand: [],
    discard: [],
    stage: [],
    striking: false,
    freePlayed: [],
    playedThisTurn: [],
    playedThisFight: [],
    pending: [],
    doubleType: null,
    shieldsOff: false,
    bonusBandwidth: 0,
    rebranded: false,
    dots: [],
    cookies: 0,
    outcome: 'playing',
    outOfCards: false,
  };
  draw(fight, PLAYER.openingHand);
  return fight;
}

function matchupOf(fight: Fight, damageType: string): Matchup {
  if (fight.enemy.weak.includes(damageType)) return 'weak';
  return fight.resists.includes(damageType) ? 'resist' : 'normal';
}

// What earlier cards add up to for this card, for the fight screen: how much cheaper it is and how much harder it hits.
export function setupFor(fight: Fight, card: Card): { readonly discount: number; readonly bonus: number } {
  const setup = waiting(fight, card);
  return {
    discount: Math.min(
      card.cost,
      setup.reduce((sum, p) => sum + p.discount, 0),
    ),
    bonus: setup.reduce((sum, p) => sum + p.bonus, 0),
  };
}

// True while what a staged card gave still waits for an attack card.
export function isCharged(fight: Fight, entry: Staged): boolean {
  return entry.gave !== null && fight.pending.includes(entry.gave);
}

export function knownMatchup(fight: Fight, damageType: string): Matchup | null {
  return fight.known.has(damageType) ? matchupOf(fight, damageType) : null;
}

export function costOf(fight: Fight, card: Card): number {
  const cuts = waiting(fight, card).reduce((sum, p) => sum + p.discount, 0);
  const placed = (family: string) => fight.stage.some((entry) => entry.card.family === family);
  const lure = card.damageType === 'phish' && placed('KITTEN') ? 1 : 0;
  const automation = card.family === 'AI' && placed('AI') ? 1 : 0;
  return Math.max(0, card.cost - cuts - lure - automation);
}

export function canPlay(fight: Fight, index: number): boolean {
  const card = fight.hand[index];
  if (fight.outcome !== 'playing' || fight.striking || card === undefined) return false;
  const status = isStatus(card);
  const room = status ? PLAYER.stageStatus : PLAYER.stageAttacks;
  return costOf(fight, card) <= fight.bandwidth && staged(fight, status) < room;
}

export function nextMove(fight: Fight): EnemyMove | null {
  if (fight.skips > 0) return null;
  return fight.enemy.moves[fight.moveIndex % fight.enemy.moves.length] ?? null;
}

export function fightResult(fight: Fight): FightResult {
  return {
    won: fight.outcome === 'won',
    outOfCards: fight.outOfCards,
    turns: fight.turn,
    coverLeft: fight.cover,
    cardsLeftInHand: fight.hand.length,
    unspentBandwidth: fight.bandwidth,
    cookiesFromCards: fight.cookies,
  };
}

// A used card is gone until the next fight: the used pile is never shuffled back (docs/COMBAT.md, Card conservation).
function draw(fight: Fight, count: number): number {
  let drew = 0;
  while (drew < count && fight.hand.length < PLAYER.handLimit) {
    const card = fight.drawPile.pop();
    if (!card) break;
    fight.hand.push(card);
    drew += 1;
  }
  return drew;
}

function reveal(fight: Fight, damageType: string, events: FightEvent[]): void {
  if (fight.known.has(damageType)) return;
  fight.known.add(damageType);
  events.push({ kind: 'intel', damageType, matchup: matchupOf(fight, damageType) });
}

function earn(fight: Fight, amount: number, source: string, events: FightEvent[]): void {
  if (amount <= 0) return;
  fight.cookies += amount;
  events.push({ kind: 'cookies', amount, source });
}

function loseCover(fight: Fight, amount: number, source: string, events: FightEvent[]): void {
  fight.cover = Math.max(0, fight.cover - amount);
  events.push({ kind: 'cover', amount, source });
  if (fight.cover === 0 && fight.outcome === 'playing') {
    fight.outcome = 'lost';
    events.push({ kind: 'lost', outOfCards: false });
  }
}

// With no card in the hand, in the draw pile or still doing damage, nothing can hurt the enemy any more.
function loseIfSpent(fight: Fight, events: FightEvent[]): void {
  const left = fight.hand.length + fight.drawPile.length + fight.dots.length;
  if (fight.outcome !== 'playing' || left > 0 || hasQueued(fight)) return;
  fight.outcome = 'lost';
  fight.outOfCards = true;
  events.push({ kind: 'lost', outOfCards: true });
}

interface Strike {
  readonly amount: number;
  readonly bonuses: readonly Bonus[];
  readonly doubled: boolean;
  readonly bypass: boolean;
  readonly ignoreResist: boolean;
}

function strike(fight: Fight, card: Card, hit: Strike, events: FightEvent[]): number {
  const real = matchupOf(fight, card.damageType);
  const ignored = real === 'resist' && hit.ignoreResist;
  const matchup = ignored ? 'normal' : real;
  const factor = matchup === 'weak' ? combat.matchup.weak : matchup === 'resist' ? combat.matchup.resist : 1;
  const total = Math.ceil(hit.amount * (hit.doubled ? 2 : 1) * factor);
  const blocked = hit.bypass || fight.shieldsOff ? 0 : Math.min(fight.shield, total);
  fight.shield -= blocked;
  fight.hp = Math.max(0, fight.hp - (total - blocked));
  events.push({ kind: 'hit', card, bonuses: hit.bonuses, doubled: hit.doubled, matchup, blocked, total });
  if (!ignored) reveal(fight, card.damageType, events);
  return total;
}

function win(fight: Fight, events: FightEvent[]): void {
  if (familyCount(fight, 'CHOLLIMA') >= 2) earn(fight, CHOLLIMA_KILL_COOKIES, 'Revenue', events);
  fight.outcome = 'won';
  events.push({ kind: 'won' });
}

function bonusesFor(fight: Fight, card: Card, ability: Ability, setup: readonly Pending[]): Bonus[] {
  const bonuses: Bonus[] = [];
  const add = (label: string, amount: number, combo = false) => {
    if (amount > 0) bonuses.push({ label, amount, combo });
  };
  const setupBonus = setup.reduce((sum, p) => sum + p.bonus, 0);
  add(card.ability.name, ability.bonus?.(fight) ?? 0);
  add('Setup', setupBonus);
  add(comboNames.get('SPIDER') ?? 'Web', Math.min(WEB_MOST, familyCount(fight, 'SPIDER')), true);
  if (card.family === 'JACKAL' && familyCount(fight, 'JACKAL') >= 1)
    add(comboNames.get('JACKAL') ?? 'Mob', JACKAL_BONUS, true);
  if (card.family === 'BEAR' && familyCount(fight, 'BEAR') >= 1)
    add(comboNames.get('BEAR') ?? 'Pack hunt', BEAR_BONUS, true);
  return bonuses;
}

function resolve(fight: Fight, card: Card, setup: readonly Pending[], events: FightEvent[]): void {
  const ability = abilityOf(card);
  const bonuses = bonusesFor(fight, card, ability, setup);
  const doubled = fight.doubleType === card.damageType;
  if (doubled) fight.doubleType = null;
  for (const bonus of bonuses) if (bonus.combo) events.push({ kind: 'combo', name: bonus.label });

  if (ability.shieldsOff) fight.shieldsOff = true;
  if (ability.destroyShield && fight.shield > 0) {
    fight.shield = 0;
    events.push({ kind: 'note', text: `${card.name} destroys the shield.` });
  }
  const hit: Strike = {
    amount: card.damage + bonuses.reduce((sum, b) => sum + b.amount, 0),
    bonuses,
    doubled,
    bypass: ability.bypass === true,
    ignoreResist: ability.ignoreResist === 'always' || fight.enemy.tags.includes(ability.ignoreResist ?? ''),
  };
  const hits = ability.twiceVs && fight.enemy.tags.includes(ability.twiceVs) ? 2 : 1;
  let dealt = 0;
  for (let i = 0; i < hits && fight.hp > 0; i += 1) dealt += strike(fight, card, hit, events);
  earn(fight, (ability.cookies ?? 0) + (ability.cookiesPerTick ?? 0), card.ability.name, events);
  earn(fight, Math.floor(dealt * (ability.cookieShare ?? 0)), card.ability.name, events);

  const secondPanda = card.family === 'PANDA' && familyCount(fight, 'PANDA') === 1;
  fight.playedThisTurn.push(card);
  fight.playedThisFight.push(card);
  if (card.turns > 1) {
    const dot = { card, bypass: hit.bypass, cookies: ability.cookiesPerTick ?? 0, turnsLeft: card.turns - 1 };
    fight.dots.push(dot);
  }
  if (secondPanda) {
    for (const dot of fight.dots) if (dot.card.family === 'PANDA') dot.turnsLeft += 1;
    events.push({ kind: 'combo', name: comboNames.get('PANDA') ?? 'Patience' });
  }
  if (ability.returnOnce && !fight.rebranded) {
    fight.rebranded = true;
    fight.hand.push(card);
  } else {
    fight.discard.push(card);
  }
  if (fight.hp === 0) {
    win(fight, events);
    return;
  }
  after(fight, card, ability, events);
}

function after(fight: Fight, card: Card, ability: Ability, events: FightEvent[]): void {
  if (ability.doubleNext) fight.doubleType = ability.doubleNext;
  if (ability.bandwidthNext) fight.bonusBandwidth += ability.bandwidthNext;
  if (ability.skipEnemy) {
    fight.skips += 1;
    events.push({ kind: 'note', text: `${fight.enemy.name} will skip its next move.` });
  }
  const dropped = ability.removeResist ? fight.resists.shift() : undefined;
  if (dropped) events.push({ kind: 'note', text: `${fight.enemy.name} no longer resists ${dropped}.` });
  if (ability.reveal) for (const damageType of fight.enemy.weak) reveal(fight, damageType, events);
  if (ability.loseCover) loseCover(fight, ability.loseCover, card.name, events);
  if (fight.outcome !== 'playing') return;
  const drew = ability.draw ? draw(fight, ability.draw) : 0;
  if (drew > 0) events.push({ kind: 'note', text: `${card.name}: you draw ${drew}.` });
  if (card.family === 'TOOL' && familyCount(fight, 'TOOL') === TOOLKIT_AT) {
    events.push({ kind: 'combo', name: comboNames.get('TOOL') ?? 'Toolkit' });
    if (draw(fight, 1) > 0) events.push({ kind: 'note', text: 'Toolkit: you draw 1.' });
  }
  if (!ability.freeType) return;
  for (const free of fight.hand.filter((held) => held.damageType === ability.freeType)) {
    if (fight.outcome !== 'playing') return;
    fight.hand.splice(fight.hand.indexOf(free), 1);
    fight.freePlayed.push(free);
    const status = isStatus(free);
    events.push({ kind: 'played', card: free, cost: 0, status });
    if (status) {
      actNow(fight, free, events);
      fight.discard.push(free);
    } else {
      resolve(fight, free, [], events);
    }
  }
}

// A status card deals no damage: what it does happens the moment it lands.
function actNow(fight: Fight, card: Card, events: FightEvent[]): void {
  const ability = abilityOf(card);
  earn(fight, ability.cookies ?? 0, card.ability.name, events);
  fight.playedThisTurn.push(card);
  fight.playedThisFight.push(card);
  after(fight, card, ability, events);
}

function before(fight: Fight, at: number): Card[] {
  return [...fight.stage.slice(0, at).map((entry) => entry.card), ...fight.freePlayed];
}

// The cost is paid when the card is placed, so a discount for "the next attack card" is given and used at placement.
export function playCard(fight: Fight, index: number): FightEvent[] {
  const card = fight.hand[index];
  if (!card || !canPlay(fight, index)) return [];
  const cost = costOf(fight, card);
  const status = isStatus(card);
  const setup = waiting(fight, card);
  const gave = abilityOf(card).next ?? null;
  const events: FightEvent[] = [{ kind: 'played', card, cost, status }];
  fight.pending = fight.pending.filter((p) => !setup.includes(p));
  if (gave) fight.pending.push(gave);
  fight.bandwidth -= cost;
  fight.hand.splice(index, 1);
  fight.stage.push({ card, cost, status, setup, gave, done: status });
  if (status) {
    fight.playedThisTurn = before(fight, fight.stage.length - 1);
    actNow(fight, card, events);
  }
  return events;
}

// Only the last card placed can come back, so nothing placed after it has used what it gave.
export function canTakeBack(fight: Fight): boolean {
  const last = fight.stage.at(-1);
  return fight.outcome === 'playing' && !fight.striking && last !== undefined && !last.status && !last.done;
}

export function takeBack(fight: Fight): FightEvent[] {
  const last = fight.stage.at(-1);
  if (!last || !canTakeBack(fight)) return [];
  fight.stage.pop();
  fight.pending = [...fight.pending.filter((p) => p !== last.gave), ...last.setup];
  fight.bandwidth += last.cost;
  fight.hand.push(last.card);
  return [{ kind: 'returned', card: last.card }];
}

function clearStage(fight: Fight): void {
  for (const entry of fight.stage) if (entry.status || !entry.done) fight.discard.push(entry.card);
  fight.stage = [];
  fight.freePlayed = [];
  fight.playedThisTurn = [];
  fight.striking = false;
}

export function hasQueued(fight: Fight): boolean {
  return fight.outcome === 'playing' && fight.stage.some((entry) => !entry.done);
}

// The next waiting attack card lands. The fight screen calls this once for each card, so it can show each hit.
export function strikeNext(fight: Fight): FightEvent[] {
  const at = fight.stage.findIndex((entry) => !entry.done);
  const entry = fight.stage[at];
  if (!entry || fight.outcome !== 'playing') return [];
  const events: FightEvent[] = [];
  fight.striking = true;
  fight.playedThisTurn = before(fight, at);
  entry.done = true;
  resolve(fight, entry.card, entry.setup, events);
  if (fight.outcome !== 'playing') clearStage(fight);
  return events;
}

// Recycling has no limit in a turn. Its price is the card: the old one is gone for the rest of the fight.
export function canRecycle(fight: Fight): boolean {
  return fight.outcome === 'playing' && !fight.striking && fight.drawPile.length > 0;
}

export function recycleCard(fight: Fight, index: number): FightEvent[] {
  const card = fight.hand[index];
  if (!card || !canRecycle(fight)) return [];
  fight.hand.splice(index, 1);
  draw(fight, 1);
  fight.discard.push(card);
  return [{ kind: 'note', text: `You recycle ${card.name} and draw a new card.` }];
}

function enemyActs(fight: Fight, events: FightEvent[]): void {
  const move = nextMove(fight);
  if (!move) {
    fight.skips -= 1;
    events.push({ kind: 'note', text: `${fight.enemy.name} skips its move.` });
    return;
  }
  fight.moveIndex += 1;
  if (move.kind === 'detect') {
    loseCover(fight, move.amount, move.name, events);
  } else if (move.kind === 'shield') {
    fight.shield += move.amount;
    events.push({ kind: 'shield', amount: move.amount, source: move.name });
  } else {
    throw new Error(`Unknown enemy move kind ${move.kind}`);
  }
}

function tickDots(fight: Fight, events: FightEvent[]): void {
  for (const dot of fight.dots) {
    if (fight.hp === 0) break;
    const hit = { amount: dot.card.damage, bonuses: [], doubled: false, bypass: dot.bypass, ignoreResist: false };
    strike(fight, dot.card, hit, events);
    earn(fight, dot.cookies, dot.card.ability.name, events);
    dot.turnsLeft -= 1;
  }
  fight.dots = fight.dots.filter((dot) => dot.turnsLeft > 0);
}

export function endTurn(fight: Fight): FightEvent[] {
  if (fight.outcome !== 'playing') return [];
  const events: FightEvent[] = [];
  while (hasQueued(fight)) events.push(...strikeNext(fight));
  if (fight.outcome !== 'playing') return events;
  clearStage(fight);
  loseIfSpent(fight, events);
  if (fight.outcome !== 'playing') return events;
  enemyActs(fight, events);
  if (fight.outcome !== 'playing') return events;

  fight.turn += 1;
  fight.pending = [];
  fight.shieldsOff = false;
  const before = fight.bandwidth;
  fight.bandwidth = Math.min(PLAYER.bandwidthMax, before + PLAYER.bandwidthPerTurn + fight.bonusBandwidth);
  fight.bonusBandwidth = 0;
  const drew = draw(fight, PLAYER.drawPerTurn);
  events.push({ kind: 'turn', turn: fight.turn, gained: fight.bandwidth - before, drew });
  tickDots(fight, events);
  if (fight.hp === 0) win(fight, events);
  loseIfSpent(fight, events);
  return events;
}
