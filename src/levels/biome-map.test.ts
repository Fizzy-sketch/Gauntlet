// Checks the map file of each biome that is drawn on the world map: its pictures, the stops of its level, and every sprite placed on it. Owner: Tony.
import { describe, expect, it } from 'vitest';
import { MERCHANT_SHIP, SHIP_LOOP } from '../shop/merchant-ship';
import { type Asset, assetsOf, type Bitmap, biomes, decodePng, mapOf } from './assets';
import { type Areas, isWater, readAreas } from './biome-areas';
import { clipsOf } from './biome-map';
import { LEVELS, runPath } from './run';
import { buildTrack } from './track';
import mapFile from './world-map.json';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const PATH_ROOM = 3;
const STOP_ROOM = 2;
const OPAQUE = 255;
const SHARED_MOST = 0.5;
const pictures = import.meta.glob<string>('./assets/*/*.png', { eager: true, query: '?inline', import: 'default' });
const MARKER: Readonly<Record<string, string>> = {
  battle: 'world-stop-battle',
  'mini-boss': 'world-stop-mini-boss',
};

const track = buildTrack(
  mapFile.path,
  mapFile.stops.map((stop) => stop.point),
);
const path: { x: number; y: number }[] = [];
for (let distance = 0; distance <= track.length; distance += 1) path.push(track.at(distance));
const drawn = biomes().flatMap((biome) => {
  const file = mapOf(biome);
  return file ? [{ biome, file }] : [];
});
const bossMap = drawn.find(({ file }) => file.boss !== undefined);
const bossGlow = assetsOf(bossMap?.biome ?? '').find((asset) => asset.id === bossMap?.file.boss?.asset);

async function pixelsOf(biome: string, asset: Asset | undefined): Promise<Bitmap> {
  const dataUrl = pictures[`./assets/${biome}/${asset?.file ?? ''}`];
  if (!dataUrl) throw new Error(`The picture "${asset?.id ?? ''}" is not in the folder ${biome}`);
  const text = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return decodePng(Uint8Array.from(text, (char) => char.charCodeAt(0)));
}

const boxOf = (asset: Asset, at: readonly number[]): Box => {
  const [x = 0, y = 0] = at;
  const [anchorX = 0, anchorY = 0] = asset.anchor;
  return { x: x - anchorX, y: y - anchorY, w: asset.frameW, h: asset.frameH };
};
const grown = (box: Box, room: number): Box => ({
  x: box.x - room,
  y: box.y - room,
  w: box.w + 2 * room,
  h: box.h + 2 * room,
});
const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const sharedPart = (a: Box, b: Box): number => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return (Math.max(w, 0) * Math.max(h, 0)) / Math.min(a.w * a.h, b.w * b.h);
};
const solid = (area: string | null): boolean => area === 'ground' || area === 'deck';
// The world boss has no key: its stop is the lit tower of the map that has one, and nothing lies under its glow.
const stopBoxes = (): Box[] =>
  runPath().flatMap((stop, index) => {
    if (stop.kind === 'boss') {
      const at = bossMap?.file.boss?.at;
      return bossGlow && at ? [boxOf(bossGlow, at)] : [];
    }
    const marker = assetsOf('world').find((asset) => asset.id === MARKER[stop.kind]);
    const point = track.at(track.stops[index] ?? 0);
    return marker ? [grown(boxOf(marker, [Math.round(point.x), Math.round(point.y)]), STOP_ROOM)] : [];
  });

