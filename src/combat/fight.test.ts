import { expect, it, describe as suite } from 'vitest';
import rules from '../cards/card-rules.json';
import cardsFile from '../cards/cards.json';
import { ABILITIES } from './abilities';
import combat from './combat.json';
import {
  type Card,
  canPlay,
  canRecycle,
  canTakeBack,
  cardById,
  costOf,
  createFight,
  ENEMIES,
  endTurn,
  enemiesAt,
  enemyById,
  type Fight,
  type FightEvent,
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
} from './fight';
import { describe } from './log';

const FILTER = enemyById('stand-in-packet-filter');
const WAF = enemyById('stand-in-waf');
const TYPES = rules.damageTypes.map((type) => type.id);

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const cards = (...ids: string[]): Card[] => ids.map(cardById);
const STARTER = rules.starterDeckProposal.cards.flatMap((entry) => cards(...Array(entry.count).fill(entry.id)));

function fightWith(hand: string[], enemy = FILTER): Fight {
  const fight = createFight({ deck: STARTER, enemy, rng: seeded(1) });
  fight.hand = cards(...hand);
  fight.bandwidth = PLAYER.bandwidthMax;
  return fight;
}

// Places the first card of the hand and lets it land, the way a turn with one card ends.
function land(fight: Fight): FightEvent[] {
  return [...playCard(fight, 0), ...strikeNext(fight)];
}

const onStage = (fight: Fight) => fight.stage.filter((entry) => entry.status || !entry.done).length;

suite('combat data', () => {
  it('has an effect for the ability of every card', () => {
    for (const card of cardsFile.cards) expect(ABILITIES[card.ability.id], card.id).toBeDefined();
  });

  it('gives every stand-in enemy real damage types, known moves and HP', () => {
    for (const enemy of ENEMIES) {
      expect(enemy.hp).toBeGreaterThan(0);
      expect(enemy.moves.length).toBeGreaterThan(0);
      for (const type of [...enemy.weak, ...enemy.resist]) expect(TYPES).toContain(type);
      for (const move of enemy.moves) expect(combat.moveKinds).toContain(move.kind);
    }
  });

  it('lets the most expensive card be played with full Bandwidth', () => {
    expect(PLAYER.bandwidthMax).toBeGreaterThanOrEqual(Math.max(...cardsFile.cards.map((card) => card.cost)));
  });
});

suite('a turn', () => {
  it('starts with the opening hand and the starting Bandwidth', () => {
    const fight = createFight({ deck: STARTER, enemy: FILTER, rng: seeded(2) });
    expect(fight.hand).toHaveLength(PLAYER.openingHand);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthStart);
    expect(fight.hand.length + fight.drawPile.length).toBe(STARTER.length);
  });

  it('spends Bandwidth when an attack card is placed, and lands the card when the turn ends', () => {
    const fight = fightWith(['booter-service']);
    playCard(fight, 0);
    const booter = cardById('booter-service');
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - booter.cost);
    expect(fight.hp).toBe(FILTER.hp);
    expect(fight.stage.map((entry) => entry.card.id)).toEqual(['booter-service']);
    strikeNext(fight);
    expect(fight.hp).toBe(FILTER.hp - booter.damage);
    expect(fight.cover).toBe(PLAYER.cover - 1);
    expect(fight.discard.map((card) => card.id)).toEqual(['booter-service']);
  });

  it('refuses a card that costs more Bandwidth than the player has', () => {
    const fight = fightWith(['fancy-bear']);
    fight.bandwidth = 2;
    expect(canPlay(fight, 0)).toBe(false);
    expect(playCard(fight, 0)).toEqual([]);
    expect(fight.hand).toHaveLength(1);
  });

  it('keeps unplayed cards and unspent Bandwidth for the next turn', () => {
    const fight = fightWith(['rogue-insider', 'mirai-botnet']);
    fight.bandwidth = 1;
    endTurn(fight);
    expect(fight.hand.slice(0, 2).map((card) => card.id)).toEqual(['rogue-insider', 'mirai-botnet']);
    expect(fight.hand).toHaveLength(2 + PLAYER.drawPerTurn);
    expect(fight.bandwidth).toBe(1 + PLAYER.bandwidthPerTurn);
  });

  it('never banks more than the Bandwidth limit or draws past the hand limit', () => {
    const fight = fightWith(Array(PLAYER.handLimit).fill('exploit-kit'));
    endTurn(fight);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax);
    expect(fight.hand).toHaveLength(PLAYER.handLimit);
  });

  it('draws nothing when the draw pile is empty, and leaves the used pile alone', () => {
    const fight = fightWith(['exploit-kit']);
    const used = [...fight.drawPile];
    fight.discard = used;
    fight.drawPile = [];
    endTurn(fight);
    expect(fight.hand).toHaveLength(1);
    expect(fight.discard).toEqual(used);
  });
});

