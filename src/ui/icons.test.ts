import { describe, expect, it } from 'vitest';
import { coverIcon, ICON_SIZE, ICONS } from './icons';

const filled = (rows: readonly string[]) => rows.join('').split('#').length - 1;

describe('icons', () => {
  it('are all square at the icon size and use only filled and empty pixels', () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      expect(rows, name).toHaveLength(ICON_SIZE);
      for (const row of rows) expect(row, name).toMatch(new RegExp(`^[#.]{${ICON_SIZE}}$`));
    }
  });
});

describe('the Cover hourglass', () => {
  it('is full on top at full Cover and full at the bottom at 0', () => {
    expect(coverIcon(30, 30)).toBe('cover-3');
    expect(coverIcon(0, 30)).toBe('cover-0');
    expect(filled(ICONS['cover-3'].slice(0, 6))).toBeGreaterThan(filled(ICONS['cover-3'].slice(6)));
    expect(filled(ICONS['cover-0'].slice(6))).toBeGreaterThan(filled(ICONS['cover-0'].slice(0, 6)));
  });

  it('moves the sand down one step for each third of the Cover that is lost', () => {
    expect([30, 21, 20, 11, 10, 1].map((cover) => coverIcon(cover, 30))).toEqual([
      'cover-3',
      'cover-3',
      'cover-2',
      'cover-2',
      'cover-1',
      'cover-1',
    ]);
  });

  it('never shows an empty top while any Cover is left', () => {
    expect(coverIcon(1, 30)).not.toBe('cover-0');
  });
});
