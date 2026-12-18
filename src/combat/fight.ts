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
  | { readonly kind: 'throttle'; readonly amount: number; readonly source: string }
  | { readonly kind: 'lock'; readonly damageType: string | null; readonly source: string }
  | { readonly kind: 'heal'; readonly amount: number; readonly source: string }
  | { readonly kind: 'decoy'; readonly source: string }
  | { readonly kind: 'decoyed'; readonly card: Card }
  | { readonly kind: 'cookies'; readonly amount: number; readonly source: string }
  | { readonly kind: 'note'; readonly text: string }
  | { readonly kind: 'turn'; readonly turn: number; readonly gained: number; readonly drew: number }
  | {
      readonly kind: 'wave';
      readonly fallen: string;
      readonly enemy: EnemyDef;
      readonly wave: number;
      readonly cover: number;
    }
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
  enemy: EnemyDef;
  // The enemies of the later waves, in order, and how many have fallen (docs/COMBAT.md, Waves).
  ahead: EnemyDef[];
  beaten: number;
  // True from the hit that fells an enemy until the next wave starts: no other card lands on it.
  fallen: boolean;
  spill: number;
  scouted: boolean;
  dodge: number;
  // What an enemy move left behind (docs/COMBAT.md, Enemy moves): Bandwidth held back from the next turn, a decoy that
  // waits for the next attack card, and the damage type that cannot be played this turn.
  throttle: number;
  decoy: boolean;
  locked: string | null;
  dealt: Record<string, number>;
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
  // The enemies of the waves after the first. Each has the HP it fights with.
  readonly next?: readonly EnemyDef[];
  readonly rng?: Rng;
  readonly intel?: Set<string>;
  // The Bandwidth of the first turn, which the difficulty of the run sets (D-102). The default is PLAYER.bandwidthStart.
  readonly bandwidthStart?: number;
}

export interface FightResult {
  readonly won: boolean;
  readonly outOfCards: boolean;
  readonly turns: number;
  readonly waves: number;
  readonly coverLeft: number;
  readonly cardsLeftInHand: number;
  readonly unspentBandwidth: number;
  readonly cookiesFromCards: number;
}

export const PLAYER = combat.player;
export const WAVES = combat.waves;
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

