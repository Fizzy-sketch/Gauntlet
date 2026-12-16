// Draws a biome that is drawn on the world map: its picture, then the sprites placed on it, the flat things first and the standing things back to front, then its roamer, then the cover that the roamer walks behind. Owner: Tony.
// The data is assets/<biome>/map.json. docs/LEVEL_ART.md explains it.
import {
  assetsOf,
  drawFrame,
  drawSprite,
  frameAt,
  loadSprite,
  loopTicks,
  type MapFile,
  type RoamerFile,
  type Sprite,
} from './assets';
import { planRound, type Round, shownAt } from './roamer';

export interface BiomeMap {
  readonly ready: boolean;
  // glow, from 0 to 1, is how much the lit world boss building shows, when the map file has one.
  draw(ctx: CanvasRenderingContext2D, timeMs: number, glow?: number): void;
}

interface Placed {
  readonly sprite: Sprite;
  readonly x: number;
  readonly y: number;
  readonly flip: boolean;
  readonly phaseMs: number;
}

const SECOND = 1000;

// Two sprites side by side do not start their loop at the same moment, so a grove does not sway as one.
const phaseOf = (sprite: Sprite, x: number, y: number): number => {
  const step = Math.abs(Math.imul(x + 1, 73) ^ Math.imul(y + 1, 151)) % loopTicks(sprite.asset);
  return (step * SECOND) / sprite.asset.fps;
};

export const clipsOf = (roamer: RoamerFile): string[] => [
  roamer.walk,
  roamer.idle,
  roamer.turn,
  ...roamer.spots.flatMap((spot) => spot.acts),
];

const backToFront = (a: Placed, b: Placed): number =>
  Number(a.sprite.asset.kind === 'landmark') - Number(b.sprite.asset.kind === 'landmark') || a.y - b.y;

export function createBiomeMap(biome: string, file: MapFile): BiomeMap {
  const clips = file.roamer ? clipsOf(file.roamer) : [];
  const wanted = new Set([
    file.terrain,
    ...file.things.map((thing) => thing.asset),
    ...clips,
    file.cover ?? file.terrain,
    file.boss?.asset ?? file.terrain,
  ]);
  const assets = assetsOf(biome);
  const known = new Set(assets.map((asset) => asset.id));
  for (const id of wanted) {
    if (!known.has(id)) console.warn(`map.json of ${biome} names the asset "${id}", but its manifest does not have it`);
  }
  let layers: {
    picture: Sprite;
    placed: readonly Placed[];
    loaded: ReadonlyMap<string, Sprite>;
    round?: Round;
  } | null = null;

  Promise.all(assets.filter((asset) => wanted.has(asset.id)).map(loadSprite))
    .then((sprites) => {
      const loaded = new Map(sprites.map((sprite) => [sprite.asset.id, sprite] as const));
      const picture = loaded.get(file.terrain);
      if (!picture) return;
      const placed = file.things.flatMap((thing): Placed[] => {
        const sprite = loaded.get(thing.asset);
        const [x = 0, y = 0] = thing.at;
        return sprite ? [{ sprite, x, y, flip: thing.flip === true, phaseMs: phaseOf(sprite, x, y) }] : [];
      });
      const clipMs = (id: string): number => {
        const asset = loaded.get(id)?.asset;
        return asset ? (loopTicks(asset) * SECOND) / asset.fps : 0;
      };
      const round = file.roamer ? planRound(file.roamer, clipMs) : undefined;
      layers = { picture, placed: placed.sort(backToFront), loaded, round };
    })
    .catch((error: unknown) => console.warn(String(error)));

  return {
    get ready() {
      return layers !== null;
    },
    draw(ctx, timeMs, glow = 0) {
      if (!layers) return;
      const { picture, placed, loaded, round } = layers;
      const [left = 0, top = 0] = file.at;
      drawFrame(ctx, picture, frameAt(picture.asset, timeMs), left, top);
      for (const { sprite, x, y, flip, phaseMs } of placed) drawSprite(ctx, sprite, timeMs + phaseMs, x, y, flip);
      // The lit building is part of the picture, so the roamer and the cover stand in front of it.
      const lit = file.boss ? loaded.get(file.boss.asset) : undefined;
      if (lit && file.boss && glow > 0) {
        const [x = 0, y = 0] = file.boss.at;
        ctx.globalAlpha = Math.min(glow, 1);
        drawFrame(ctx, lit, 0, x, y);
        ctx.globalAlpha = 1;
      }
      const shown = round ? shownAt(round, timeMs) : undefined;
      const clip = shown ? loaded.get(shown.clip) : undefined;
      if (shown && clip) drawSprite(ctx, clip, shown.clipMs, shown.x, shown.y, shown.west);
      const cover = file.cover === undefined ? undefined : loaded.get(file.cover);
      if (cover) drawFrame(ctx, cover, frameAt(cover.asset, timeMs), left, top);
    },
  };
}
