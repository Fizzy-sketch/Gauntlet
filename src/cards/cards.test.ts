// Card data checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import rules from './card-rules.json';
import cardsFile from './cards.json';
import { TYPE_COLORS } from './palette';

const { cards } = cardsFile;
const idsOf = (list: readonly { id: string }[]) => new Set(list.map((x) => x.id));

const damageTypes = idsOf(rules.damageTypes);
const rarities = idsOf(rules.rarities);
const specialties = idsOf(rules.specialties);
const families = idsOf(rules.families);

interface CostException {
  id: string;
  cost: number;
  reason: string;
}

describe('cards.json', () => {
  it('has unique card ids', () => {
    expect(idsOf(cards).size).toBe(cards.length);
  });

  it('only uses damage types, rarities, specialties and families from card-rules.json', () => {
    for (const c of cards) {
      expect(damageTypes.has(c.damageType), `${c.id}: damageType ${c.damageType}`).toBe(true);
      expect(rarities.has(c.rarity), `${c.id}: rarity ${c.rarity}`).toBe(true);
      expect(specialties.has(c.specialty), `${c.id}: specialty ${c.specialty}`).toBe(true);
      expect(families.has(c.family), `${c.id}: family ${c.family}`).toBe(true);
    }
  });

  it('has sensible cost, damage and turns', () => {
    for (const c of cards) {
      expect(Number.isInteger(c.cost) && c.cost >= 0, `${c.id}: cost`).toBe(true);
      expect(Number.isInteger(c.damage) && c.damage > 0, `${c.id}: damage`).toBe(true);
      expect(Number.isInteger(c.turns) && c.turns >= 1, `${c.id}: turns`).toBe(true);
    }
  });

  it('has at least two cards in every family with a combo, so each combo can trigger', () => {
    for (const f of rules.families) {
      if (!f.combo) continue;
      const count = cards.filter((c) => c.family === f.id).length;
      expect(count, `${f.id} has ${count} card(s)`).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps rarity true to life: tools are Commodity, big nation-state families are Advanced or higher', () => {
    const rank = new Map(rules.rarities.map((r) => [r.id, r.order]));
    const advanced = rank.get('advanced') ?? 0;
    for (const c of cards) {
      if (c.kind === 'tool') expect(c.rarity, c.id).toBe('commodity');
      if (['BEAR', 'PANDA', 'CHOLLIMA'].includes(c.family)) {
        expect(rank.get(c.rarity) ?? 0, `${c.id} is ${c.rarity}`).toBeGreaterThanOrEqual(advanced);
      }
    }
  });

  it('states the same damage and turns in the text of a card that lasts more than one turn', () => {
    for (const c of cards) {
      if (c.turns <= 1) continue;
      expect(c.ability.text, c.id).toContain(`${c.damage} damage`);
      expect(c.ability.text, c.id).toMatch(new RegExp(`${c.turns} turns|again next turn`));
    }
  });

  it('uses no semicolon in card text, because the pixel font has none', () => {
    for (const c of cards) expect(`${c.flavor} ${c.ability.text}`, c.id).not.toContain(';');
  });

  it('has a chip color for every damage type', () => {
    for (const type of damageTypes) expect(Object.keys(TYPE_COLORS), type).toContain(type);
  });

  it('prices every card by its tier and how hard it hits', () => {
    const exceptions: readonly CostException[] = rules.costBands.exceptions;
    const bands = new Map<string, { low: number; high: number; heavyFrom: number }>([
      ['commodity', rules.costBands.commodity],
      ['opportunistic', rules.costBands.opportunistic],
      ['targeted', rules.costBands.targeted],
      ['advanced', rules.costBands.advanced],
      ['persistent', rules.costBands.persistent],
      ['zero-day', rules.costBands['zero-day']],
    ]);
    for (const c of cards) {
      const band = bands.get(c.rarity);
      if (!band) throw new Error(`No cost band for ${c.rarity}`);
      const held = exceptions.find((entry) => entry.id === c.id);
      const heavy = c.damage * c.turns >= band.heavyFrom;
      expect(c.cost, `${c.id}: ${c.damage * c.turns} total damage`).toBe(held?.cost ?? (heavy ? band.high : band.low));
    }
    for (const entry of exceptions) expect(entry.reason.length, entry.id).toBeGreaterThan(20);
  });

  it('never lets a cheap card hit like a dear one', () => {
    const caps: Record<string, number> = rules.costBands.maxDamageByCost;
    const exceptions: readonly CostException[] = rules.costBands.exceptions;
    const held = new Set(exceptions.map((entry) => entry.id));
    for (const c of cards) {
      if (held.has(c.id)) continue;
      const cap = caps[`${c.cost}`];
      expect(cap, `${c.id}: no damage ceiling for cost ${c.cost}`).toBeDefined();
      expect(c.damage * c.turns, `${c.id} at cost ${c.cost}`).toBeLessThanOrEqual(cap ?? 0);
    }
  });

  it('starts every player with twenty basic cards that cover every damage type', () => {
    const byId = new Map(cards.map((c) => [c.id, c]));
    const deck = rules.starterDeckProposal.cards.flatMap((entry) => Array<string>(entry.count).fill(entry.id));
    expect(deck.length).toBe(20);
    const types = new Set<string>();
    for (const id of deck) {
      const card = byId.get(id);
      expect(['commodity', 'opportunistic'], id).toContain(card?.rarity);
      if (card) types.add(card.damageType);
    }
    expect(types).toEqual(damageTypes);
  });
});