// The waves of a fight at a stop, in order. The last is an enemy of the stop at its own HP. In a regular battle each wave
// before it is an enemy of an earlier battle of the level, with the share of its HP that combat.json gives.
export function wavesAt(stop: string, random: Rng): EnemyDef[] {
  const pick = (id: string): EnemyDef | undefined => {
    const pool = enemiesAt(id);
    return pool[Math.floor(random() * pool.length)];
  };
  const [, level, battle] = /^level-(\d+)-battle-(\d+)$/.exec(stop) ?? [];
  const waves: EnemyDef[] = [];
  for (let earlier = 1; earlier < Number(battle ?? 1); earlier += 1) {
    const enemy = pick(`level-${level}-battle-${earlier}`);
    const share = WAVES.share[Number(level) - 1]?.[Number(battle) - 2] ?? 1;
    if (enemy) waves.push({ ...enemy, hp: Math.max(1, Math.round(enemy.hp * share)) });
  }
  const last = pick(stop);
  return last ? [...waves, last] : [];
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
    ahead: [...(options.next ?? [])],
    beaten: 0,
    fallen: false,
    spill: 0,
    scouted: false,
    dodge: 0,
    throttle: 0,
    decoy: false,
    locked: null,
    dealt: {},
    known: options.intel ?? new Set(),
    rng,
    hp: options.enemy.hp,
    shield: 0,
    moveIndex: 0,
    skips: 0,
    resists: [...options.enemy.resist],
    cover: PLAYER.cover,
    bandwidth: Math.min(PLAYER.bandwidthMax, options.bandwidthStart ?? PLAYER.bandwidthStart),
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

// The rule of a card's family combo, as docs/CARDS.md words it, or null for a family with none.
export function comboOf(family: string): { readonly name: string; readonly text: string } | null {
  return rules.families.find((entry) => entry.id === family)?.combo ?? null;
}

export interface ComboHint {
  readonly name: string;
  readonly effect: string;
}

// The combos a card in the hand would get if it were placed now, worked out as `resolve` and `costOf` will: from the
// cards placed before it this turn and the cards played earlier in the fight.
export function comboHints(fight: Fight, card: Card): ComboHint[] {
  const before = [...fight.stage.map((entry) => entry.card), ...fight.freePlayed];
  const waiting = fight.stage.filter((entry) => !entry.done).map((entry) => entry.card);
  const turn = (family: string) => before.filter((other) => other.family === family).length;
  const fightLong = (family: string) =>
    playedOf(fight, family) + waiting.filter((other) => other.family === family).length;
  const placed = (family: string) => fight.stage.some((entry) => entry.card.family === family);
  const hints: ComboHint[] = [];
  const hint = (family: string, effect: string) => hints.push({ name: comboNames.get(family) ?? family, effect });
  const status = isStatus(card);
  const web = Math.min(WEB_MOST, turn('SPIDER'));
  if (!status && web > 0) hint('SPIDER', `+${web}`);
  if (!status && card.family === 'JACKAL' && turn('JACKAL') >= 1) hint('JACKAL', `+${JACKAL_BONUS}`);
  if (!status && card.family === 'BEAR' && fightLong('BEAR') >= 1) hint('BEAR', `+${BEAR_BONUS}`);
  if (card.family === 'AI' && placed('AI') && card.cost > 0) hint('AI', '-1 COST');
  if (card.damageType === 'phish' && placed('KITTEN') && card.cost > 0) hint('KITTEN', '-1 COST');
  if (card.family === 'TOOL' && turn('TOOL') === TOOLKIT_AT - 1) hint('TOOL', 'DRAW 1');
  if (card.family === 'PANDA' && card.turns > 1 && fightLong('PANDA') >= 1) hint('PANDA', '+1 TURN');
  if (card.family === 'CHOLLIMA' && fightLong('CHOLLIMA') >= 1) hint('CHOLLIMA', '+25 COOKIES');
  return hints;
}

export function canPlay(fight: Fight, index: number): boolean {
  const card = fight.hand[index];
  if (fight.outcome !== 'playing' || fight.striking || fight.fallen || card === undefined) return false;
  const status = isStatus(card);
  const room = status ? PLAYER.stageStatus : PLAYER.stageAttacks;
  if (!status && fight.locked === card.damageType) return false;
  return costOf(fight, card) <= fight.bandwidth && staged(fight, status) < room;
}

export function nextMove(fight: Fight): EnemyMove | null {
  if (fight.skips > 0 || fight.fallen) return null;
  return fight.enemy.moves[fight.moveIndex % fight.enemy.moves.length] ?? null;
}

// The seconds the enemy's next move would take with the cards that are on the stage now. A trace counts every card placed.
export function comingDetection(fight: Fight): number {
  const move = nextMove(fight);
  const found = move?.kind === 'detect' ? move.amount : move?.kind === 'trace' ? move.amount * fight.stage.length : 0;
  return Math.max(0, found - fight.dodge);
}

export function fightResult(fight: Fight): FightResult {
  return {
    won: fight.outcome === 'won',
    outOfCards: fight.outOfCards,
    turns: fight.turn,
    waves: fight.beaten + fight.ahead.length + 1,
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

// With no attack card in the hand or the draw pile and none still doing damage, nothing can hurt the enemy any more.
// A status card deals no damage and brings no used card back, so a hand of status cards alone is spent too.
function loseIfSpent(fight: Fight, events: FightEvent[]): void {
  const attacks = [...fight.hand, ...fight.drawPile].some((card) => !isStatus(card));
  if (fight.outcome !== 'playing' || attacks || fight.dots.length > 0 || hasQueued(fight)) return;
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
  fight.dealt[card.damageType] = (fight.dealt[card.damageType] ?? 0) + total - blocked;
  events.push({ kind: 'hit', card, bonuses: hit.bonuses, doubled: hit.doubled, matchup, blocked, total });
  if (!ignored) reveal(fight, card.damageType, events);
  return total;
}

function playedOf(fight: Fight, family: string): number {
  return fight.playedThisFight.filter((card) => card.family === family).length;
}

// The enemy is down. With a wave still to come the fight goes on: the next enemy steps in when the turn ends.
function fell(fight: Fight, events: FightEvent[]): void {
  if (playedOf(fight, 'CHOLLIMA') >= 2) earn(fight, CHOLLIMA_KILL_COOKIES, 'Revenue', events);
  if (fight.ahead.length > 0) {
    fight.fallen = true;
    return;
  }
  fight.outcome = 'won';
  events.push({ kind: 'won' });
}

// The next wave: a new enemy with every matchup hidden. Lost Cover stays lost, less what a fallen enemy gives back.
function nextWave(fight: Fight, events: FightEvent[]): void {
  const enemy = fight.ahead.shift();
  if (!enemy) return;
  const fallen = fight.enemy.name;
  const before = fight.cover;
  fight.enemy = enemy;
  fight.beaten += 1;
  fight.fallen = false;
  fight.hp = Math.max(1, enemy.hp - fight.spill);
  fight.spill = 0;
  fight.shield = 0;
  fight.moveIndex = 0;
  fight.skips = 0;
  fight.resists = [...enemy.resist];
  fight.throttle = 0;
  fight.decoy = false;
  fight.locked = null;
  fight.dots = [];
  fight.known.clear();
  fight.cover = Math.min(PLAYER.cover, fight.cover + WAVES.coverBack);
  events.push({ kind: 'wave', fallen, enemy, wave: fight.beaten + 1, cover: fight.cover - before });
  if (fight.scouted) for (const damageType of enemy.weak) reveal(fight, damageType, events);
  fight.scouted = false;
}

// Which wave the fight is in, from 1, and how many the battle has.
export function waveOf(fight: Fight): { readonly wave: number; readonly of: number } {
  return { wave: fight.beaten + 1, of: fight.beaten + fight.ahead.length + 1 };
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
  if (card.family === 'BEAR' && playedOf(fight, 'BEAR') >= 1)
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
  // A decoy takes the next attack card that lands: the hit is lost, and what the card does besides still happens.
  const taken = fight.decoy && !hit.bypass;
  if (taken) {
    fight.decoy = false;
    events.push({ kind: 'decoyed', card });
  }
  const dealt = taken ? 0 : strike(fight, card, hit, events);
  if (ability.spill && !taken) fight.spill += Math.ceil(hit.amount * ability.spill);
  earn(fight, (ability.cookies ?? 0) + (ability.cookiesPerTick ?? 0), card.ability.name, events);
  earn(fight, Math.floor(dealt * (ability.cookieShare ?? 0)), card.ability.name, events);

  const laterPanda = card.family === 'PANDA' && card.turns > 1 && playedOf(fight, 'PANDA') >= 1;
  fight.playedThisTurn.push(card);
  fight.playedThisFight.push(card);
  if (card.turns > 1) {
    const turnsLeft = card.turns - 1 + (laterPanda ? 1 : 0);
    fight.dots.push({ card, bypass: hit.bypass, cookies: ability.cookiesPerTick ?? 0, turnsLeft });
  }
  if (laterPanda) events.push({ kind: 'combo', name: comboNames.get('PANDA') ?? 'Patience' });
  if (ability.returnOnce && !fight.rebranded) {
    fight.rebranded = true;
    fight.hand.push(card);
  } else {
    fight.discard.push(card);
  }
  if (fight.hp === 0) {
    fell(fight, events);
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
  if (ability.reveal || ability.revealAll) scout(fight, events);
  for (const damageType of ability.revealAll ? DAMAGE_TYPES : ability.reveal ? fight.enemy.weak : []) {
    reveal(fight, damageType, events);
  }
  if (ability.dodge) fight.dodge += ability.dodge;
  if (ability.recover) recover(fight, card, events);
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
    if (fight.outcome !== 'playing' || fight.fallen) return;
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

// A card that reveals weak spots also shows the next wave: its enemy, and its weak spots when it steps in.
function scout(fight: Fight, events: FightEvent[]): void {
  const next = fight.ahead[0];
  if (!next || fight.scouted) return;
  fight.scouted = true;
  events.push({ kind: 'note', text: `Next wave: ${next.name}, weak to ${next.weak.join(' and ')}.` });
}

// The last attack card in the used pile comes back to the hand. A card that does this never brings back its like.
function recover(fight: Fight, card: Card, events: FightEvent[]): void {
  const usable = (used: Card) => used !== card && !isStatus(used) && !abilityOf(used).recover;
  const at = fight.discard.lastIndexOf(fight.discard.filter(usable).at(-1) ?? card);
  const [back] = at < 0 || fight.discard[at] === card ? [] : fight.discard.splice(at, 1);
  if (!back) return;
  fight.hand.push(back);
  events.push({ kind: 'note', text: `${card.name}: ${back.name} is back in your hand.` });
}

// A status card deals no damage: what it does happens the moment it lands.
function actNow(fight: Fight, card: Card, events: FightEvent[]): void {
  const ability = abilityOf(card);
  earn(fight, ability.cookies ?? 0, card.ability.name, events);
  if (ability.destroyShield && fight.shield > 0) {
    fight.shield = 0;
    events.push({ kind: 'note', text: `${card.name} destroys the shield.` });
  }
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
  return (
    fight.outcome === 'playing' && !fight.striking && !fight.fallen && last !== undefined && !last.status && !last.done
  );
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
  return fight.outcome === 'playing' && !fight.fallen && fight.stage.some((entry) => !entry.done);
}

// The next waiting attack card lands. The fight screen calls this once for each card, so it can show each hit.
export function strikeNext(fight: Fight): FightEvent[] {
  const at = fight.stage.findIndex((entry) => !entry.done);
  const entry = fight.stage[at];
  if (!entry || fight.outcome !== 'playing' || fight.fallen) return [];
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
  return fight.outcome === 'playing' && !fight.striking && !fight.fallen && fight.drawPile.length > 0;
}

export function recycleCard(fight: Fight, index: number): FightEvent[] {
  const card = fight.hand[index];
  if (!card || !canRecycle(fight)) return [];
  fight.hand.splice(index, 1);
  draw(fight, 1);
  fight.discard.push(card);
  return [{ kind: 'note', text: `You recycle ${card.name} and draw a new card.` }];
}

function enemyActs(fight: Fight, placed: number, events: FightEvent[]): void {
  const move = nextMove(fight);
  // A lock holds for one turn of the player.
  fight.locked = null;
  if (!move) {
    fight.skips -= 1;
    events.push({ kind: 'note', text: `${fight.enemy.name} skips its move.` });
    return;
  }
  fight.moveIndex += 1;
  if (move.kind === 'detect' || move.kind === 'trace') {
    const found = move.kind === 'trace' ? move.amount * placed : move.amount;
    const missed = Math.min(fight.dodge, found);
    fight.dodge = 0;
    if (missed > 0) events.push({ kind: 'note', text: `${move.name} finds ${missed} seconds less.` });
    if (found > missed) loseCover(fight, found - missed, move.name, events);
    else if (found === 0) events.push({ kind: 'note', text: `${move.name} finds nothing: you placed no card.` });
  } else if (move.kind === 'shield') {
    fight.shield += move.amount;
    events.push({ kind: 'shield', amount: move.amount, source: move.name });
  } else if (move.kind === 'throttle') {
    fight.throttle += move.amount;
    events.push({ kind: 'throttle', amount: move.amount, source: move.name });
  } else if (move.kind === 'decoy') {
    fight.decoy = true;
    events.push({ kind: 'decoy', source: move.name });
  } else if (move.kind === 'lock') {
    const [hardest] = Object.entries(fight.dealt).sort((a, b) => b[1] - a[1]);
    fight.locked = hardest && hardest[1] > 0 ? hardest[0] : null;
    events.push({ kind: 'lock', damageType: fight.locked, source: move.name });
  } else if (move.kind === 'heal') {
    const amount = Math.min(move.amount, fight.enemy.hp - fight.hp);
    fight.hp += amount;
    events.push({ kind: 'heal', amount, source: move.name });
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
  const placed = fight.stage.length;
  while (hasQueued(fight)) events.push(...strikeNext(fight));
  if (fight.outcome !== 'playing') return events;
  if (fight.fallen) {
    // A card that did not land, because the enemy fell first, comes back to the hand. The fallen enemy does not move.
    for (const entry of fight.stage) if (!entry.status && !entry.done) fight.hand.push(entry.card);
    fight.stage = fight.stage.filter((entry) => entry.status);
    clearStage(fight);
    nextWave(fight, events);
  } else {
    clearStage(fight);
    loseIfSpent(fight, events);
    if (fight.outcome !== 'playing') return events;
    enemyActs(fight, placed, events);
    if (fight.outcome !== 'playing') return events;
  }

  fight.turn += 1;
  fight.pending = [];
  fight.shieldsOff = false;
  const before = fight.bandwidth;
  const gain = Math.max(0, PLAYER.bandwidthPerTurn + fight.bonusBandwidth - fight.throttle);
  fight.bandwidth = Math.min(PLAYER.bandwidthMax, before + gain);
  fight.bonusBandwidth = 0;
  fight.throttle = 0;
  fight.dealt = {};
  const drew = draw(fight, PLAYER.drawPerTurn);
  events.push({ kind: 'turn', turn: fight.turn, gained: fight.bandwidth - before, drew });
  tickDots(fight, events);
  if (fight.hp === 0) fell(fight, events);
  if (fight.fallen) nextWave(fight, events);
  loseIfSpent(fight, events);
  return events;
}