suite('the stage', () => {
  it('lets a status card act the moment it is placed, with no damage', () => {
    const fight = fightWith(['port-scanner']);
    const events = playCard(fight, 0);
    expect(isStatus(cardById('port-scanner'))).toBe(true);
    expect(events[0]).toMatchObject({ kind: 'played', status: true });
    expect(knownMatchup(fight, 'credential')).toBe('weak');
    expect(fight.hand).toHaveLength(1);
    expect(hasQueued(fight)).toBe(false);
    endTurn(fight);
    expect(fight.hp).toBe(FILTER.hp);
    expect(fight.discard.map((card) => card.id)).toContain('port-scanner');
  });

  it('lands the waiting attack cards in the order they were placed', () => {
    const fight = fightWith(['mirai-botnet', 'booter-service']);
    playCard(fight, 1);
    playCard(fight, 0);
    const hits = endTurn(fight).filter((event) => event.kind === 'hit');
    expect(hits.map((hit) => hit.kind === 'hit' && hit.card.id)).toEqual(['booter-service', 'mirai-botnet']);
    expect(hits[1]).toMatchObject({ total: 6 });
  });

  it('takes back the last attack card placed, with its Bandwidth', () => {
    const fight = fightWith(['mummy-spider', 'rogue-insider']);
    playCard(fight, 0);
    playCard(fight, 0);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - 3);
    expect(takeBack(fight)).toEqual([{ kind: 'returned', card: cardById('rogue-insider') }]);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - 2);
    expect(costOf(fight, cardById('rogue-insider'))).toBe(1);
    takeBack(fight);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax);
    expect(costOf(fight, cardById('rogue-insider'))).toBe(2);
    expect(fight.hand.map((card) => card.id)).toEqual(['rogue-insider', 'mummy-spider']);
  });

  it('never takes back a status card, or a card after the turn has started to land', () => {
    const fight = fightWith(['port-scanner', 'mirai-botnet', 'booter-service']);
    playCard(fight, 0);
    expect(canTakeBack(fight)).toBe(false);
    playCard(
      fight,
      fight.hand.findIndex((card) => card.id === 'mirai-botnet'),
    );
    playCard(
      fight,
      fight.hand.findIndex((card) => card.id === 'booter-service'),
    );
    strikeNext(fight);
    expect(canTakeBack(fight)).toBe(false);
    expect(canPlay(fight, 0)).toBe(false);
  });

  it('holds a set number of attack cards', () => {
    const fight = fightWith(Array(PLAYER.stageAttacks + 1).fill('exploit-kit'));
    for (let i = 0; i < PLAYER.stageAttacks; i += 1) playCard(fight, 0);
    expect(canPlay(fight, 0)).toBe(false);
  });
});

suite('the enemies of the run', () => {
  it('give each stop its pool, and no enemy to a stop that has none yet', () => {
    expect(enemiesAt('level-1-battle-1').map((enemy) => enemy.id)).toEqual(['mx-router', 'ex-switch', 'junos-rat']);
    expect(enemiesAt('level-4-mini-boss').map((enemy) => enemy.name)).toEqual(['OverWatch']);
    expect(enemiesAt('world-boss')).toEqual([]);
  });

  it('have moves the fight knows, and matchups that are damage types', () => {
    for (const enemy of ENEMIES) {
      expect(enemy.hp, enemy.id).toBeGreaterThan(0);
      for (const move of enemy.moves) expect(combat.moveKinds, enemy.id).toContain(move.kind);
      for (const type of [...enemy.weak, ...enemy.resist]) expect(TYPES, enemy.id).toContain(type);
    }
  });
});

