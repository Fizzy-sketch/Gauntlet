// A check for tests: it runs the draw code of a screen with no browser and lists each text that leaves its panel, button or well. Owner: Cameron (lead).
import { setLayoutProbe } from './components';
import { contains, type Rect } from './layout';

export interface DrawnText extends Rect {
  readonly text: string;
}

export interface Overflow {
  readonly text: string;
  readonly box: Rect;
  readonly container: Rect;
}

export interface FitReport {
  readonly texts: readonly DrawnText[];
  readonly overflows: readonly Overflow[];
}

interface FakeCanvas {
  width: number;
  height: number;
  text: string;
  getContext(): unknown;
}

type Loose = Record<string | symbol, unknown>;
type Step = { readonly kind: 'container'; readonly rect: Rect } | { readonly kind: 'text'; readonly drawn: DrawnText };

function loose(known: Loose): unknown {
  return new Proxy(known, {
    get: (target, key) => (key in target ? target[key] : () => undefined),
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
}

function fakeCanvas(): FakeCanvas {
  const canvas: FakeCanvas = {
    width: 0,
    height: 0,
    text: '',
    getContext: () =>
      loose({
        fillText(text: string) {
          canvas.text = text;
        },
        getImageData: () => ({ data: new Uint8ClampedArray(0) }),
      }),
  };
  return canvas;
}

function isText(image: unknown): image is FakeCanvas {
  return typeof image === 'object' && image !== null && 'text' in image && 'width' in image;
}

function inside(inner: Rect, outer: Rect): boolean {
  const right = inner.x + inner.w <= outer.x + outer.w;
  const bottom = inner.y + inner.h <= outer.y + outer.h;
  return inner.x >= outer.x && inner.y >= outer.y && right && bottom;
}

function visible(box: Rect, clip: Rect | null): Rect | null {
  if (!clip) return box;
  const x = Math.max(box.x, clip.x);
  const y = Math.max(box.y, clip.y);
  const w = Math.min(box.x + box.w, clip.x + clip.w) - x;
  const h = Math.min(box.y + box.h, clip.y + clip.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

function anchored(box: Rect, container: Rect): boolean {
  const points = [box.x, box.x + box.w / 2, box.x + box.w - 1];
  return points.some((x) => contains(container, x, box.y));
}

export function checkFit(draw: (ctx: CanvasRenderingContext2D) => void): FitReport {
  const steps: Step[] = [];
  const clips: (Rect | null)[] = [];
  let clip: Rect | null = null;
  let path: Rect | null = null;
  const ctx = loose({
    save: () => clips.push(clip),
    restore() {
      clip = clips.pop() ?? null;
    },
    rect(x: number, y: number, w: number, h: number) {
      path = { x, y, w, h };
    },
    clip() {
      clip = path;
    },
    drawImage(image: unknown, x: number, y: number) {
      if (!isText(image) || image.text === '') return;
      const seen = visible({ x, y, w: image.width, h: image.height }, clip);
      if (seen) steps.push({ kind: 'text', drawn: { text: image.text, ...seen } });
    },
  });
  const hadDocument = Reflect.has(globalThis, 'document');
  if (!hadDocument) Reflect.set(globalThis, 'document', { createElement: fakeCanvas });
  setLayoutProbe({ container: (rect) => steps.push({ kind: 'container', rect }) });
  try {
    draw(ctx as CanvasRenderingContext2D);
  } finally {
    setLayoutProbe(null);
    if (!hadDocument) Reflect.deleteProperty(globalThis, 'document');
  }

  const texts: DrawnText[] = [];
  const overflows: Overflow[] = [];
  steps.forEach((step, at) => {
    if (step.kind !== 'text') return;
    texts.push(step.drawn);
    for (let before = at - 1; before >= 0; before -= 1) {
      const earlier = steps[before];
      if (earlier?.kind !== 'container' || !anchored(step.drawn, earlier.rect)) continue;
      if (!inside(step.drawn, earlier.rect)) {
        const { text, ...box } = step.drawn;
        overflows.push({ text, box, container: earlier.rect });
      }
      return;
    }
  });
  return { texts, overflows };
}
