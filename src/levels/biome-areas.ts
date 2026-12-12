// Where the ground, the deck and the water of a drawn biome are on the world map, read from its area picture. No drawing here. Owner: Tony.
export type Area = 'ground' | 'shallow' | 'deep' | 'deck';

export interface AreaColors {
  readonly ground: string;
  readonly shallow: string;
  readonly deep: string;
  readonly deck: string;
}

export interface AreaPicture {
  readonly width: number;
  readonly height: number;
  readonly rgba: ArrayLike<number>;
}

export interface Areas {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  at(x: number, y: number): Area | null;
}

export const isWater = (area: Area | null): boolean => area === 'shallow' || area === 'deep';

const OPAQUE = 255;
const AREAS: readonly Area[] = ['ground', 'shallow', 'deep', 'deck'];
const colorOf = (hex: string): number => Number.parseInt(hex.slice(1), 16);

export function readAreas(colors: AreaColors, picture: AreaPicture, at: readonly number[]): Areas {
  const names = new Map<number, Area>(AREAS.map((area) => [colorOf(colors[area]), area] as const));
  const cells: (Area | null)[] = [];
  for (let i = 0; i < picture.rgba.length; i += 4) {
    const red = picture.rgba[i] ?? 0;
    const green = picture.rgba[i + 1] ?? 0;
    const blue = picture.rgba[i + 2] ?? 0;
    cells.push(picture.rgba[i + 3] === OPAQUE ? (names.get((red << 16) | (green << 8) | blue) ?? null) : null);
  }
  const [left = 0, top = 0] = at;
  return {
    x: left,
    y: top,
    width: picture.width,
    height: picture.height,
    at(x, y) {
      const i = Math.round(x) - left;
      const j = Math.round(y) - top;
      if (i < 0 || j < 0 || i >= picture.width || j >= picture.height) return null;
      return cells[j * picture.width + i] ?? null;
    },
  };
}
