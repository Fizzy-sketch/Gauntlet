import { describe, expect, it } from 'vitest';
import { ICON_SIZE, ICONS, sandIcon } from './icons';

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
    expect(sandIcon(30, 30)).toBe('sand-3');
    expect(sandIcon(0, 30)).toBe('sand-0');
    expect(filled(ICONS['sand-3'].slice(0, 6))).toBeGreaterThan(filled(ICONS['sand-3'].slice(6)));
    expect(filled(ICONS['sand-0'].slice(6))).toBeGreaterThan(filled(ICONS['sand-0'].slice(0, 6)));
  });

  it('moves the sand down one step for each third of the Cover that is lost', () => {
    expect([30, 21, 20, 11, 10, 1].map((cover) => sandIcon(cover, 30))).toEqual([
      'sand-3',
      'sand-3',
      'sand-2',
      'sand-2',
      'sand-1',
      'sand-1',
    ]);
  });

  it('keeps every grain of sand inside the glass, clear of the frame', () => {
    for (const stage of ['sand-0', 'sand-1', 'sand-2', 'sand-3'] as const) {
      ICONS[stage].forEach((row, y) => {
        [...row].forEach((pixel, x) => {
          if (pixel === '#') expect(ICONS.hourglass[y]?.[x], `${stage} at ${x},${y}`).toBe('.');
        });
      });
    }
  });

  it('never shows an empty top while any Cover is left', () => {
    expect(sandIcon(1, 30)).not.toBe('sand-0');
  });

  it('shows all the sand at the bottom for the last seconds, when it is given them', () => {
    expect(sandIcon(5.1, 45, 5)).toBe('sand-1');
    expect(sandIcon(5, 45, 5)).toBe('sand-0');
    expect(sandIcon(0.2, 45, 5)).toBe('sand-0');
    expect(sandIcon(45, 45, 5)).toBe('sand-3');
  });
});
