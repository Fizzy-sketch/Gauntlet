import { describe, expect, it } from 'vitest';
import { ICON_SIZE, ICONS } from './icons';

describe('icons', () => {
  it('are all square at the icon size and use only filled and empty pixels', () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      expect(rows, name).toHaveLength(ICON_SIZE);
      for (const row of rows) expect(row, name).toMatch(new RegExp(`^[#.]{${ICON_SIZE}}$`));
    }
  });
});
