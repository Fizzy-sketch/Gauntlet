// The pictures of the enemies in a fight. The files of ./enemy-art are baked from the sketches of Cameron (aqua) by ./enemy-art/bake.mjs. Owner: Cameron (lead).
import manifest from './enemy-art/manifest.json';
import { type Defeat, isDefeat } from './enemy-defeat';
import { isMotion, type Motion } from './enemy-motion';

export interface EnemyArt {
  readonly id: string;
  readonly name: string;
  readonly stop: string;
  readonly size: number;
  readonly file: string;
  readonly motion: Motion;
  readonly defeat: Defeat;
}

export interface EnemyPicture {
  readonly art: EnemyArt;
  image: CanvasImageSource | null;
  flash: CanvasImageSource | null;
  trail: CanvasImageSource | null;
  shadow: CanvasImageSource | null;
}

// The shadow is the shape of the enemy, grown on every side: a dark ring close to it and a paler one around that. Its color is the mean color of the picture, made much darker, so a picture that is drawn again brings its own shadow.
export const SHADOW_REACH = 2;
const SHADOW_RINGS = [
  { reach: SHADOW_REACH, alpha: 0.35 },
  { reach: 1, alpha: 0.85 },
] as const;

const URLS = import.meta.glob<string>('./enemy-art/*.png', { eager: true, import: 'default', query: '?url' });

export const ENEMY_ART: readonly EnemyArt[] = manifest.art.map((art) => {
  if (!isMotion(art.motion)) throw new Error(`The motion of ${art.id} is not known: ${art.motion}`);
  if (!isDefeat(art.defeat)) throw new Error(`The defeat of ${art.id} is not known: ${art.defeat}`);
  return { ...art, motion: art.motion, defeat: art.defeat };
});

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

const SHADOW_SHADE = 0.35;
const SOLID = 128;

// data is the pixels of a picture as red, green, blue and alpha bytes. A picture with no solid pixel has no color.
export function shadowColor(data: ArrayLike<number>): string | null {
  const sum = [0, 0, 0];
  let solid = 0;
  for (let at = 0; at + 3 < data.length; at += 4) {
    if ((data[at + 3] ?? 0) < SOLID) continue;
    for (let part = 0; part < 3; part += 1) sum[part] = (sum[part] ?? 0) + (data[at + part] ?? 0);
    solid += 1;
  }
  if (solid === 0) return null;
  const hex = sum.map((part) =>
    Math.round((part / solid) * SHADOW_SHADE)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${hex.join('')}`;
}

function pixelsOf(image: HTMLImageElement): ArrayLike<number> {
  const made = blank(image.width, image.height);
  if (!made) return [];
  made.ctx.drawImage(image, 0, 0);
  return made.ctx.getImageData(0, 0, image.width, image.height).data;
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
export function loadEnemyPicture(
  art: EnemyArt,
  colors: { flash: string; shadow: string; trail: string },
): EnemyPicture {
  const picture: EnemyPicture = { art, image: null, flash: null, trail: null, shadow: null };
  if (typeof Image === 'undefined') return picture;
  const image = new Image();
  image.onload = () => {
    picture.image = image;
    picture.flash = flashOf(image, colors.flash);
    picture.trail = flashOf(image, colors.trail);
    picture.shadow = shadowOf(image, shadowColor(pixelsOf(image)) ?? colors.shadow);
  };
  image.src = artUrl(art);
  return picture;
}

// The animations of an enemy, from the sheets of Cameron (aqua) in ./enemy-art/anim: the frames in one row, each as wide as the enemy. The idle stays a motion of the code.
export const ANIMS = ['attack', 'hit', 'defeat'] as const;
export type Anim = (typeof ANIMS)[number];
export const ANIM_TIMING: Record<Anim, { frameMs: number }> = {
  attack: { frameMs: 70 },
  hit: { frameMs: 60 },
  defeat: { frameMs: 90 },
};

const SHEET_URLS = import.meta.glob<string>('./enemy-art/anim/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

export type EnemySheets = Partial<Record<Anim, HTMLImageElement>>;

// A sheet is missing until its file has loaded. Where there is no browser, as in a test, there is none.
export function loadEnemySheets(art: EnemyArt): EnemySheets {
  const sheets: EnemySheets = {};
  if (typeof Image === 'undefined') return sheets;
  for (const anim of ANIMS) {
    const url = SHEET_URLS[`./enemy-art/anim/${art.id}-${anim}.png`];
    if (!url) continue;
    const image = new Image();
    image.onload = () => {
      sheets[anim] = image;
    };
    image.src = url;
  }
  return sheets;
}

// The frame of an animation that began ms ago, or null before it began, after it ended, or while its sheet has not loaded. A finished defeat holds its last frame, which is empty.
export function animFrame(
  sheets: EnemySheets,
  anim: Anim,
  size: number,
  ms: number,
): { image: HTMLImageElement; sx: number } | null {
  const image = sheets[anim];
  if (!image || ms < 0) return null;
  const frames = Math.round(image.naturalWidth / size);
  if (frames < 1 || (anim !== 'defeat' && ms >= frames * ANIM_TIMING[anim].frameMs)) return null;
  return { image, sx: Math.min(frames - 1, Math.floor(ms / ANIM_TIMING[anim].frameMs)) * size };
}
