// Checks every art asset in the levels area against the manifest and the pixel art rules. Owner: Tony.
import { describe, expect, it } from 'vitest';
import { ASSETS, type Asset, checkEntry, checkPixels, decodePng, frameAt, SHEET_PATHS } from './index';

const files = import.meta.glob<string>('./*/*.png', { eager: true, query: '?inline', import: 'default' });

function bytesOf(asset: Asset): Uint8Array {
  const dataUrl = files[`./${asset.biome}/${asset.file}`];
  if (!dataUrl) throw new Error(`${asset.id}: the file ${asset.file} is not in the folder ${asset.biome}`);
  const text = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

async function encodePng(width: number, height: number, rgba: readonly number[]): Promise<Uint8Array> {
  const lines: number[] = [];
  for (let y = 0; y < height; y++) lines.push(0, ...rgba.slice(y * width * 4, (y + 1) * width * 4));
  const stream = new Blob([new Uint8Array(lines)]).stream().pipeThrough(new CompressionStream('deflate'));
  const packed = new Uint8Array(await new Response(stream).arrayBuffer());
  const chunk = (type: string, body: readonly number[]): number[] => {
    const size = [body.length >>> 24, (body.length >>> 16) & 255, (body.length >>> 8) & 255, body.length & 255];
    return [...size, ...Array.from(type, (char) => char.charCodeAt(0)), ...body, 0, 0, 0, 0];
  };
  const header = [0, 0, 0, width, 0, 0, 0, height, 8, 6, 0, 0, 0];
  return new Uint8Array([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
    ...chunk('IHDR', header),
    ...chunk('IDAT', [...packed]),
    ...chunk('IEND', []),
  ]);
}

describe('decodePng', () => {
  it('reads back the exact pixels of a PNG file', async () => {
    const pixels = [46, 34, 47, 255, 11, 94, 101, 255, 0, 0, 0, 0, 143, 248, 226, 128];
    const bitmap = await decodePng(await encodePng(2, 2, pixels));
    expect([bitmap.width, bitmap.height]).toEqual([2, 2]);
    expect([...bitmap.rgba]).toEqual(pixels);
  });

  it('refuses a file that is not a PNG', async () => {
    await expect(decodePng(new Uint8Array([1, 2, 3]))).rejects.toThrow('Not a PNG');
  });
});

describe('the pixel rules', () => {
  const entry = {
    id: 'a',
    file: 'a-2x1.png',
    kind: 'landmark',
    frameW: 2,
    frameH: 1,
    frames: 1,
    fps: 8,
    anchor: [0, 0],
  };

  it('pass a sheet of palette colors with hard edges', async () => {
    expect(checkPixels(entry, await decodePng(await encodePng(2, 1, [46, 34, 47, 255, 0, 0, 0, 0])))).toEqual([]);
  });

  it('catch a color outside the palette, a soft pixel and a wrong sheet size', async () => {
    const problems = checkPixels(
      entry,
      await decodePng(await encodePng(3, 1, [1, 2, 3, 255, 46, 34, 47, 100, 0, 0, 0, 0])),
    );
    expect(problems.join(' ')).toMatch(/must be 2x1/);
    expect(problems.join(' ')).toMatch(/not in the master palette, for example #010203/);
    expect(problems.join(' ')).toMatch(/1 pixels are partly transparent/);
  });

  it('catch a manifest entry that does not match its file name', () => {
    expect(checkEntry({ ...entry, frameW: 4 }).join(' ')).toMatch(/file name says 2x1/);
    expect(checkEntry({ ...entry, kind: 'tree' }).join(' ')).toMatch(/kind "tree"/);
    expect(checkEntry({ ...entry, anchor: [2, 0] }).join(' ')).toMatch(/anchor/);
  });
});

describe('frameAt', () => {
  const loop: Asset = {
    id: 'a',
    file: 'a-1x1.png',
    kind: 'landmark',
    frameW: 1,
    frameH: 1,
    frames: 3,
    fps: 8,
    anchor: [0, 0],
    biome: 'x',
    url: '',
  };

  it('steps through the frames at the frame rate and loops', () => {
    expect([0, 125, 250, 375].map((ms) => frameAt(loop, ms))).toEqual([0, 1, 2, 0]);
  });

  it('holds each frame for its number of ticks', () => {
    const held = { ...loop, holds: [2, 1, 1] };
    expect([0, 125, 250, 375, 500].map((ms) => frameAt(held, ms))).toEqual([0, 0, 1, 2, 0]);
  });
});

describe('the art assets', () => {
  it('have unique ids', () => {
    expect(new Set(ASSETS.map((asset) => asset.id)).size).toBe(ASSETS.length);
  });

  it('list every sheet that is in a biome folder', () => {
    const listed = new Set(ASSETS.map((asset) => `./${asset.biome}/${asset.file}`));
    expect(SHEET_PATHS.filter((path) => !listed.has(path))).toEqual([]);
  });

  it.each(ASSETS.map((asset) => [asset.id, asset] as const))(
    '%s passes the manifest and pixel rules',
    async (_id, asset) => {
      expect(checkEntry(asset)).toEqual([]);
      expect(checkPixels(asset, await decodePng(bytesOf(asset)))).toEqual([]);
    },
  );
});
