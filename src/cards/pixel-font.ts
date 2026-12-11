// Built-in 3x5 pixel font for cards and the shop. Owner: Cameron (aqua).
// Each glyph is 5 rows of 3 bits. Text is drawn in upper case.

const G: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101101111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
  '8': '111101111101111', '9': '111101111001110',
  ' ': '000000000000000', '-': '000000111000000', '.': '000000000000010', ',': '000000000010100',
  ':': '000010000010000', '!': '010010010000010', '?': '110001010000010', "'": '010010000000000',
  '(': '010100100100010', ')': '010001001001010', '/': '001001010100100', '+': '000010111010000',
  '%': '101001010100101', '$': '011110010011110', '#': '101111101111101', '*': '000101010101000',
  '×': '000101010101000',
};

export const GLYPH_W = 3;
export const GLYPH_H = 5;
export const ADVANCE = 4; // glyph width + 1 pixel gap

/** Width in pixels of `text` at `scale`. */
export function textWidth(text: string, scale = 1): number {
  if (!text.length) return 0;
  return (text.length * ADVANCE - 1) * scale;
}

/** Draws `text` with its top-left at (x, y). Lower case letters are drawn as capitals. Use "×" for times. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  shadow?: string,
): void {
  if (shadow) drawText(ctx, text, x + scale, y + scale, shadow, scale);
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const top = Math.round(y);
  for (const ch of text) {
    const bits = G[ch.toUpperCase()] ?? G['?'] ?? '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') ctx.fillRect(cx + (i % GLYPH_W) * scale, top + Math.floor(i / GLYPH_W) * scale, scale, scale);
    }
    cx += ADVANCE * scale;
  }
}

/** Draws `text` centred on `cx`. */
export function drawTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color: string,
  scale = 1,
  shadow?: string,
): void {
  drawText(ctx, text, Math.round(cx - textWidth(text, scale) / 2), y, color, scale, shadow);
}

/** Splits `text` into lines that fit `maxWidth` pixels at `scale`, breaking at spaces. */
export function wrap(text: string, maxWidth: number, scale = 1): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, scale) <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Characters the font can draw (for tests). */
export const SUPPORTED = new Set(Object.keys(G));
