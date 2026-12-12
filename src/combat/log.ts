// One short sentence for each fight event, for the on-screen log and the screen reader log (DESIGN.md, D-33). Owner: Cameron (lead).
import type { FightEvent, Matchup } from './fight';

const MATCHUP_TEXT: Record<Matchup, string> = {
  weak: 'is a weak spot and deals double',
  resist: 'is resisted and deals half',
  normal: 'deals normal damage',
};

function hitText(event: Extract<FightEvent, { kind: 'hit' }>): string {
  const parts = [`${event.card.damage} ${event.card.damageType}`];
  for (const bonus of event.bonuses) parts.push(`+${bonus.amount} ${bonus.label}`);
  if (event.doubled) parts.push('doubled');
  if (event.matchup === 'weak') parts.push('x2 WEAK');
  if (event.matchup === 'resist') parts.push('halved RESIST');
  const blocked = event.blocked > 0 ? ` Shield blocks ${event.blocked}.` : '';
  return `${event.card.name}: ${parts.join(', ')} = ${event.total}.${blocked}`;
}

export function describe(event: FightEvent): string {
  switch (event.kind) {
    case 'played':
      return `You play ${event.card.name} for ${event.cost} Bandwidth.`;
    case 'hit':
      return hitText(event);
    case 'intel':
      return `Intel: ${event.damageType} ${MATCHUP_TEXT[event.matchup]}.`;
    case 'combo':
      return `Combo: ${event.name}.`;
    case 'cover':
      return `${event.source}: you lose ${event.amount} Cover.`;
    case 'shield':
      return `${event.source}: the enemy gains ${event.amount} shield.`;
    case 'cookies':
      return `${event.source}: +${event.amount} Cookies.`;
    case 'note':
      return event.text;
    case 'turn':
      return `Turn ${event.turn}. +${event.gained} Bandwidth, drew ${event.drew}.`;
    case 'won':
      return 'The defense is breached. You win.';
    case 'lost':
      return 'Your Cover is gone. You are caught.';
  }
}