suite('recycling', () => {
  it('swaps one card for a new one and keeps the hand the same size', () => {
    const fight = fightWith(['rogue-insider', 'mirai-botnet']);
    const pile = fight.drawPile.length;
    recycleCard(fight, 0);
    expect(fight.hand).toHaveLength(2);
    expect(fight.hand.map((card) => card.id)).not.toContain('rogue-insider');
    expect(fight.discard.map((card) => card.id)).toEqual(['rogue-insider']);
    expect(fight.drawPile).toHaveLength(pile - 1);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax);
  });

  it('has no limit in a turn, and stops when the draw pile is empty', () => {
    const fight = fightWith(['exploit-kit', 'mirai-botnet', 'port-scanner']);
    const pile = fight.drawPile.length;
    for (let i = 0; i < pile; i += 1) expect(recycleCard(fight, 0)).not.toEqual([]);
    expect(fight.hand).toHaveLength(3);
    expect(fight.discard).toHaveLength(pile);
    expect(canRecycle(fight)).toBe(false);
    expect(recycleCard(fight, 0)).toEqual([]);
  });
});

suite('card conservation', () => {
  it('never shuffles the used pile back into the draw pile', () => {
    const fight = fightWith(['exploit-kit']);
    fight.drawPile = cards('mirai-botnet');
    playCard(fight, 0);
    endTurn(fight);
    expect(fight.hand.map((card) => card.id)).toEqual(['mirai-botnet']);
    playCard(fight, 0);
    endTurn(fight);
    expect(fight.discard.map((card) => card.id)).toEqual(['exploit-kit', 'mirai-botnet']);
    expect(fight.drawPile).toEqual([]);
  });

  it('loses the fight when the last card has landed and the enemy still stands', () => {
    const fight = fightWith(['exploit-kit']);
    fight.drawPile = [];
    playCard(fight, 0);
    const events = endTurn(fight);
    expect(fight.outcome).toBe('lost');
    expect(events.at(-1)).toEqual({ kind: 'lost', outOfCards: true });
    expect(fightResult(fight)).toMatchObject({ won: false, outOfCards: true });
    expect(fight.cover).toBe(PLAYER.cover);
  });

  it('goes on while a card still does damage over time', () => {
    const fight = fightWith(['lunar-spider']);
    fight.drawPile = [];
    playCard(fight, 0);
    endTurn(fight);
    expect(fight.outcome).toBe('playing');
    endTurn(fight);
    endTurn(fight);
    expect(fight.outcome).toBe('lost');
    expect(fight.outOfCards).toBe(true);
  });

  it('does not call a fight lost by time a fight lost by cards', () => {
    const fight = fightWith(['exploit-kit']);
    fight.cover = 1;
    endTurn(fight);
    expect(fightResult(fight)).toMatchObject({ won: false, outOfCards: false });
  });
});

suite('matchups', () => {
  it('start hidden and are found by the first hit of a type', () => {
    const fight = fightWith(['mummy-spider']);
    expect(knownMatchup(fight, 'phish')).toBeNull();
    const events = land(fight);
    expect(knownMatchup(fight, 'phish')).toBe('weak');
    expect(events).toContainEqual({ kind: 'intel', damageType: 'phish', matchup: 'weak' });
    expect(fight.hp).toBe(FILTER.hp - cardById('mummy-spider').damage * 2);
  });

  it('halve a resisted hit and round it up', () => {
    const fight = fightWith(['pinchy-spider']);
    land(fight);
    expect(fight.hp).toBe(FILTER.hp - 4);
    expect(knownMatchup(fight, 'exploit')).toBe('resist');
  });

  it('are revealed by Port Scanner without a hit of that type', () => {
    const fight = fightWith(['port-scanner']);
    playCard(fight, 0);
    expect(knownMatchup(fight, 'credential')).toBe('weak');
    expect(knownMatchup(fight, 'flood')).toBeNull();
  });

  it('stay known in a later fight that is given the same intel', () => {
    const intel = new Set<string>();
    const first = createFight({ deck: STARTER, enemy: FILTER, rng: seeded(3), intel });
    first.hand = cards('mirai-botnet');
    land(first);
    const second = createFight({ deck: STARTER, enemy: FILTER, rng: seeded(4), intel });
    expect(knownMatchup(second, 'flood')).toBe('normal');
  });
});

