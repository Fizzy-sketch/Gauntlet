// 12 dp icons for the fight screen, drawn as pixel rows in one color (DESIGN.md, Stat readout). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';

export const ICON_SIZE = tokens.sprite.icon;

export type IconName = 'bandwidth' | 'damage' | 'cookie';

// biome-ignore format: pixel rows are laid out by hand
export const ICONS: Readonly<Record<IconName, readonly string[]>> = {
  bandwidth: [
    '.........##.',
    '.........##.',
    '.........##.',
    '......##.##.',
    '......##.##.',
    '......##.##.',
    '...##.##.##.',
    '...##.##.##.',
    '...##.##.##.',
    '##.##.##.##.',
    '##.##.##.##.',
    '##.##.##.##.',
  ],
  damage: [
    '.........###',
    '........####',
    '.......####.',
    '......####..',
    '.....####...',
    '#...####....',
    '##.####.....',
    '.#####......',
    '..###.......',
    '.#####......',
    '##..###.....',
    '#....##.....',
  ],
  cookie: [
    '...######...',
    '..########..',
    '.###..#####.',
    '.###..#####.',
    '#######..###',
    '#######..###',
    '###..#######',
    '###..#######',
    '.######..##.',
    '.######..##.',
    '..########..',
    '...######...',
  ],
};

export function drawIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, color: string): void {
  ctx.fillStyle = color;
  ICONS[name].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      if (row[dx] === '#') ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  });
}
