// The pictures of the enemies in a fight. The files of ./enemy-art are baked from the sketches of Cameron (aqua) by ./enemy-art/bake.mjs. Owner: Cameron (lead).
import manifest from './enemy-art/manifest.json';

export interface EnemyArt {
  readonly id: string;
  readonly name: string;
  readonly stop: string;
  readonly size: number;
  readonly file: string;
}

export interface EnemyPicture {
  readonly art: EnemyArt;
  image: CanvasImageSource | null;
  flash: CanvasImageSource | null;
  shadow: CanvasImageSource | null;
}

// The shadow is the shape of the enemy in ink, grown on every side: a dark ring close to it and a paler one around that.
export const SHADOW_REACH = 5;
const SHADOW_RINGS = [
  { reach: SHADOW_REACH, alpha: 0.4 },
  { reach: 2, alpha: 0.9 },
] as const;

const URLS = import.meta.glob<string>('./enemy-art/*.png', { eager: true, import: 'default', query: '?url' });

export const ENEMY_ART: readonly EnemyArt[] = manifest.art;

export function artUrl(art: EnemyArt): string {
  const url = URLS[`./enemy-art/${art.file}`];
  if (!url) throw new Error(`The picture of ${art.id} is missing: ${art.file}`);
  return url;
}

// A fight names its enemy, or the stop on the map where it is. A stop has a pool, and each fight draws one enemy from it (docs/VENDORS.md).
export function artFor(id: string, random: () => number = Math.random): EnemyArt | undefined {
  const pool = ENEMY_ART.filter((art) => art.id === id || art.stop === id);
  return pool[Math.floor(random() * pool.length)];
}

function blank(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return ctx ? { canvas, ctx } : null;
}

function silhouette(image: HTMLImageElement, color: string, reach: number): HTMLCanvasElement | null {
  const made = blank(image.width + 2 * SHADOW_REACH, image.height + 2 * SHADOW_REACH);
  if (!made) return null;
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      if (dx * dx + dy * dy <= reach * reach + 1) made.ctx.drawImage(image, SHADOW_REACH + dx, SHADOW_REACH + dy);
    }
  }
  made.ctx.globalCompositeOperation = 'source-in';
  made.ctx.fillStyle = color;
  made.ctx.fillRect(0, 0, made.canvas.width, made.canvas.height);
  return made.canvas;
}

function shadowOf(image: HTMLImageElement, color: string): HTMLCanvasElement | null {
  const made = blank(image.width + 2 * SHADOW_REACH, image.height + 2 * SHADOW_REACH);
  if (!made) return null;
  for (const ring of SHADOW_RINGS) {
    const shape = silhouette(image, color, ring.reach);
    if (!shape) return null;
    made.ctx.globalAlpha = ring.alpha;
    made.ctx.drawImage(shape, 0, 0);
  }
  return made.canvas;
}

function flashOf(image: HTMLImageElement, color: string): HTMLCanvasElement | null {
  const shape = silhouette(image, color, 0);
  const made = blank(image.width, image.height);
  if (!shape || !made) return null;
  made.ctx.drawImage(shape, -SHADOW_REACH, -SHADOW_REACH);
  return made.canvas;
}

// The picture is empty until its file has loaded. Where there is no browser, as in a test, it stays empty.
export function loadEnemyPicture(art: EnemyArt, colors: { flash: string; shadow: string }): EnemyPicture {
  const picture: EnemyPicture = { art, image: null, flash: null, shadow: null };
  if (typeof Image === 'undefined') return picture;
  const image = new Image();
  image.onload = () => {
    picture.image = image;
    picture.flash = flashOf(image, colors.flash);
    picture.shadow = shadowOf(image, colors.shadow);
  };
  image.src = artUrl(art);
  return picture;
}