suite('the order of cards', () => {
  it('makes the card after MUMMY SPIDER cost 1 less, for that turn only', () => {
    const fight = fightWith(['mummy-spider', 'rogue-insider']);
    const insider = cardById('rogue-insider');
    expect(costOf(fight, insider)).toBe(2);
    playCard(fight, 0);
    expect(costOf(fight, insider)).toBe(1);
    endTurn(fight);
    expect(costOf(fight, insider)).toBe(2);
  });

  it('keeps a discount through a status card, so two of them add up on the next attack card', () => {
    const fight = fightWith(['prophet-spider', 'prophet-spider', 'port-scanner', 'wizard-spider']);
    const broker = cardById('prophet-spider');
    const wizard = cardById('wizard-spider');
    playCard(fight, 0);
    expect(costOf(fight, broker)).toBe(broker.cost);
    playCard(fight, 0);
    playCard(fight, 0);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - 2 * broker.cost);
    expect(costOf(fight, wizard)).toBe(wizard.cost - 2);
    playCard(fight, fight.hand.indexOf(wizard));
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - 2 * broker.cost - (wizard.cost - 2));
    expect(costOf(fight, wizard)).toBe(wizard.cost);
    takeBack(fight);
    expect(costOf(fight, wizard)).toBe(wizard.cost - 2);
  });

  it('saves the bonus of PIONEER KITTEN for the next SPIDER attack card, past a SPIDER status card', () => {
    const fight = fightWith(['pioneer-kitten', 'prophet-spider', 'wizard-spider']);
    fight.hp = 200;
    playCard(fight, 0);
    playCard(fight, 0);
    expect(costOf(fight, cardById('wizard-spider'))).toBe(cardById('wizard-spider').cost - 2);
    playCard(fight, 0);
    const hits = endTurn(fight).filter((event) => event.kind === 'hit');
    expect(hits[1]).toMatchObject({ bonuses: expect.arrayContaining([{ label: 'Setup', amount: 2, combo: false }]) });
  });

  it('tells the fight screen what waits for a card and which staged cards still hold it', () => {
    const fight = fightWith(['pioneer-kitten', 'prophet-spider', 'port-scanner', 'wizard-spider', 'rogue-insider']);
    const [kitten, broker, scanner, wizard, insider] = fight.hand as [Card, Card, Card, Card, Card];
    playCard(fight, 0);
    playCard(fight, 0);
    expect(setupFor(fight, wizard)).toEqual({ discount: 2, bonus: 2 });
    expect(setupFor(fight, insider)).toEqual({ discount: 1, bonus: 0 });
    expect(setupFor(fight, scanner)).toEqual({ discount: 0, bonus: 0 });
    expect(fight.stage.map((entry) => isCharged(fight, entry))).toEqual([true, true]);
    playCard(fight, fight.hand.indexOf(insider));
    expect(fight.stage.map((entry) => [entry.card, isCharged(fight, entry)])).toEqual([
      [kitten, true],
      [broker, false],
      [insider, false],
    ]);
    expect(setupFor(fight, wizard)).toEqual({ discount: 1, bonus: 2 });
  });

  it('adds 1 damage to the next card for each SPIDER already played this turn', () => {
    const fight = fightWith(['mummy-spider', 'slippy-spider', 'mirai-botnet']);
    playCard(fight, 0);
    playCard(fight, 0);
    playCard(
      fight,
      fight.hand.findIndex((card) => card.id === 'mirai-botnet'),
    );
    strikeNext(fight);
    const events = strikeNext(fight);
    expect(events).toContainEqual({ kind: 'combo', name: 'Web' });
    expect(events.find((event) => event.kind === 'hit')).toMatchObject({ total: 6 });
  });

  it('stops the SPIDER bonus at 3', () => {
    const fight = fightWith(['mummy-spider', 'slippy-spider', 'prophet-spider', 'lunar-spider', 'mirai-botnet']);
    fight.hp = 200;
    fight.bandwidth = 20;
    for (let i = 0; i < 5; i += 1) playCard(fight, 0);
    const hits: FightEvent[] = [];
    for (let i = 0; i < 5; i += 1) hits.push(...strikeNext(fight).filter((event) => event.kind === 'hit'));
    expect(hits.at(-1)).toMatchObject({
      card: { id: 'mirai-botnet' },
      bonuses: expect.arrayContaining([{ label: 'Web', amount: 3, combo: true }]),
    });
  });

  it('adds 2 damage to each JACKAL after the first in a turn', () => {
    const fight = fightWith(['renegade-jackal', 'bounty-jackal']);
    fight.hp = 200;
    playCard(fight, 0);
    playCard(fight, 0);
    const first = strikeNext(fight);
    const second = strikeNext(fight);
    expect(first).not.toContainEqual({ kind: 'combo', name: 'Mob' });
    expect(second).toContainEqual({ kind: 'combo', name: 'Mob' });
    expect(second.find((event) => event.kind === 'hit')).toMatchObject({
      bonuses: expect.arrayContaining([{ label: 'Mob', amount: 2, combo: true }]),
    });
  });

  it('makes each AI card after the first in a turn cost 1 less', () => {
    const fight = fightWith(['prompt-injection', 'data-poisoning', 'rogue-insider']);
    const poisoning = cardById('data-poisoning');
    expect(costOf(fight, poisoning)).toBe(poisoning.cost);
    playCard(fight, 0);
    expect(costOf(fight, poisoning)).toBe(poisoning.cost - 1);
    expect(costOf(fight, cardById('rogue-insider'))).toBe(cardById('rogue-insider').cost);
  });

  it('makes Phish cards cost 1 less once a KITTEN is placed', () => {
    const fight = fightWith(['pioneer-kitten', 'fancy-bear', 'rogue-insider']);
    const bear = cardById('fancy-bear');
    expect(costOf(fight, bear)).toBe(bear.cost);
    playCard(fight, 0);
    expect(costOf(fight, bear)).toBe(bear.cost - 1);
    expect(costOf(fight, cardById('rogue-insider'))).toBe(cardById('rogue-insider').cost);
  });

  it('draws 1 card when the second TOOL of a turn lands', () => {
    const fight = fightWith(['booter-service', 'mirai-botnet']);
    fight.hp = 200;
    playCard(fight, 0);
    playCard(fight, 0);
    expect(strikeNext(fight)).not.toContainEqual({ kind: 'combo', name: 'Toolkit' });
    const pileBefore = fight.drawPile.length;
    expect(strikeNext(fight)).toContainEqual({ kind: 'combo', name: 'Toolkit' });
    expect(fight.drawPile.length).toBe(pileBefore - 1);
    expect(fight.hand.length).toBe(1);
  });

  it('doubles the next Credential card after CHARMING KITTEN', () => {
    const fight = fightWith(['charming-kitten', 'rogue-insider']);
    fight.hp = 200;
    playCard(fight, 0);
    playCard(fight, 0);
    strikeNext(fight);
    const events = strikeNext(fight);
    expect(events.find((event) => event.kind === 'hit')).toMatchObject({ doubled: true, total: 28 });
  });
});

