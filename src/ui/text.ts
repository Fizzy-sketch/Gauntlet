// Crisp pixel text: drawn once at native size, hard-edged, then scaled with the frame (DESIGN.md, Typography). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';

export type TextStyle = keyof typeof tokens.typography;

const FONT_FILES: readonly { family: string; url: string }[] = [
  { family: 'Departure Mono', url: new URL('../../design/fonts/DepartureMono-Regular.woff2', import.meta.url).href },
  { family: 'Jersey 15', url: new URL('../../design/fonts/Jersey15-Regular.ttf', import.meta.url).href },
];
const ALPHA_CUT = 128;
const OUTLINE_DROP = 2;
const MONO = 'Departure Mono';
const NATIVE_SIZE = { mono: 11, display: 27 };
const MONO_ADVANCE = 7;
const DISPLAY_USUAL = 12;
// Advance widths of Jersey 15 at its native size, read from the font file. A character that is not listed is 12 wide.
const DISPLAY_WIDTHS: Readonly<Record<number, string>> = {
  4: '`',
  5: "!',.:;Iil",
  6: ' j',
  7: '()1',
  8: '[]{}',
  9: '"f|',
  10: '*/FL\\krt',
  11: '-0457?EJKTz',
  13: '+NSY^',
  14: '$~',
  17: '#%&MWmw',
  18: '@',
};
const DISPLAY_ADVANCE = new Map(
  Object.entries(DISPLAY_WIDTHS).flatMap(([width, chars]) => [...chars].map((char) => [char, Number(width)] as const)),
);
const cache = new Map<string, HTMLCanvasElement>();
const outlined = new Map<string, HTMLCanvasElement>();

export async function loadFonts(): Promise<void> {
  const faces = await Promise.all(FONT_FILES.map((f) => new FontFace(f.family, `url(${f.url})`).load()));
  for (const face of faces) document.fonts.add(face);
  cache.clear();
  outlined.clear();
}

function fontOf(style: TextStyle): string {
  const t = tokens.typography[style];
  return `${t.fontSize}px "${t.fontFamily}", monospace`;
}

function spacingOf(style: TextStyle): number {
  const t = tokens.typography[style];
  return 'letterSpacing' in t ? t.letterSpacing : 0;
}

function render(text: string, style: TextStyle, color: string): HTMLCanvasElement {
  const t = tokens.typography[style];
  const canvas = document.createElement('canvas');
  const probe = canvas.getContext('2d', { willReadFrequently: true });
  if (!probe) throw new Error('2D canvas unavailable for text');
  probe.font = fontOf(style);
  const spacing = spacingOf(style);
  canvas.width = Math.max(1, textWidth(text, style));
  canvas.height = t.lineHeight;
  probe.font = fontOf(style);
  probe.letterSpacing = `${spacing}px`;
  probe.textBaseline = 'middle';
  probe.fillStyle = color;
  probe.fillText(text, 0, Math.round(t.lineHeight / 2));
  const image = probe.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] ?? 0) >= ALPHA_CUT ? 255 : 0;
  probe.putImageData(image, 0, 0);
  return canvas;
}

function bitmap(text: string, style: TextStyle, color: string): HTMLCanvasElement {
  const key = `${style}|${color}|${text}`;
  const found = cache.get(key);
  if (found) return found;
  const made = render(text, style, color);
  cache.set(key, made);
  return made;
}

export function textWidth(text: string, style: TextStyle): number {
  const t = tokens.typography[style];
  const scale = t.fontSize / NATIVE_SIZE[t.fontFamily === MONO ? 'mono' : 'display'];
  let units = 0;
  for (const char of text) units += t.fontFamily === MONO ? MONO_ADVANCE : (DISPLAY_ADVANCE.get(char) ?? DISPLAY_USUAL);
  return Math.ceil(units * scale + spacingOf(style) * text.length);
}

export function lineHeight(style: TextStyle): number {
  return tokens.typography[style].lineHeight;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: TextStyle,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  const image = bitmap(text, style, color);
  const shift = align === 'center' ? image.width / 2 : align === 'right' ? image.width : 0;
  ctx.drawImage(image, Math.round(x - shift), Math.round(y));
}

export function drawShadowText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: TextStyle,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  drawText(ctx, text, x, y + 1, style, tokens.colors.ink, align);
  drawText(ctx, text, x, y, style, color, align);
}

// Text over a picture: an ink outline all round and a 2 dp shadow below, so it reads on any ground.
export function drawOutlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: TextStyle,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  const key = `${style}|${color}|${text}`;
  let image = outlined.get(key);
  if (!image) {
    // The 12 copies of the outline and the text are put together once. The bitmap is 1 dp wider on each side and above.
    const face = bitmap(text, style, color);
    const ink = bitmap(text, style, tokens.colors.ink);
    image = document.createElement('canvas');
    image.width = face.width + 2;
    image.height = face.height + 1 + OUTLINE_DROP;
    const own = image.getContext('2d');
    if (!own) throw new Error('2D canvas unavailable for text');
    for (let dy = -1; dy <= OUTLINE_DROP; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx !== 0 || dy !== 0) own.drawImage(ink, 1 + dx, 1 + dy);
      }
    }
    own.drawImage(face, 1, 1);
    outlined.set(key, image);
  }
  const width = image.width - 2;
  const shift = align === 'center' ? width / 2 : align === 'right' ? width : 0;
  ctx.drawImage(image, Math.round(x - shift) - 1, Math.round(y) - 1);
}

export function wrapText(text: string, style: TextStyle, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const tried = line ? `${line} ${word}` : word;
    if (line && textWidth(tried, style) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = tried;
    }
  }
  if (line) lines.push(line);
  return lines;
}
