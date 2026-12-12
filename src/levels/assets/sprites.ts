// Loads sprite sheets and draws their frames. Owner: Tony.
import type { Asset } from './catalog';

export interface Sprite {
  readonly asset: Asset;
  readonly image: HTMLImageElement;
}

const SECOND = 1000;

export function loopTicks(asset: Asset): number {
  if (asset.holds?.length === asset.frames) return asset.holds.reduce((sum, hold) => sum + hold, 0);
  return asset.frames;
}

export function frameAt(asset: Asset, timeMs: number): number {
  if (asset.frames <= 1) return 0;
  const tick = Math.floor((timeMs * asset.fps) / SECOND);
  if (asset.holds?.length !== asset.frames) return tick % asset.frames;
  let left = tick % loopTicks(asset);
  for (const [frame, hold] of asset.holds.entries()) {
    left -= hold;
    if (left < 0) return frame;
  }
  return 0;
}

export function loadSprite(asset: Asset): Promise<Sprite> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ asset, image });
    image.onerror = () => reject(new Error(`The sheet of ${asset.id} did not load: ${asset.file}`));
    image.src = asset.url;
  });
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  frame: number,
  x: number,
  y: number,
  scale = 1,
  flip = false,
): void {
  const { frameW, frameH } = sprite.asset;
  const width = frameW * scale;
  const height = frameH * scale;
  ctx.imageSmoothingEnabled = false;
  if (!flip) {
    ctx.drawImage(sprite.image, frame * frameW, 0, frameW, frameH, x, y, width, height);
    return;
  }
  // A mirrored sprite is drawn inside its own frame, so its anchor stays where it is.
  ctx.save();
  ctx.translate(x + width, y);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite.image, frame * frameW, 0, frameW, frameH, 0, 0, width, height);
  ctx.restore();
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  timeMs: number,
  x: number,
  y: number,
  flip = false,
): void {
  const [anchorX = 0, anchorY = 0] = sprite.asset.anchor;
  drawFrame(ctx, sprite, frameAt(sprite.asset, timeMs), Math.round(x) - anchorX, Math.round(y) - anchorY, 1, flip);
}
