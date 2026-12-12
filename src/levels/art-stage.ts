// One biome's art placed in the game frame: ground, water, stamps, and every sprite with its name. Owner: Tony.
import tokens from '../../design/tokens.json';
import { drawText, GRID_H, GRID_W, lineHeight, type Screen, textWidth } from '../ui';
import { type AssetKind, assetsOf, drawFrame, drawSprite, frameAt, loadSprite, type Sprite } from './assets';
import levelsFile from './levels.json';

const SHORE_Y = 204;
const DEEP_Y = 300;
const ROWS = [78, 150];
const EDGE = 12;
const GAP = 10;
const WALK_STEP = 4;
const POST_STEP = 16;
const C = tokens.colors;
const FIELDS: Record<string, string> = C.field;
const pick = (i: number, j: number, count: number): number =>
  Math.abs(Math.imul(i * 7 + 3, 374761393) ^ Math.imul(j * 13 + 5, 668265263)) % count;
const named = (sprites: readonly Sprite[], word: string): Sprite | undefined =>
  sprites.find((sprite) => sprite.asset.id.includes(word));

export function createArtStage(biome: string): Screen {
  const level = levelsFile.levels.find((entry) => entry.biome === biome);
  const ground = (level && FIELDS[`${level.field}-dark`]) || C.surface;
  const sea = FIELDS['indigo-dark'] ?? C.ink;
  const loaded = new Map<string, Sprite>();
  const ofKind = (kind: AssetKind): Sprite[] =>
    assetsOf(biome, kind).flatMap((asset) => {
      const sprite = loaded.get(asset.id);
      return sprite ? [sprite] : [];
    });

  function tiles(ctx: CanvasRenderingContext2D, timeMs: number): void {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, GRID_W, SHORE_Y);
    ctx.fillStyle = sea;
    ctx.fillRect(0, SHORE_Y, GRID_W, GRID_H - SHORE_Y);
    const land = ofKind('ground-tile');
    const first = land[0];
    if (first) {
      const { frameW, frameH } = first.asset;
      for (let j = 0; j * frameH < SHORE_Y; j++) {
        for (let i = 0; i * frameW < GRID_W; i++) {
          const tile = land[pick(i, j, land.length)] ?? first;
          const cut = Math.min(frameH, SHORE_Y - j * frameH);
          ctx.drawImage(tile.image, 0, 0, frameW, cut, i * frameW, j * frameH, frameW, cut);
        }
      }
    }
    const water = ofKind('water-tile');
    const shallow = water[0];
    const deep = named(water, 'deep') ?? shallow;
    if (!shallow || !deep) return;
    for (let y = SHORE_Y; y < GRID_H; y += shallow.asset.frameH) {
      const tile = y >= DEEP_Y ? deep : shallow;
      for (let x = 0; x < GRID_W; x += tile.asset.frameW) drawFrame(ctx, tile, frameAt(tile.asset, timeMs), x, y);
    }
  }

  function stamps(ctx: CanvasRenderingContext2D, timeMs: number): void {
    const all = ofKind('stamp');
    const shore = named(all, 'shore');
    if (shore) {
      for (let x = 0; x < GRID_W; x += shore.asset.frameW)
        drawFrame(ctx, shore, frameAt(shore.asset, timeMs + x * 9), x, SHORE_Y - 2);
    }
    const plank = named(all, 'plank');
    const post = named(all, 'post');
    const walkY = (x: number): number => SHORE_Y + 50 + Math.round(Math.sin(x / 46) * 20);
    if (plank) {
      for (let x = 300; x <= 620; x += WALK_STEP) drawSprite(ctx, plank, timeMs, x, walkY(x));
      if (post) {
        for (let x = 300; x <= 620; x += POST_STEP) drawSprite(ctx, post, timeMs, x, walkY(x) + 7);
      }
    }
  }

  // Sprites stand in a row with their names under them. A new row starts when the frame is full.
  function row(
    ctx: CanvasRenderingContext2D,
    sprites: readonly Sprite[],
    baselines: readonly number[],
    timeMs: number,
  ): void {
    let x = EDGE;
    let line = 0;
    for (const sprite of sprites) {
      const label = sprite.asset.id.replace(`${biome}-`, '');
      const wide = Math.max(sprite.asset.frameW, textWidth(label, 'body')) + GAP;
      if (x + wide > GRID_W - EDGE && line < baselines.length - 1) {
        x = EDGE;
        line += 1;
      }
      const y = baselines[line] ?? 0;
      const anchorY = sprite.asset.anchor[1] ?? 0;
      const left = x + Math.round((wide - sprite.asset.frameW) / 2);
      drawFrame(
        ctx,
        sprite,
        frameAt(sprite.asset, timeMs),
        left,
        y - (sprite.asset.kind === 'landmark' ? anchorY : sprite.asset.frameH - 1),
      );
      drawText(ctx, label, x + wide / 2, y + 4, 'body', C.ink, 'center');
      drawText(ctx, label, x + wide / 2, y + 3, 'body', C.text, 'center');
      x += wide;
    }
  }

  for (const asset of assetsOf(biome)) {
    loadSprite(asset)
      .then((sprite) => loaded.set(asset.id, sprite))
      .catch((error: unknown) => console.warn(String(error)));
  }

  return {
    draw(ctx, timeMs) {
      tiles(ctx, timeMs);
      stamps(ctx, timeMs);
      row(ctx, ofKind('landmark'), ROWS, timeMs);
      const overlays = ofKind('overlay');
      row(
        ctx,
        overlays.filter((sprite) => sprite.asset.on !== 'water'),
        [SHORE_Y - lineHeight('body') - 8],
        timeMs,
      );
      row(
        ctx,
        overlays.filter((sprite) => sprite.asset.on === 'water'),
        [SHORE_Y + 30],
        timeMs,
      );
      const title = `${(level?.name ?? biome).toUpperCase()}: ART IN THE GAME FRAME`;
      drawText(ctx, title, EDGE, 7, 'label', C.ink);
      drawText(ctx, title, EDGE, 6, 'label', C['text-strong']);
    },
  };
}
