// Draws a biome that is drawn on the world map: its picture, then the sprites placed on it, the flat things first and the standing things back to front. Owner: Tony.
// The data is assets/<biome>/map.json. docs/LEVEL_ART.md explains it.
import { assetsOf, drawFrame, drawSprite, frameAt, loadSprite, loopTicks, type MapFile, type Sprite } from './assets';

export interface BiomeMap {
  readonly ready: boolean;
  draw(ctx: CanvasRenderingContext2D, timeMs: number): void;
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

const backToFront = (a: Placed, b: Placed): number =>
  Number(a.sprite.asset.kind === 'landmark') - Number(b.sprite.asset.kind === 'landmark') || a.y - b.y;

export function createBiomeMap(biome: string, file: MapFile): BiomeMap {
  const wanted = new Set([file.terrain, ...file.things.map((thing) => thing.asset)]);
  const known = new Set(assetsOf(biome).map((asset) => asset.id));
  for (const id of wanted) {
    if (!known.has(id)) console.warn(`map.json of ${biome} names the asset "${id}", but its manifest does not have it`);
  }
  let layers: { picture: Sprite; placed: readonly Placed[] } | null = null;

  Promise.all(
    assetsOf(biome)
      .filter((asset) => wanted.has(asset.id))
      .map(loadSprite),
  )
    .then((sprites) => {
      const loaded = new Map(sprites.map((sprite) => [sprite.asset.id, sprite] as const));
      const picture = loaded.get(file.terrain);
      if (!picture) return;
      const placed = file.things.flatMap((thing): Placed[] => {
        const sprite = loaded.get(thing.asset);
        const [x = 0, y = 0] = thing.at;
        return sprite ? [{ sprite, x, y, flip: thing.flip === true, phaseMs: phaseOf(sprite, x, y) }] : [];
      });
      layers = { picture, placed: [...placed].sort(backToFront) };
    })
    .catch((error: unknown) => console.warn(String(error)));

  return {
    get ready() {
      return layers !== null;
    },
    draw(ctx, timeMs) {
      if (!layers) return;
      const { picture, placed } = layers;
      const [left = 0, top = 0] = file.at;
      drawFrame(ctx, picture, frameAt(picture.asset, timeMs), left, top);
      for (const { sprite, x, y, flip, phaseMs } of placed) drawSprite(ctx, sprite, timeMs + phaseMs, x, y, flip);
    },
  };
}