describe.each(drawn)('the drawn map of $biome', ({ biome, file }) => {
  const byId = new Map(assetsOf(biome).map((asset) => [asset.id, asset] as const));
  const things = file.things.flatMap((thing) => {
    const asset = byId.get(thing.asset);
    return asset ? [{ id: thing.asset, box: boxOf(asset, thing.at) }] : [];
  });

  async function areasOf(): Promise<Areas> {
    const picture = await pixelsOf(biome, byId.get(file.areas.asset));
    return readAreas(file.areas, picture, file.at);
  }

  it('names pictures and sprites of its own manifest, each of the right kind', () => {
    expect(byId.get(file.terrain)?.kind).toBe('terrain');
    expect(byId.get(file.areas.asset)?.kind).toBe('areas');
    if (file.cover !== undefined) {
      const cover = byId.get(file.cover);
      const terrain = byId.get(file.terrain);
      expect([cover?.kind, cover?.frameW, cover?.frameH]).toEqual(['terrain', terrain?.frameW, terrain?.frameH]);
    }
    for (const thing of file.things) {
      const kind = byId.get(thing.asset)?.kind;
      const on = byId.get(thing.asset)?.on;
      expect(kind === 'landmark' || (kind === 'overlay' && (on === 'water' || on === 'ground')), thing.asset).toBe(
        true,
      );
    }
  });

  it('has an area picture with only its own colors, under the same pixels as its picture', async () => {
    const areas = await areasOf();
    const terrain = byId.get(file.terrain);
    const picture = await pixelsOf(biome, terrain);
    const areasPicture = await pixelsOf(biome, byId.get(file.areas.asset));
    expect([areas.x, areas.y]).toEqual(file.at);
    expect([picture.width, picture.height]).toEqual([areas.width * (terrain?.frames ?? 0), areas.height]);
    expect([areasPicture.width, areasPicture.height]).toEqual([areas.width, areas.height]);
    let painted = 0;
    let different = 0;
    for (let j = 0; j < areas.height; j++) {
      for (let i = 0; i < areas.width; i++) {
        const shown = picture.rgba[(j * picture.width + i) * 4 + 3] === OPAQUE;
        const named = areas.at(areas.x + i, areas.y + j) !== null;
        if (shown) painted += 1;
        if (shown !== named) different += 1;
      }
    }
    expect(different).toBe(0);
    expect(painted).toBeGreaterThan(0);
  });

  it('lies inside the map area', async () => {
    const areas = await areasOf();
    expect(areas.x).toBeGreaterThanOrEqual(mapFile.area.x);
    expect(areas.y).toBeGreaterThanOrEqual(mapFile.area.y);
    expect(areas.x + areas.width).toBeLessThanOrEqual(mapFile.area.x + mapFile.area.w);
    expect(areas.y + areas.height).toBeLessThanOrEqual(mapFile.area.y + mapFile.area.h);
  });

  it('gives every stop of its level solid ground to stand on', async () => {
    const areas = await areasOf();
    const level = LEVELS.findIndex((entry) => entry.biome === biome) + 1;
    for (const [index, stop] of runPath().entries()) {
      if (stop.level !== level || level === 0) continue;
      const point = track.at(track.stops[index] ?? 0);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          expect(solid(areas.at(point.x + dx, point.y + dy)), `${stop.id}`).toBe(true);
        }
      }
    }
  });

  it('keeps every sprite off the path, off the stops and off the name of its level', () => {
    const [x = 0, y = 0, w = 0, h = 0] = file.label.box;
    const name: Box = { x, y, w, h };
    const stops = stopBoxes();
    for (const { id, box } of things) {
      for (const point of path) {
        const near =
          point.x >= box.x - PATH_ROOM &&
          point.x < box.x + box.w + PATH_ROOM &&
          point.y >= box.y - PATH_ROOM &&
          point.y < box.y + box.h + PATH_ROOM;
        expect(near, `${id} covers the path at ${Math.round(point.x)},${Math.round(point.y)}`).toBe(false);
      }
      for (const stop of stops) expect(overlaps(box, stop), `${id} covers a stop`).toBe(false);
      expect(overlaps(box, name), `${id} covers the name of the level`).toBe(false);
    }
  });

  it('stands every landmark on solid ground, lays every ground thing on ground and floats every water thing on water', async () => {
    const areas = await areasOf();
    for (const thing of file.things) {
      const asset = byId.get(thing.asset);
      if (!asset) continue;
      const [x = 0, y = 0] = thing.at;
      const where = `${thing.asset} at ${x},${y}`;
      if (asset.kind === 'landmark') {
        for (let dx = -1; dx <= 1; dx++) expect(areas.at(x + dx, y), where).toBe('ground');
      } else if (asset.on === 'ground') {
        expect(areas.at(x, y), where).toBe('ground');
      } else {
        expect(isWater(areas.at(x, y)), where).toBe(true);
      }
    }
  });

  it('gives its roamer clips of one size from its own manifest, and solid ground at every spot', async () => {
    if (!file.roamer) return;
    const areas = await areasOf();
    const clips = clipsOf(file.roamer).map((id) => byId.get(id));
    for (const clip of clips) {
      expect(clip?.kind).toBe('actor');
      expect([clip?.frameW, clip?.frameH, clip?.anchor]).toEqual([
        clips[0]?.frameW,
        clips[0]?.frameH,
        clips[0]?.anchor,
      ]);
    }
    expect(file.roamer.pace).toBeGreaterThan(0);
    expect(file.roamer.beats).toBeGreaterThan(0);
    expect(file.roamer.spots.length).toBeGreaterThan(2);
    for (const spot of file.roamer.spots) {
      const [x = 0, y = 0] = spot.at;
      expect(spot.acts.length, `the spot at ${x},${y}`).toBeGreaterThan(0);
      expect(solid(areas.at(x, y)), `the spot at ${x},${y}`).toBe(true);
    }
  });

  it('names only its own landmarks as plants', () => {
    for (const id of file.plants) expect(byId.get(id)?.kind, id).toBe('landmark');
  });

  it('lets only plants overlap, and no plant hide more than half of another', () => {
    const plants = new Set(file.plants);
    for (const [index, first] of things.entries()) {
      for (const second of things.slice(index + 1)) {
        const most = plants.has(first.id) && plants.has(second.id) ? SHARED_MOST : 0;
        expect(sharedPart(first.box, second.box), `${first.id} and ${second.id}`).toBeLessThanOrEqual(most);
      }
    }
  });
});

