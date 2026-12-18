import { describe, expect, it } from 'vitest';
import { type Card, cardById, comboHints, comboOf, createFight, endTurn, type Fight, PLAYER, playCard } from './fight';

const cards = (...ids: string[]): Card[] => ids.map(cardById);

function fightWith(hand: string[]): Fight {
  const fight = createFight({ deck: cards('sqlmap', 'sqlmap', 'sqlmap'), enemy: { ...cardEnemy(), hp: 999 } });
  fight.hand = cards(...hand);
  fight.bandwidth = PLAYER.bandwidthMax;
  return fight;
}

function cardEnemy() {
  return { id: 'dummy', placeholder: true, name: 'Dummy', hp: 999, tags: [], weak: [], resist: [], moves: [] };
}

const comboOn = (fight: Fight, id: string, name: string) =>
  endTurn(fight).some(
    (event) => event.kind === 'hit' && event.card.id === id && event.bonuses.some((bonus) => bonus.label === name),
  );

describe('combo hints', () => {
  it('names every family combo of the rules', () => {
    for (const family of ['BEAR', 'PANDA', 'CHOLLIMA', 'KITTEN', 'SPIDER', 'JACKAL', 'TOOL', 'AI']) {
      expect(comboOf(family)?.text).toBeTruthy();
    }
    expect(comboOf('WILDCARD')).toBeNull();
  });

  it('shows Mob on a second Jackal, and the strike pays it', () => {
    const fight = fightWith(['renegade-jackal', 'renegade-jackal']);
    expect(comboHints(fight, cardById('renegade-jackal'))).toEqual([]);
    playCard(fight, 0);
    expect(comboHints(fight, cardById('renegade-jackal'))).toEqual([{ name: 'Mob', effect: '+2' }]);
    playCard(fight, 0);
    expect(comboOn(fight, 'renegade-jackal', 'Mob')).toBe(true);
  });

  it('shows Web on any attack placed after a Spider, and the strike pays it', () => {
    const fight = fightWith(['lunar-spider', 'sqlmap']);
    playCard(fight, 0);
    expect(comboHints(fight, cardById('sqlmap'))).toEqual([{ name: 'Web', effect: '+1' }]);
    playCard(fight, 0);
    expect(comboOn(fight, 'sqlmap', 'Web')).toBe(true);
  });

  it('shows Pack hunt on a Bear once a Bear is placed this fight', () => {
    const fight = fightWith(['fancy-bear', 'cozy-bear']);
    expect(comboHints(fight, cardById('cozy-bear'))).toEqual([]);
    playCard(fight, 0);
    expect(comboHints(fight, cardById('cozy-bear'))).toEqual([{ name: 'Pack hunt', effect: '+4' }]);
    playCard(fight, 0);
    expect(comboOn(fight, 'cozy-bear', 'Pack hunt')).toBe(true);
  });

  it('shows Automation on an AI card once an AI card is placed, and its cost is 1 less', () => {
    const fight = fightWith(['claude-code', 'agent-swarm']);
    playCard(fight, 0);
    expect(comboHints(fight, cardById('agent-swarm'))).toEqual([{ name: 'Automation', effect: '-1 COST' }]);
  });

  it('shows Toolkit on the second Tool of a turn', () => {
    const fight = fightWith(['sqlmap', 'exploit-kit']);
    expect(comboHints(fight, cardById('exploit-kit'))).toEqual([]);
    playCard(fight, 0);
    expect(comboHints(fight, cardById('exploit-kit'))).toEqual([{ name: 'Toolkit', effect: 'DRAW 1' }]);
  });
});
