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
const FULL = { x: 0, y: 0, w: GRID_W, h: GRID_H };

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
  const announcer = createAnnouncer(display);

  const resize = () => {
    viewport = fitViewport(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    rotate = needsRotation(window.innerWidth, window.innerHeight);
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
    if (rotate) return;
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
    if (!rotate && !staysWithBrowser(event) && screen.key?.(event.key)) event.preventDefault();
  };
  const onWheel = (event: WheelEvent) => {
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

  const tick = (timeMs: number) => {
    if (!running) return;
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
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  return {
    announcer,
    show(next) {
      screen = next;
    },
    setCrt(strength) {
      crt = strength;
    },
    stop() {
      running = false;
      for (const [name, handler] of handlers) display.removeEventListener(name, handler as EventListener);
      display.removeEventListener('keydown', onKey);
      display.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', resize);
      announcer.remove();
    },
  };
}
