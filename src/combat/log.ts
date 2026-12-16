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
      return event.status
        ? `You place ${event.card.name} for ${event.cost} Bandwidth. It acts now.`
        : `You queue ${event.card.name} for ${event.cost} Bandwidth.`;
    case 'returned':
      return `You take ${event.card.name} back.`;
    case 'hit':
      return hitText(event);
    case 'intel':
      return `Intel: ${event.damageType} ${MATCHUP_TEXT[event.matchup]}.`;
    case 'combo':
      return `Combo: ${event.name}.`;
    case 'cover':
      return `${event.source}: ${event.amount} seconds less each turn.`;
    case 'shield':
      return `${event.source}: the enemy gains ${event.amount} shield.`;
    case 'throttle':
      return `${event.source}: ${event.amount} less Bandwidth next turn.`;
    case 'lock':
      return event.damageType
        ? `${event.source}: you cannot play ${event.damageType} cards next turn.`
        : `${event.source}: nothing hit it this turn, so no type is locked.`;
    case 'heal':
      return `${event.source}: the enemy gets ${event.amount} HP back.`;
    case 'decoy':
      return `${event.source}: a decoy takes your next attack card.`;
    case 'decoyed':
      return `The decoy takes ${event.card.name}. It deals no damage.`;
    case 'cookies':
      return `${event.source}: +${event.amount} Cookies.`;
    case 'note':
      return event.text;
    case 'turn':
      return `Turn ${event.turn}. +${event.gained} Bandwidth, drew ${event.drew}.`;
    case 'wave':
      return `${event.fallen} is down. Wave ${event.wave}: ${event.enemy.name}. ${event.cover} seconds back.`;
    case 'won':
      return 'The defense is breached. You win.';
    case 'lost':
      return event.outOfCards
        ? 'No card is left to play. The defense holds.'
        : 'No time is left in a turn. You are caught.';
  }
}

const BRIEF_MATCHUP: Record<Matchup, string> = { weak: ' WEAK', resist: ' RESIST', normal: '' };

// A few words for a toast. An event that the screen already shows in a different way gives an empty text.
export function brief(event: FightEvent): string {
  switch (event.kind) {
    case 'hit': {
      const blocked = event.blocked > 0 ? ` (${event.blocked} blocked)` : '';
      return `${event.card.name} -${event.total}${BRIEF_MATCHUP[event.matchup]}${blocked}`;
    }
    case 'intel':
      return `${event.damageType.toUpperCase()}:${BRIEF_MATCHUP[event.matchup] || ' normal'}`;
    case 'combo':
      return `Combo: ${event.name}`;
    case 'cover':
      return `${event.source} -${event.amount}s`;
    case 'shield':
      return `${event.source} +${event.amount} shield`;
    case 'throttle':
      return `${event.source} -${event.amount} Bandwidth`;
    case 'lock':
      return event.damageType
        ? `${event.source} locks ${event.damageType.toUpperCase()}`
        : `${event.source} locks nothing`;
    case 'heal':
      return `${event.source} +${event.amount} HP`;
    case 'decoy':
      return `${event.source}: decoy up`;
    case 'decoyed':
      return `Decoy takes ${event.card.name}`;
    case 'cookies':
      return `${event.source} +${event.amount} Cookies`;
    case 'note':
      return event.text;
    case 'wave':
      return `Wave ${event.wave}: ${event.enemy.name}`;
    default:
      return '';
  }
}