describe('the merchant ship on the world map', () => {
  // Where the ship can ever be: its box grown by the loop it sails around its berth (no loop while it rides at anchor).
  const swept: Box = {
    x: MERCHANT_SHIP.x - SHIP_LOOP.rx,
    y: MERCHANT_SHIP.y - SHIP_LOOP.ry,
    w: MERCHANT_SHIP.w + 2 * SHIP_LOOP.rx,
    h: MERCHANT_SHIP.h + 2 * SHIP_LOOP.ry,
  };

  async function areasOfEveryBiome(): Promise<readonly Areas[]> {
    const maps: Areas[] = [];
    for (const { biome, file } of drawn) {
      const asset = assetsOf(biome).find((entry) => entry.id === file.areas.asset);
      const dataUrl = pictures[`./assets/${biome}/${asset?.file ?? ''}`];
      if (!dataUrl) throw new Error(`The picture "${asset?.id ?? ''}" is not in the folder ${biome}`);
      const text = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
      const picture = await decodePng(Uint8Array.from(text, (char) => char.charCodeAt(0)));
      maps.push(readAreas(file.areas, picture, file.at));
    }
    return maps;
  }

  it('rides only on the water that the drawn maps claim under it', async () => {
    for (const areas of await areasOfEveryBiome()) {
      for (let j = 0; j < swept.h; j++) {
        for (let i = 0; i < swept.w; i++) {
          const x = swept.x + i;
          const y = swept.y + j;
          const area = areas.at(x, y);
          if (area === null) continue;
          expect(isWater(area), `the ship stands on ${area} at ${x},${y}`).toBe(true);
        }
      }
    }
  });

  it('stays off the path, off the stops and off the names of the levels', () => {
    const stops = stopBoxes();
    for (const point of path) {
      const near =
        point.x >= swept.x - PATH_ROOM &&
        point.x < swept.x + swept.w + PATH_ROOM &&
        point.y >= swept.y - PATH_ROOM &&
        point.y < swept.y + swept.h + PATH_ROOM;
      expect(near, `the ship covers the path at ${Math.round(point.x)},${Math.round(point.y)}`).toBe(false);
    }
    for (const stop of stops) expect(overlaps(swept, stop), 'the ship covers a stop').toBe(false);
    for (const { biome, file } of drawn) {
      const [x = 0, y = 0, w = 0, h = 0] = file.label.box;
      expect(overlaps(swept, { x, y, w, h }), `the ship covers the name of ${biome}`).toBe(false);
    }
  });
});

describe('the world boss on the map', () => {
  const stops = runPath();
  const point = track.at(track.stops[stops.length - 1] ?? 0);

  it('is the lit tower of one drawn map, a marker of its own manifest', () => {
    expect(drawn.filter(({ file }) => file.boss !== undefined)).toHaveLength(1);
    expect(bossGlow?.kind).toBe('marker');
    expect(bossGlow?.frames).toBe(1);
  });

  it('ends the path at the foot of the tower', () => {
    const [x = 0, y = 0] = bossMap?.file.boss?.at ?? [];
    const box = bossGlow ? boxOf(bossGlow, [x, y]) : { x: 0, y: 0, w: 0, h: 0 };
    expect(point.x).toBeGreaterThanOrEqual(box.x);
    expect(point.x).toBeLessThan(box.x + box.w);
    expect(point.y).toBeGreaterThanOrEqual(box.y + box.h);
    expect(point.y).toBeLessThan(box.y + box.h + 12);
  });
});
