// The picture behind a fight, one for each stop of a level (docs/LEVEL_ART.md). A stop with no picture yet gets the plain field of src/ui. Owner: Tony.
import tokens from '../../design/tokens.json';
import { type BattleOptions, fillRect, type Rect } from '../ui';
import type { Stop } from './run';

export type Backdrop = NonNullable<BattleOptions['backdrop']>;

const C = tokens.colors;
const F = C.field;
const FRAME_MS = 125;
const HORIZON = 70;

function noise(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// How bright the orb is in each frame of its loop: low and still, then a flare that dies away.
const FLARE = [0.3, 0.3, 0.3, 0.3, 0.3, 0.35, 0.5, 0.8, 1, 0.9, 0.7, 0.55, 0.45, 0.38, 0.33, 0.3];
const ORB_R = 13;
const RIM_LIGHT = [F['teal-dark'], F['teal-light'], C.energy.base, C.energy.light];

function tealOf(light: number): string | undefined {
  if (light > 0.75) return C.energy.base;
  if (light > 0.45) return F['teal-light'];
  if (light > 0.22) return F['teal-dark'];
  return undefined;
}

// Battle 3 of Null Route Wastes: the big crater east of the pit. The player is down in the bowl of the crater, so its
// wall goes up on all sides and the pit itself is out of view. The orb shows above the low west side of the rim, and
// the wastes show beyond the rim: the overpass and the moat to the south (left), the scarp and the honeypot to the
// north (right). All that is loose goes to the orb.
function wastesCrater(ctx: CanvasRenderingContext2D, area: Rect, timeMs: number): void {
  const frame = Math.floor(timeMs / FRAME_MS);
  const flare = FLARE[frame % FLARE.length] ?? 0.3;
  const orb = { x: area.x + 150, y: 27 };
  const right = area.x + area.w;
  const put = (x: number, y: number, w: number, h: number, color: string) =>
    fillRect(ctx, { x: Math.round(x), y: Math.round(y), w, h }, color);
  // The rim of the crater: low on the side of the pit, high at the two sides of the screen.
  const rimAt = (x: number) => Math.round(50 - 27 * Math.min(1, Math.abs(x - orb.x) / (area.w * 0.52)) ** 1.6);
  const glow = (x: number, y: number) => (flare * 1.4) / (1 + Math.hypot(x - orb.x, (y - orb.y) * 1.5) / 60);

  // The sky: dark above, pale low down, and paler around the orb when it flares.
  fillRect(ctx, { ...area, h: HORIZON }, F['indigo-dark']);
  fillRect(ctx, { ...area, y: 14, h: HORIZON - 14 }, F['indigo-light']);
  // Haze in three bands. It goes to the orb from the two sides, and it does not come back.
  for (let band = 0; band < 3; band += 1) {
    for (let i = 0; i < 26; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const reach = 40 + ((noise(i, band) * 300 + (300 - ((frame * (1 + band)) % 300))) % 300);
      const x = orb.x + side * reach;
      const y = 4 + band * 6 + Math.round(noise(i, band + 4) * 4) + Math.round((reach / 300) * 3);
      if (x < area.x || x >= right - 8) continue;
      put(x, y, 4 + Math.round((reach / 300) * 10), 1, band === 0 ? C.surface : C.line);
    }
  }

  // Far away to the south: the moat, and the overpass with its broken end and one lamp.
  put(area.x, 37, 118, 2, C.shield.deep);
  for (let x = area.x; x < area.x + 118; x += 9) put(x + ((frame >> 1) % 9), 37, 3, 1, C.shield.base);
  put(area.x, 30, 96, 2, C.ink);
  put(area.x, 29, 96, 1, C.line);
  for (let x = area.x + 10; x < area.x + 96; x += 22) put(x, 32, 2, 6, C.ink);
  put(area.x + 99, 32, 6, 2, C.ink);
  put(area.x + 108, 35, 4, 2, C.ink);
  put(area.x + 60, 23, 1, 6, C.ink);
  put(area.x + 60, 23, 3, 1, C.ink);
  if (frame % 11 > 2) put(area.x + 62, 24, 1, 1, C.warning.light);
  // Far away to the north: the scarp with the shelf on it, the honeypot with its lights on, and the glow of the magma.
  const scarp = area.x + 262;
  put(scarp, 22, right - scarp, 1, C.line);
  put(scarp, 23, right - scarp, 9, C.surface);
  for (let x = scarp + 4; x < right; x += 13) put(x, 24 + Math.round(noise(x, 2) * 2), 1, 7, C.ink);
  put(scarp + 96, 15, 12, 7, C.ink);
  put(scarp + 98, 17, 2, 2, C.currency.base);
  put(scarp + 103, 17, 2, 2, C.currency.base);
  put(scarp + 101, 20, 2, 2, frame % 23 === 0 ? C.ink : C.currency.light);
  for (let x = scarp + 150; x < right; x += 3) {
    put(x, 21, 3, 1, (x + frame) % 7 < 4 ? C.warning.deep : C.warning.base);
    if (noise(x, frame >> 2) > 0.93) put(x, 19 - ((frame + x) % 5), 1, 1, C.warning.light);
  }

  // The orb, above the low side of the rim. A whole dark ball that you see by the light at its rim.
  for (let dy = -ORB_R - 3; dy <= ORB_R + 3; dy += 1) {
    for (let dx = -ORB_R - 3; dx <= ORB_R + 3; dx += 1) {
      const far = Math.hypot(dx, dy);
      if (far > ORB_R + 3) continue;
      const turn = (Math.atan2(dy, dx) / (Math.PI * 2) + 1.25 - (frame % 16) / 16) % 1;
      let color: string = C.ink;
      if (far > ORB_R) {
        if (flare < 0.45 || (dx + dy + frame) % 2 !== 0 || far > ORB_R + 1 + flare * 2) continue;
        color = F['teal-dark'];
      } else if (far > ORB_R - 1.5) {
        const step = turn < 0.12 ? 3 : turn < 0.3 ? 2 : flare > 0.6 ? 1 : 0;
        color = RIM_LIGHT[step] ?? F['teal-dark'];
      } else if ((dy + 40) % 6 === (frame >> 1) % 6 && Math.abs(dx) < ORB_R - 4) {
        color = F['indigo-dark'];
      }
      put(orb.x + dx, orb.y + dy, 1, 1, color);
    }
  }
  // The pull in the air: short runs of dust go straight to the orb.
  for (let ray = 0; ray < 30; ray += 1) {
    const angle = Math.PI + (ray / 30) * Math.PI + (noise(ray, 5) - 0.5) * 0.3;
    const reach = 50 + noise(ray, 6) * 240;
    const along = 1 - ((frame * 0.07 + noise(ray, 7)) % 1);
    const r = ORB_R + 4 + along * reach;
    const x = orb.x + Math.cos(angle) * r * 1.6;
    const y = orb.y + Math.sin(angle) * r * 0.5;
    if (x < area.x || x >= right - 2 || y < 1) continue;
    put(x, y, along < 0.35 ? 3 : 2, 1, along < 0.35 ? F['teal-light'] : F['teal-dark']);
  }

  // The wall of the crater, from its rim down to the floor. The light of the orb is on the rim.
  for (let x = area.x; x < right; x += 2) {
    const rim = rimAt(x);
    put(x, rim, 2, HORIZON - rim, C.surface);
    put(x, rim, 2, 1, tealOf(glow(x, rim)) ?? C.line);
    put(x, rim + 1, 2, 2, C['surface-raised']);
    for (let bed = 1; bed < 6; bed += 1) {
      const y = rim + 2 + bed * 5 + Math.round(noise(x >> 4, bed) * 2);
      if (y < HORIZON - 1 && noise(x >> 3, bed + 9) > 0.3) put(x, y, 2, 1, C.ink);
    }
    if (noise(x, 31) > 0.55) put(x, HORIZON - 3 - Math.round(noise(x, 32) * 5), 2, 3, F['moss-dark']);
  }
  // What stands on the rim, as dark shapes against the sky. Each leans to the orb.
  const lit = (x: number) => (glow(x, rimAt(x)) > 0.4 ? F['teal-light'] : C.ink);
  const leanOf = (x: number) => (x < orb.x ? 1 : -1);
  const dishX = area.x + 46;
  put(dishX, rimAt(dishX) - 7, 1, 7, C.ink);
  put(dishX - 3 + leanOf(dishX), rimAt(dishX) - 10, 8, 2, C.ink);
  put(dishX - 2 + leanOf(dishX) * 2, rimAt(dishX) - 12, 6, 2, C.ink);
  put(dishX + 4, rimAt(dishX) - 11, 1, 3, lit(dishX));
  for (const at of [258, 318, 500, 528]) {
    const x = area.x + at;
    const foot = rimAt(x);
    const lean = leanOf(x);
    put(x, foot - 5, 5, 5, C.ink);
    put(x + lean, foot - 10, 5, 5, C.ink);
    put(x + lean * 2, foot - 13, 5, 3, C.ink);
    put(lean > 0 ? x + 6 : x - 3, foot - 12, 1, 9, lit(x));
    if (noise(at, 9) > 0.4 && frame % 13 > 3) put(x + lean + 2, foot - 8, 1, 1, C.energy.base);
  }
  const treeX = area.x + 392;
  for (let i = 0; i < 12; i += 1) put(treeX - Math.round((i * i) / 16), rimAt(treeX) - i, 2, 1, C.ink);
  put(treeX - 13, rimAt(treeX) - 11, 6, 1, C.ink);
  put(treeX - 9, rimAt(treeX) - 7, 5, 1, C.ink);
  const carX = area.x + 452;
  for (let i = 0; i < 12; i += 1) put(carX + i, rimAt(carX) - 6 + Math.round(i / 3), 1, 4, C.ink);
  put(carX + 3, rimAt(carX) - 8, 5, 2, C.ink);
  put(carX + 2, rimAt(carX) - 5, 2, 1, C.damage.deep);

  // The floor of the crater.
  fillRect(ctx, { ...area, y: HORIZON, h: area.h - HORIZON }, F['moss-dark']);
  fillRect(ctx, { ...area, y: HORIZON, h: 2 }, C.ink);
  for (let i = 0; i < 150; i += 1) {
    const depth = noise(i, 11);
    const y = HORIZON + 4 + Math.round(depth * depth * (area.h - HORIZON - 8));
    put(
      area.x + noise(i, 12) * area.w,
      y,
      3 + Math.round(depth * 14),
      1 + Math.round(depth * 2),
      noise(i, 13) > 0.5 ? C.surface : F['moss-light'],
    );
  }
  // Two cables on the floor go to the foot of the wall under the orb. A pulse of light goes along each one.
  for (const from of [area.x + 20, right - 150]) {
    for (let step = 0; step < 240; step += 1) {
      const t = step / 240;
      const x = from + (orb.x - from) * t * t;
      const y = area.h - 150 - (area.h - 150 - HORIZON - 2) * t;
      put(x, y, 3, 2, C.ink);
      if ((step + frame * 4) % 80 < 3) put(x, y, 2, 1, F['teal-light']);
    }
  }
  // Rubble at the foot of the wall, and small stones that go up the floor to the orb.
  for (let i = 0; i < 14; i += 1) {
    const x = area.x + 10 + noise(i, 41) * (area.w - 30);
    const w = 5 + Math.round(noise(i, 42) * 9);
    const y = HORIZON + 3 + Math.round(noise(i, 43) * 14);
    put(x, y, w, 3, C['surface-raised']);
    put(x, y + 3, w, 1, C.ink);
    if (noise(i, 44) > 0.6) put(x + 2, y - 2, 1, 2, C.warning.deep);
  }
  for (let lane = 0; lane < 34; lane += 1) {
    const from = area.x + noise(lane, 21) * area.w;
    const along = 1 - ((frame * 0.05 + noise(lane, 22)) % 1);
    const y = HORIZON + 3 + along * along * (area.h - HORIZON - 6);
    put(
      orb.x + (from - orb.x) * (0.3 + 0.7 * along),
      y,
      1 + Math.round(along * 2),
      1,
      along < 0.2 ? F['teal-light'] : C.line,
    );
  }

  // A dead tree near the player, on the left. The pull has bent it, and it moves when the orb flares.
  const sway = flare > 0.75 ? 1 : 0;
  const tree = area.x + 22;
  for (let i = 0; i < 46; i += 1) {
    const bend = Math.round((i * i) / 150) + (i > 24 ? sway : 0);
    put(tree + bend, HORIZON + 14 - i, i < 14 ? 4 : i < 32 ? 3 : 2, 1, C.ink);
    if (i < 32) put(tree + bend + 1, HORIZON + 14 - i, 1, 1, F['rust-dark']);
  }
  for (const [up, long] of [
    [22, 14],
    [31, 18],
    [40, 11],
  ] as const) {
    const base = tree + Math.round((up * up) / 150) + sway;
    for (let i = 0; i < long; i += 1) put(base + 2 + i, HORIZON + 14 - up - Math.round(i / 4), 1, 1, C.ink);
  }
  put(tree - 3, HORIZON + 14, 11, 2, C.ink);
}

const PICTURES = import.meta.glob<string>('./backdrop-art/*.png', { eager: true, query: '?url', import: 'default' });
const loaded = new Map<string, HTMLImageElement>();

function pictureOf(name: string): HTMLImageElement | undefined {
  const url = PICTURES[`./backdrop-art/${name}.png`];
  if (!url || typeof Image === 'undefined') return undefined;
  let image = loaded.get(name);
  if (!image) {
    image = new Image();
    image.src = url;
    loaded.set(name, image);
  }
  return image.complete && image.naturalWidth > 0 ? image : undefined;
}

// A backdrop that is a drawn picture (docs/LEVEL_ART.md). A picture that is larger than the area is a sheet of frames,
// row after row, and they play in a loop. Till the picture is loaded, `before` is drawn in its place. `behind` is
// drawn under the picture, and shows where the picture is clear.
function pictureBackdrop(name: string, before: Backdrop, behind: Backdrop = plain): Backdrop {
  return (ctx, area, timeMs) => {
    const image = pictureOf(name);
    if (!image) return before(ctx, area, timeMs);
    behind(ctx, area, timeMs);
    const across = Math.max(1, Math.floor(image.naturalWidth / area.w));
    const down = Math.max(1, Math.floor(image.naturalHeight / area.h));
    const frame = Math.floor(timeMs / FRAME_MS) % (across * down);
    const from = { x: (frame % across) * area.w, y: Math.floor(frame / across) * area.h };
    ctx.drawImage(image, from.x, from.y, area.w, area.h, area.x, area.y, area.w, area.h);
  };
}

const plain: Backdrop = () => undefined;
const CLOUD_STEP_MS = FRAME_MS * 3;
let cloudLayer: HTMLCanvasElement | undefined;

// A sky whose clouds go to one side and come back in at the other. `-sky` is the sky with no cloud, `-cloud-shapes`
// is where the clouds are, and `-cloud-tones` is the tone that a cloud has at each place of the sky.
function driftingSky(name: string, toLeft = false): Backdrop {
  return (ctx, area, timeMs) => {
    const sky = pictureOf(`${name}-sky-568x130`);
    const shapes = pictureOf(`${name}-cloud-shapes-568x130`);
    const tones = pictureOf(`${name}-cloud-tones-568x130`);
    if (!sky || !shapes || !tones) return;
    ctx.drawImage(sky, area.x, area.y);
    cloudLayer ??= document.createElement('canvas');
    if (cloudLayer.width !== sky.naturalWidth || cloudLayer.height !== sky.naturalHeight) {
      cloudLayer.width = sky.naturalWidth;
      cloudLayer.height = sky.naturalHeight;
    }
    const layer = cloudLayer.getContext('2d');
    if (!layer) return;
    const step = Math.floor(timeMs / CLOUD_STEP_MS) % cloudLayer.width;
    const at = toLeft ? (cloudLayer.width - step) % cloudLayer.width : step;
    layer.globalCompositeOperation = 'source-over';
    layer.clearRect(0, 0, cloudLayer.width, cloudLayer.height);
    layer.drawImage(shapes, at, 0);
    layer.drawImage(shapes, at - cloudLayer.width, 0);
    layer.globalCompositeOperation = 'source-in';
    layer.drawImage(tones, 0, 0);
    ctx.drawImage(cloudLayer, area.x, area.y);
  };
}

const BACKDROPS: Record<string, Backdrop> = {
  'level-1-battle-1': pictureBackdrop('wastes-battle-1-568x360', plain, driftingSky('wastes-battle-1')),
  'level-1-battle-2': pictureBackdrop('wastes-battle-2-568x360', plain, driftingSky('wastes-battle-2', true)),
  'level-1-battle-3': pictureBackdrop('wastes-battle-3-568x360', wastesCrater),
  'level-1-battle-4': pictureBackdrop('wastes-battle-4-568x360', plain),
  'level-1-mini-boss': pictureBackdrop('wastes-mini-boss-568x360', plain),
  'level-2-battle-1': pictureBackdrop('ridge-battle-1-568x360', plain),
  'level-2-battle-2': pictureBackdrop('ridge-battle-2-568x360', plain),
  'level-2-battle-3': pictureBackdrop('ridge-battle-3-568x360', plain),
  'level-2-battle-4': pictureBackdrop('ridge-battle-4-568x360', plain),
  'level-2-mini-boss': pictureBackdrop('ridge-mini-boss-568x360', plain),
  'level-3-battle-1': pictureBackdrop('marsh-battle-1-568x360', plain),
  'level-3-battle-2': pictureBackdrop('marsh-battle-2-568x360', plain),
  'level-3-battle-3': pictureBackdrop('marsh-battle-3-568x360', plain),
  'level-3-battle-4': pictureBackdrop('marsh-battle-4-568x360', plain),
  'level-3-mini-boss': pictureBackdrop('marsh-mini-boss-568x360', plain),
  'level-4-battle-1': pictureBackdrop('city-battle-1-568x360', plain),
  'level-4-battle-2': pictureBackdrop('city-battle-2-568x360', plain),
  'level-4-battle-3': pictureBackdrop('city-battle-3-568x360', plain),
  'level-4-battle-4': pictureBackdrop('city-battle-4-568x360', plain),
  'level-4-mini-boss': pictureBackdrop('city-mini-boss-568x360', plain),
  'world-boss': pictureBackdrop('city-world-boss-568x360', plain),
};

export function backdropOf(stop: Stop): Backdrop | undefined {
  return BACKDROPS[stop.id];
}
