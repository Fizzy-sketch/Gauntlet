// The trophy for beating the world boss: a card of Hsiawen Hull, outside the 54 cards of the set. Owner: Cameron (aqua).
// It is never sold, pulled or played, so it is not in cards.json.
import type { Card, Rarity } from './card-art';
import { P } from './palette';

export const TROPHY: Card = {
  id: 'hsiawen-hull',
  name: 'HSIAWEN HULL',
  aka: ['SOC COMMANDER'],
  kind: 'adversary',
  family: 'BOSS',
  rarity: 'trophy',
  specialty: 'bruiser',
  damageType: 'stealth',
  cost: 0,
  damage: 0,
  turns: 1,
  ability: {
    id: 'trophy',
    name: 'Beat the SOC',
    text: 'You got past the commander of the CCC Security Center. This card is yours to keep.',
  },
  flavor: 'He looked normal until you hurt him. At one third of his health, the machine was all that was left.',
  sources: [],
};

export const TROPHY_RARITY: Rarity = {
  id: 'trophy',
  name: 'Trophy',
  color: P.gold,
  light: P.lemon,
  dark: P.amber,
  order: 7,
  meaning: 'Only for beating the world boss.',
};
