// Level data checks against the run structure in DESIGN.md. Owner: Tony.
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import levelsFile from './levels.json';

const { levels, battlesPerLevel, miniBossBattle } = levelsFile;
const LEVEL_FIELDS = ['indigo', 'teal', 'moss', 'plum', 'rust'];
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('levels.json', () => {
  it('has four levels of five battles', () => {
    expect(levels.length).toBe(4);
    expect(battlesPerLevel).toBe(5);
    for (const level of levels) expect(level.battles.length, level.id).toBe(battlesPerLevel);
  });

  it('makes battle 5 of every level its only mini boss', () => {
    expect(miniBossBattle).toBe(5);
    for (const level of levels) {
      const kinds = level.battles.map((battle) => battle.kind);
      expect(kinds, level.id).toEqual(['battle', 'battle', 'battle', 'battle', 'mini-boss']);
    }
  });

  it('has unique kebab-case ids for every level and battle', () => {
    const ids = levels.flatMap((level) => [level.id, ...level.battles.map((battle) => battle.id)]);
    for (const id of ids) expect(id).toMatch(KEBAB_CASE);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives each level its own field from the level fields, never the wine of the boss', () => {
    const tokenFields: Record<string, string> = tokens.colors.field;
    const fields = levels.map((level) => level.field);
    expect(new Set(fields).size).toBe(fields.length);
    for (const level of levels) {
      expect(LEVEL_FIELDS, level.id).toContain(level.field);
      expect(tokenFields[`${level.field}-dark`], level.id).toBeDefined();
      expect(tokenFields[`${level.field}-light`], level.id).toBeDefined();
    }
  });

  it('gives each level its own biome and theme', () => {
    expect(new Set(levels.map((level) => level.biome)).size).toBe(levels.length);
    expect(new Set(levels.map((level) => level.theme)).size).toBe(levels.length);
  });

  it('says in every name of a placeholder level that it is a placeholder', () => {
    for (const level of levels.filter((entry) => entry.placeholder)) {
      for (const name of [level.name, ...level.battles.map((battle) => battle.name)]) {
        expect(name, level.id).toContain('Placeholder');
      }
    }
  });
});
