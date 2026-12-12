// The rules every art asset must pass (DESIGN.md, Pixel Art and Levels). The tests and the workbench both use them. Owner: Tony.
import tokens from '../../../design/tokens.json';
import { type AssetEntry, KINDS } from './catalog';
import type { Bitmap } from './png';

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*-(\d+)x(\d+)\.png$/;
// DESIGN.md, Pixel Art: 8 frames a second for loops, 12 for actions.
const FRAME_RATES = [8, 12];
const OPAQUE = 255;
const SOLID_KINDS = ['ground-tile', 'water-tile', 'backdrop'];
const SHOWN = 4;

const pack = (r: number, g: number, b: number): number => (r << 16) | (g << 8) | b;
const PALETTE = new Set(tokens.palette.map((hex) => Number.parseInt(hex.slice(1), 16)));
const toHex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
const whole = (value: number): boolean => Number.isInteger(value) && value > 0;

export function checkEntry(asset: AssetEntry): string[] {
  const problems: string[] = [];
  if (!ID.test(asset.id)) problems.push('The id must be lowercase kebab-case.');
  if (!KINDS.some((kind) => kind === asset.kind))
    problems.push(`The kind "${asset.kind}" is not one of: ${KINDS.join(', ')}.`);
  if (![asset.frameW, asset.frameH, asset.frames].every(whole))
    problems.push('frameW, frameH and frames must be whole numbers above 0.');
  const named = FILE.exec(asset.file);
  if (!named) problems.push('The file name must be lowercase kebab-case and end in -<width>x<height>.png.');
  else if (Number(named[1]) !== asset.frameW || Number(named[2]) !== asset.frameH) {
    problems.push(`The file name says ${named[1]}x${named[2]}, but the manifest says ${asset.frameW}x${asset.frameH}.`);
  }
  if (asset.frames > 1 && !FRAME_RATES.includes(asset.fps))
    problems.push('An animation runs at 8 or 12 frames a second.');
  const [x, y] = asset.anchor;
  const inFrame = x !== undefined && y !== undefined && x >= 0 && y >= 0 && x < asset.frameW && y < asset.frameH;
  if (asset.anchor.length !== 2 || !inFrame) problems.push('The anchor must be one pixel inside the frame: [x, y].');
  if (asset.holds && (asset.holds.length !== asset.frames || !asset.holds.every(whole))) {
    problems.push('holds must give one whole number above 0 for each frame.');
  }
  if (asset.on !== undefined && asset.on !== 'ground' && asset.on !== 'water')
    problems.push('on must be "ground" or "water".');
  return problems;
}

export function checkPixels(asset: AssetEntry, bitmap: Bitmap): string[] {
  const problems: string[] = [];
  const wide = asset.frameW * asset.frames;
  if (bitmap.width !== wide || bitmap.height !== asset.frameH) {
    problems.push(
      `The sheet is ${bitmap.width}x${bitmap.height}. It must be ${wide}x${asset.frameH}: ${asset.frames} frames in one row.`,
    );
  }
  let soft = 0;
  let clear = 0;
  const strays = new Set<number>();
  for (let i = 0; i < bitmap.rgba.length; i += 4) {
    const alpha = bitmap.rgba[i + 3] ?? 0;
    if (alpha === 0) clear += 1;
    else if (alpha !== OPAQUE) soft += 1;
    else {
      const color = pack(bitmap.rgba[i] ?? 0, bitmap.rgba[i + 1] ?? 0, bitmap.rgba[i + 2] ?? 0);
      if (!PALETTE.has(color)) strays.add(color);
    }
  }
  if (soft) problems.push(`${soft} pixels are partly transparent. A pixel is fully opaque or fully clear.`);
  if (strays.size) {
    const some = [...strays].slice(0, SHOWN).map(toHex).join(', ');
    problems.push(`${strays.size} colors are not in the master palette, for example ${some}.`);
  }
  if (SOLID_KINDS.includes(asset.kind) && clear)
    problems.push(`A tile or a backdrop has no clear pixels. This one has ${clear}.`);
  return problems;
}