suite('the enemy', () => {
  it('shows its next move and does it when the turn ends', () => {
    const fight = fightWith([]);
    expect(nextMove(fight)).toMatchObject({ kind: 'detect', amount: 5 });
    endTurn(fight);
    expect(fight.cover).toBe(PLAYER.cover - 5);
    expect(nextMove(fight)).toMatchObject({ kind: 'shield' });
  });

  it('blocks damage with its shield, and a card that bypasses shields ignores it', () => {
    const fight = fightWith(['mirai-botnet', 'lunar-spider']);
    fight.shield = 6;
    playCard(fight, 0);
    playCard(fight, 0);
    strikeNext(fight);
    expect(fight.shield).toBe(2);
    expect(fight.hp).toBe(FILTER.hp);
    strikeNext(fight);
    expect(fight.shield).toBe(2);
    expect(fight.hp).toBe(FILTER.hp - 2);
  });

  it('skips one move after BITWISE SPIDER', () => {
    const fight = fightWith(['bitwise-spider']);
    land(fight);
    expect(nextMove(fight)).toBeNull();
    endTurn(fight);
    expect(fight.cover).toBe(PLAYER.cover);
    expect(nextMove(fight)).toMatchObject({ kind: 'detect', amount: 5 });
  });

  it('catches the player when Cover reaches 0', () => {
    const fight = fightWith([]);
    fight.cover = 3;
    const events = endTurn(fight);
    expect(fight.outcome).toBe('lost');
    expect(events.at(-1)).toEqual({ kind: 'lost', outOfCards: false });
    expect(endTurn(fight)).toEqual([]);
  });
});

