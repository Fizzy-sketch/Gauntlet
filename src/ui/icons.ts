// 12 dp icons for the fight screen, drawn as pixel rows in one color (DESIGN.md, Stat readout). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';

export const ICON_SIZE = tokens.sprite.icon;

export type CoverIcon = 'cover-0' | 'cover-1' | 'cover-2' | 'cover-3';
export type IconName = 'bandwidth' | 'damage' | 'cookie' | 'detect' | 'shield' | CoverIcon;

const COVER_STAGES: readonly CoverIcon[] = ['cover-0', 'cover-1', 'cover-2', 'cover-3'];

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
  detect: [
    '............',
    '............',
    '...######...',
    '.##..##..##.',
    '##..#.##..##',
    '#...####...#',
    '#...####...#',
    '##..####..##',
    '.##..##..##.',
    '...######...',
    '............',
    '............',
  ],
  shield: [
    '.##########.',
    '############',
    '##........##',
    '##.######.##',
    '##.######.##',
    '##.######.##',
    '##..####..##',
    '.##..##..##.',
    '..##....##..',
    '...##..##...',
    '....####....',
    '.....##.....',
  ],
  'cover-0': [
    '############',
    '############',
    '.##......##.',
    '.##......##.',
    '..##....##..',
    '...##..##...',
    '...##..##...',
    '..########..',
    '.##########.',
    '.##########.',
    '############',
    '############',
  ],
  'cover-1': [
    '############',
    '############',
    '.##......##.',
    '.##......##.',
    '..########..',
    '...######...',
    '...######...',
    '..##....##..',
    '.##########.',
    '.##########.',
    '############',
    '############',
  ],
  'cover-2': [
    '############',
    '############',
    '.##......##.',
    '.##########.',
    '..########..',
    '...######...',
    '...######...',
    '..##....##..',
    '.##......##.',
    '.##########.',
    '############',
    '############',
  ],
  'cover-3': [
    '############',
    '############',
    '.##########.',
    '.##########.',
    '..########..',
    '...##..##...',
    '...##..##...',
    '..##....##..',
    '.##......##.',
    '.##......##.',
    '############',
    '############',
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

// Cover is a timer: the hourglass has all its sand on top at full Cover and all of it at the bottom at 0.
export function coverIcon(cover: number, most: number): CoverIcon {
  const stage = cover <= 0 ? 0 : Math.min(3, Math.ceil((cover / most) * 3));
  return COVER_STAGES[stage] ?? 'cover-0';
}
