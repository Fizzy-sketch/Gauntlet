// The game shell: owns the frame canvas, the fit to the window, input and the CRT pass (DESIGN.md, D-31, D-32, D-37). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { type Announcer, createAnnouncer } from './announcer';
import { drawBanner, fillRect } from './components';
import { staysWithBrowser } from './keys';
import { createPost } from './post';
import { loadFonts } from './text';
import { fitViewport, GRID_H, GRID_W, needsRotation, toGrid, type Viewport } from './viewport';

export interface PointerInput {
  readonly kind: 'move' | 'down' | 'up' | 'leave';
  readonly x: number;
  readonly y: number;
}

export interface ScrollInput {
  readonly x: number;
  readonly y: number;
  readonly delta: number;
}

export interface Screen {
  draw(ctx: CanvasRenderingContext2D, timeMs: number): void;
  // False while the screen would draw the same picture again: the shell keeps the last frame up (D-88).
  // The shell still draws after each input and once every STILL_MS. A screen without this is drawn every frame.
  needsFrame?(timeMs: number): boolean;
  pointer?(input: PointerInput): void;
  key?(key: string): boolean;
  scroll?(input: ScrollInput): boolean;
}

export interface ShellOptions {
  readonly crt?: number;
}

export interface Shell {
  readonly announcer: Announcer;
  show(screen: Screen): void;
  setCrt(strength: number): void;
  stop(): void;
}

const WHEEL_LINE_PX = 16;
// The loop draws 30 times a second at most (D-87). The art moves at 8 and 12 frames a second.
export const FRAME_MS = 1000 / 30;
// The browser's frame times jitter a little, so a frame this close to its time still counts.
const FRAME_SLACK_MS = 2;
// A still screen is drawn again this often, so an image or a font that loads late still shows.
export const STILL_MS = 1000;

/** True when the frame at `timeMs` is to be drawn; `lastMs` is the time of the last drawn frame, or null. */
export function frameDue(timeMs: number, lastMs: number | null): boolean {
  return lastMs === null || timeMs < lastMs || timeMs - lastMs >= FRAME_MS - FRAME_SLACK_MS;
}
const FULL = { x: 0, y: 0, w: GRID_W, h: GRID_H };

/** True when a still screen is to be drawn all the same: an input came, or the last drawn frame is old. */
export function stillDue(timeMs: number, lastMs: number | null, touched: boolean): boolean {
  return touched || lastMs === null || timeMs < lastMs || timeMs - lastMs >= STILL_MS;
}

export function startShell(display: HTMLCanvasElement, first: Screen, options: ShellOptions = {}): Shell {
  const frame = document.createElement('canvas');
  const found = frame.getContext('2d');
  if (!found) throw new Error('2D canvas unavailable');
  const ctx: CanvasRenderingContext2D = found;
  const post = createPost(display);
  const plain = post ? null : display.getContext('2d');
  if (!post && !plain) throw new Error('The display canvas has neither WebGL nor 2D');

  let screen = first;
  let crt = options.crt ?? 1;
  let viewport: Viewport = fitViewport(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  let rotate = false;
  let running = true;
  // An input, a new size or a new screen came after the last drawn frame.
  let touched = true;
  const announcer = createAnnouncer(display);

  const resize = () => {
    viewport = fitViewport(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    rotate = needsRotation(window.innerWidth, window.innerHeight);
    touched = true;
    frame.width = GRID_W * viewport.frameScale;
    frame.height = GRID_H * viewport.frameScale;
    display.width = viewport.deviceWidth;
    display.height = viewport.deviceHeight;
    Object.assign(display.style, {
      position: 'absolute',
      left: `${viewport.left}px`,
      top: `${viewport.top}px`,
      width: `${viewport.cssWidth}px`,
      height: `${viewport.cssHeight}px`,
      touchAction: 'none',
    });
  };

  const send = (kind: PointerInput['kind']) => (event: PointerEvent) => {
    // A second finger is not a second mouse: only the first pointer of a touch reaches the screen.
    if (rotate || !event.isPrimary) return;
    touched = true;
    const box = display.getBoundingClientRect();
    const at = toGrid(viewport, event.clientX - box.left, event.clientY - box.top);
    if (at) screen.pointer?.({ kind, x: at.x, y: at.y });
    else if (kind !== 'move') screen.pointer?.({ kind: 'leave', x: -1, y: -1 });
    event.preventDefault();
  };
  const handlers: readonly [keyof HTMLElementEventMap, (event: PointerEvent) => void][] = [
    ['pointermove', send('move')],
    ['pointerdown', send('down')],
    ['pointerup', send('up')],
    ['pointerleave', send('leave')],
    ['pointercancel', send('leave')],
  ];
  for (const [name, handler] of handlers) display.addEventListener(name, handler as EventListener);
  const onKey = (event: KeyboardEvent) => {
    touched = true;
    if (!rotate && !staysWithBrowser(event) && screen.key?.(event.key)) event.preventDefault();
  };
  const onWheel = (event: WheelEvent) => {
    touched = true;
    const box = display.getBoundingClientRect();
    const at = toGrid(viewport, event.clientX - box.left, event.clientY - box.top);
    const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const px = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? raw : raw * WHEEL_LINE_PX;
    const delta = (px * GRID_W) / viewport.cssWidth;
    if (!rotate && at && screen.scroll?.({ x: at.x, y: at.y, delta })) event.preventDefault();
  };
  display.addEventListener('wheel', onWheel, { passive: false });
  display.addEventListener('keydown', onKey);
  window.addEventListener('resize', resize);
  resize();
  loadFonts().catch((error: unknown) => console.warn('Gauntlet fonts did not load; using the fallback font.', error));

  let pending: number | null = null;
  let lastDrawn: number | null = null;
  const tick = (timeMs: number) => {
    pending = null;
    if (!running || document.hidden) return;
    pending = requestAnimationFrame(tick);
    if (!frameDue(timeMs, lastDrawn)) return;
    const still = rotate || screen.needsFrame?.(timeMs) === false;
    if (still && !stillDue(timeMs, lastDrawn, touched)) return;
    touched = false;
    lastDrawn = timeMs;
    ctx.setTransform(viewport.frameScale, 0, 0, viewport.frameScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (rotate) {
      fillRect(ctx, FULL, tokens.colors.ink);
      drawBanner(ctx, FULL, 'Turn your phone sideways');
    } else {
      screen.draw(ctx, timeMs);
    }
    if (post) post.draw(frame, crt);
    else if (plain) {
      // Without WebGL: smooth only when the frame is shrunk (D-52), so a stretched frame keeps hard pixels (D-86).
      plain.imageSmoothingEnabled = display.width < frame.width;
      plain.drawImage(frame, 0, 0, display.width, display.height);
    }
  };
  // A hidden tab draws nothing; the loop starts again when the tab is back.
  const onVisibility = () => {
    if (document.hidden) {
      if (pending !== null) cancelAnimationFrame(pending);
      pending = null;
    } else if (running && pending === null) {
      pending = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  onVisibility();

  return {
    announcer,
    show(next) {
      screen = next;
      touched = true;
    },
    setCrt(strength) {
      crt = strength;
      touched = true;
    },
    stop() {
      running = false;
      if (pending !== null) cancelAnimationFrame(pending);
      pending = null;
      document.removeEventListener('visibilitychange', onVisibility);
      for (const [name, handler] of handlers) display.removeEventListener(name, handler as EventListener);
      display.removeEventListener('keydown', onKey);
      display.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', resize);
      announcer.remove();
    },
  };
}