suite('card abilities', () => {
  it('deal damage again on later turns for a card that lasts', () => {
    const fight = fightWith(['lunar-spider']);
    playCard(fight, 0);
    endTurn(fight);
    endTurn(fight);
    endTurn(fight);
    expect(fight.hp).toBe(FILTER.hp - 6);
  });

  it('hit a WAF twice with GRACEFUL SPIDER', () => {
    const fight = fightWith(['graceful-spider'], WAF);
    const hits = land(fight).filter((event) => event.kind === 'hit');
    expect(hits).toHaveLength(2);
  });

  it('play every Exploit card in hand for free with EternalBlue', () => {
    const fight = fightWith(['eternalblue', 'exploit-kit', 'wizard-spider', 'mirai-botnet']);
    land(fight);
    expect(fight.bandwidth).toBe(PLAYER.bandwidthMax - cardById('eternalblue').cost);
    expect(fight.hand.map((card) => card.id)).toEqual(['mirai-botnet']);
  });

  it('return INDRIK SPIDER to the hand the first time only', () => {
    const fight = fightWith(['indrik-spider']);
    fight.hp = 200;
    land(fight);
    expect(fight.hand.map((card) => card.id)).toEqual(['indrik-spider']);
    endTurn(fight);
    fight.hand = cards('indrik-spider');
    land(fight);
    expect(fight.hand).toHaveLength(0);
  });

  it('pay Cookies equal to the damage of PRESSURE CHOLLIMA', () => {
    const fight = fightWith(['pressure-chollima']);
    land(fight);
    expect(fight.cookies).toBe(24);
  });
});

suite('the end of a fight', () => {
  it('reports the cards left in hand and the unspent Bandwidth on a win', () => {
    const fight = fightWith(['rogue-insider', 'mirai-botnet', 'exploit-kit']);
    fight.hp = 10;
    const events = land(fight);
    expect(events.at(-1)).toEqual({ kind: 'won' });
    expect(fightResult(fight)).toMatchObject({
      won: true,
      cardsLeftInHand: 2,
      unspentBandwidth: PLAYER.bandwidthMax - 2,
    });
  });

  it('does not change the deck it was given', () => {
    const deck = [...STARTER];
    const fight = createFight({ deck, enemy: FILTER, rng: seeded(5) });
    playCard(fight, 0);
    endTurn(fight);
    expect(deck).toEqual(STARTER);
  });

  it('always ends, and never loses a card, when cards are played at random', () => {
    const rng = seeded(6);
    for (const enemy of ENEMIES) {
      for (let run = 0; run < 40; run += 1) {
        const deck = [...STARTER, ...cardsFile.cards.filter(() => rng() < 0.3)];
        const fight = createFight({ deck, enemy, rng });
        for (let step = 0; step < 2000 && fight.outcome === 'playing'; step += 1) {
          const playable = fight.hand.map((_, i) => i).filter((i) => canPlay(fight, i));
          const pick = playable[Math.floor(rng() * playable.length)];
          if (rng() < 0.1) recycleCard(fight, 0);
          if (rng() < 0.1) takeBack(fight);
          const events = pick === undefined || rng() < 0.2 ? endTurn(fight) : playCard(fight, pick);
          for (const event of events) expect(describe(event)).not.toBe('');
          expect(fight.hand.length + fight.drawPile.length + fight.discard.length + onStage(fight)).toBe(deck.length);
        }
        expect(fight.outcome).not.toBe('playing');
      }
    }
  });
});
