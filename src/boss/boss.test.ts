// Boss data checks. Owner: Tony.
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { BOSS } from './index';

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('boss.json', () => {
  it('gives the boss a kebab-case id and a name', () => {
    expect(BOSS.id).toMatch(KEBAB_CASE);
    expect(BOSS.name.trim()).not.toBe('');
  });

  it('puts the boss on the wine field, which the design tokens define', () => {
    const fields: Record<string, string> = tokens.colors.field;
    expect(BOSS.field).toBe('wine');
    expect(fields[`${BOSS.field}-dark`]).toBeDefined();
    expect(fields[`${BOSS.field}-light`]).toBeDefined();
  });

  it('puts the boss at a named place and hides its name until the player reaches it', () => {
    expect(BOSS.place.trim()).not.toBe('');
    expect(BOSS.nameHiddenUntilReached).toBe(true);
  });

  it('says in its name that a placeholder boss is a placeholder', () => {
    if (BOSS.placeholder) expect(BOSS.name).toContain('Placeholder');
  });
});
