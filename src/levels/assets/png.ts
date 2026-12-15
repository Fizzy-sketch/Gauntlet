// Reads the pixels of a PNG file from its bytes. A check must see the exact colors in the file, and a browser canvas can change them. Owner: Tony.

export interface Bitmap {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS: Readonly<Record<number, number>> = { 2: 3, 3: 1, 6: 4 };
const OPAQUE = 255;

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function paeth(left: number, up: number, upLeft: number): number {
  const guess = left + up - upLeft;
  const toLeft = Math.abs(guess - left);
  const toUp = Math.abs(guess - up);
  const toUpLeft = Math.abs(guess - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
}

function unfilter(raw: Uint8Array, stride: number, height: number, step: number): Uint8Array {
  const out = new Uint8Array(stride * height);
  const at = (i: number): number => (i < 0 ? 0 : (out[i] ?? 0));
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)] ?? 0;
    for (let x = 0; x < stride; x++) {
      const here = y * stride + x;
      const left = x >= step ? at(here - step) : 0;
      const up = y > 0 ? at(here - stride) : 0;
      const upLeft = x >= step && y > 0 ? at(here - stride - step) : 0;
      const predicted = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter];
      if (predicted === undefined) throw new Error(`Unknown PNG row filter ${filter}`);
      out[here] = ((raw[y * (stride + 1) + 1 + x] ?? 0) + predicted) & OPAQUE;
    }
  }
  return out;
}

export async function decodePng(bytes: Uint8Array): Promise<Bitmap> {
  if (SIGNATURE.some((value, i) => bytes[i] !== value)) throw new Error('Not a PNG file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0;
  let height = 0;
  let depth = 0;
  let colorType = 0;
  let palette: Uint8Array = new Uint8Array(0);
  let alpha: Uint8Array = new Uint8Array(0);
  const parts: Uint8Array[] = [];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const size = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const body = bytes.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      depth = view.getUint8(at + 16);
      colorType = view.getUint8(at + 17);
      if (view.getUint8(at + 20) !== 0)
        throw new Error('Interlaced PNG files are not supported. Save without interlace.');
    } else if (type === 'PLTE') palette = body;
    else if (type === 'tRNS') alpha = body;
    else if (type === 'IDAT') parts.push(body);
    at += 12 + size;
  }
  const channels = CHANNELS[colorType];
  if (!channels || depth > 8 || (colorType !== 3 && depth !== 8)) {
    throw new Error(`PNG color type ${colorType} at ${depth} bits is not supported. Save as RGBA or indexed, 8 bits.`);
  }

  const packed = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    packed.set(part, offset);
    offset += part.length;
  }
  const bits = channels * depth;
  const stride = Math.ceil((width * bits) / 8);
  const lines = unfilter(await inflate(packed), stride, height, Math.max(1, bits >> 3));

  const rgba = new Uint8Array(width * height * 4);
  const put = (pixel: number, r: number, g: number, b: number, a: number): void => {
    const at = pixel * 4;
    rgba[at] = r;
    rgba[at + 1] = g;
    rgba[at + 2] = b;
    rgba[at + 3] = a;
  };
  const key = colorType === 2 && alpha.length >= 6 ? [alpha[1], alpha[3], alpha[5]] : null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = y * width + x;
      if (colorType === 3) {
        const byte = lines[y * stride + ((x * depth) >> 3)] ?? 0;
        const index = (byte >> (8 - depth - ((x * depth) & 7))) & ((1 << depth) - 1);
        put(
          pixel,
          palette[index * 3] ?? 0,
          palette[index * 3 + 1] ?? 0,
          palette[index * 3 + 2] ?? 0,
          alpha[index] ?? OPAQUE,
        );
        continue;
      }
      const from = y * stride + x * channels;
      const [r, g, b] = [lines[from] ?? 0, lines[from + 1] ?? 0, lines[from + 2] ?? 0];
      const clear = key !== null && key[0] === r && key[1] === g && key[2] === b;
      put(pixel, r, g, b, colorType === 6 ? (lines[from + 3] ?? 0) : clear ? 0 : OPAQUE);
    }
  }
  return { width, height, rgba };
}
