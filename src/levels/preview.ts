// Levels workbench: every art asset, moving, at the size the player sees, with its checks. Owner: Tony. Open with npm run dev at /src/levels/preview.html
import tokens from '../../design/tokens.json';
import {
  ASSETS,
  type Asset,
  biomes,
  checkEntry,
  checkPixels,
  decodePng,
  drawFrame,
  frameAt,
  KINDS,
  loadSprite,
  type Sprite,
} from './assets';
import levelsFile from './levels.json';

const ZOOMS = [2, 4, 6, 8];
const START_ZOOM = 6;
const PLAYER_SCALES = [1, 2];
const STRIP_SCALE = 3;
const MARGIN = 3;
const MAX_VIEW = 640;
const ALL = 'all';

type Backdrop = 'ground' | 'ground-tile' | 'water-tile' | 'ink' | 'paper';
const BACKDROPS: readonly { id: Backdrop; label: string }[] = [
  { id: 'ground', label: 'Ground color' },
  { id: 'ground-tile', label: 'Ground tiles' },
  { id: 'water-tile', label: 'Water tiles' },
  { id: 'ink', label: 'Ink' },
  { id: 'paper', label: 'Paper' },
];

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} is missing from the page`);
  return found;
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

const state = {
  biome: ALL,
  kind: ALL,
  backdrop: 'ground' as Backdrop,
  zoom: START_ZOOM,
  playing: true,
  anchor: false,
  heldAt: 0,
};
const sprites = new Map<string, Sprite>();
const cards = new Map<string, { root: HTMLElement; paint: (timeMs: number) => void }>();

function fieldOf(biome: string): string {
  const level = levelsFile.levels.find((entry) => entry.biome === biome);
  const fields: Record<string, string> = tokens.colors.field;
  return (level && fields[`${level.field}-dark`]) || tokens.colors.surface;
}

function tileOf(biome: string, kind: 'ground-tile' | 'water-tile'): Sprite | undefined {
  return [...sprites.values()].find((sprite) => sprite.asset.biome === biome && sprite.asset.kind === kind);
}

function paintBehind(ctx: CanvasRenderingContext2D, asset: Asset, scale: number, timeMs: number): void {
  const { width, height } = ctx.canvas;
  const flat =
    state.backdrop === 'ink'
      ? tokens.colors.ink
      : state.backdrop === 'paper'
        ? tokens.colors.paper
        : fieldOf(asset.biome);
  ctx.fillStyle = flat;
  ctx.fillRect(0, 0, width, height);
  if (state.backdrop !== 'ground-tile' && state.backdrop !== 'water-tile') return;
  const tile = tileOf(asset.biome, state.backdrop);
  if (!tile) return;
  const frame = frameAt(tile.asset, timeMs);
  for (let y = 0; y < height; y += tile.asset.frameH * scale) {
    for (let x = 0; x < width; x += tile.asset.frameW * scale) drawFrame(ctx, tile, frame, x, y, scale);
  }
}

function paintAnchor(ctx: CanvasRenderingContext2D, asset: Asset, scale: number, margin: number): void {
  const [x = 0, y = 0] = asset.anchor;
  ctx.fillStyle = tokens.colors.damage.base;
  ctx.fillRect((margin + x) * scale, margin * scale, 1, asset.frameH * scale);
  ctx.fillRect(margin * scale, (margin + y) * scale, asset.frameW * scale, 1);
}

function view(
  asset: Asset,
  scale: number,
  margin: number,
  caption: string,
): { figure: HTMLElement; paint: (timeMs: number) => void } {
  const canvas = make('canvas');
  canvas.width = (asset.frameW + margin * 2) * scale;
  canvas.height = (asset.frameH + margin * 2) * scale;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${asset.id} at ${caption}`);
  const ctx = context(canvas);
  const figure = make('figure');
  figure.append(canvas, make('figcaption', caption));
  const paint = (timeMs: number): void => {
    const sprite = sprites.get(asset.id);
    paintBehind(ctx, asset, scale, timeMs);
    if (sprite) drawFrame(ctx, sprite, frameAt(asset, timeMs), margin * scale, margin * scale, scale);
    if (state.anchor && margin === MARGIN) paintAnchor(ctx, asset, scale, margin);
  };
  return { figure, paint };
}

function strip(asset: Asset): { figure: HTMLElement; paint: (timeMs: number) => void } {
  const canvas = make('canvas');
  const scale = Math.max(1, Math.min(STRIP_SCALE, Math.floor(MAX_VIEW / asset.frameW)));
  canvas.width = (asset.frameW + 1) * asset.frames * scale;
  canvas.height = asset.frameH * scale;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `All ${asset.frames} frames of ${asset.id}`);
  const ctx = context(canvas);
  const figure = make('figure', '', 'strip');
  figure.append(canvas, make('figcaption', asset.frames > 1 ? `all ${asset.frames} frames` : '1 frame, no animation'));
  const paint = (timeMs: number): void => {
    const sprite = sprites.get(asset.id);
    paintBehind(ctx, asset, scale, timeMs);
    if (!sprite) return;
    for (let frame = 0; frame < asset.frames; frame++)
      drawFrame(ctx, sprite, frame, frame * (asset.frameW + 1) * scale, 0, scale);
  };
  return { figure, paint };
}

async function problemsOf(asset: Asset): Promise<string[]> {
  const entry = checkEntry(asset);
  if (!asset.url) return [...entry, `The file ${asset.file} is not in the folder ${asset.biome}.`];
  const bytes = new Uint8Array(await (await fetch(asset.url)).arrayBuffer());
  return [...entry, ...checkPixels(asset, await decodePng(bytes))];
}

function card(asset: Asset): { root: HTMLElement; paint: (timeMs: number) => void } {
  const root = make('article');
  const timing = asset.frames > 1 ? `${asset.frames} frames at ${asset.fps} a second` : 'still';
  root.append(make('h2', asset.id), make('p', `${asset.kind}, ${asset.frameW}x${asset.frameH}, ${timing}`));
  const views = make('div', '', 'views');
  const zoom = Math.max(1, Math.min(state.zoom, Math.floor(MAX_VIEW / asset.frameW)));
  const small = PLAYER_SCALES.filter((scale) => scale < zoom);
  const parts = [view(asset, zoom, MARGIN, `${zoom}x`), ...small.map((scale) => view(asset, scale, 1, `${scale}x`))];
  views.append(...parts.map((part) => part.figure));
  const frames = strip(asset);
  const result = make('ul', '', 'check');
  result.append(make('li', 'Checking...'));
  root.append(views, frames.figure, result);
  if (asset.notes) root.append(make('p', asset.notes, 'notes'));

  problemsOf(asset)
    .catch((error: unknown) => [`The checks could not run: ${String(error)}`])
    .then((problems) => {
      result.replaceChildren(...(problems.length ? problems : ['All checks pass.']).map((line) => make('li', line)));
      result.classList.toggle('bad', problems.length > 0);
      root.dataset.bad = String(problems.length > 0);
      summarize();
    });

  return {
    root,
    paint(timeMs) {
      for (const part of parts) part.paint(timeMs);
      frames.paint(timeMs);
    },
  };
}

function shown(): readonly Asset[] {
  return ASSETS.filter(
    (asset) =>
      (state.biome === ALL || asset.biome === state.biome) && (state.kind === ALL || asset.kind === state.kind),
  );
}

function summarize(): void {
  const list = shown();
  const bad = list.filter((asset) => cards.get(asset.id)?.root.dataset.bad === 'true').length;
  need<HTMLElement>('#summary').textContent = `${list.length} assets shown, ${bad} with problems`;
}

function rebuild(): void {
  cards.clear();
  const list = shown();
  for (const asset of list) cards.set(asset.id, card(asset));
  const nothing = make(
    'p',
    'No assets match. Add a sheet and a manifest entry to src/levels/assets/<biome>/. See docs/LEVEL_ART.md.',
  );
  need<HTMLElement>('#cards').replaceChildren(
    ...(list.length ? [...cards.values()].map((entry) => entry.root) : [nothing]),
  );
  summarize();
}

function fill(select: HTMLSelectElement, options: readonly { value: string; label: string }[], value: string): void {
  select.replaceChildren(
    ...options.map((option) => {
      const el = make('option', option.label);
      el.value = option.value;
      return el;
    }),
  );
  select.value = value;
}

function toggle(button: HTMLButtonElement, on: boolean, label?: string): void {
  button.setAttribute('aria-pressed', String(on));
  if (label) button.textContent = label;
}

function wire(): void {
  const biome = need<HTMLSelectElement>('#biome');
  const kind = need<HTMLSelectElement>('#kind');
  const backdrop = need<HTMLSelectElement>('#backdrop');
  const zoom = need<HTMLSelectElement>('#zoom');
  const play = need<HTMLButtonElement>('#play');
  const anchor = need<HTMLButtonElement>('#anchor');
  const named = (id: string): string => levelsFile.levels.find((level) => level.biome === id)?.name ?? id;
  fill(biome, [{ value: ALL, label: 'All' }, ...biomes().map((id) => ({ value: id, label: named(id) }))], state.biome);
  fill(kind, [{ value: ALL, label: 'All' }, ...KINDS.map((id) => ({ value: id, label: id }))], state.kind);
  fill(
    backdrop,
    BACKDROPS.map((entry) => ({ value: entry.id, label: entry.label })),
    state.backdrop,
  );
  fill(
    zoom,
    ZOOMS.map((value) => ({ value: String(value), label: `${value}x` })),
    String(state.zoom),
  );

  biome.addEventListener('change', () => {
    state.biome = biome.value;
    rebuild();
  });
  kind.addEventListener('change', () => {
    state.kind = kind.value;
    rebuild();
  });
  backdrop.addEventListener('change', () => {
    state.backdrop = BACKDROPS.find((entry) => entry.id === backdrop.value)?.id ?? 'ground';
  });
  zoom.addEventListener('change', () => {
    state.zoom = Number(zoom.value);
    rebuild();
  });
  play.addEventListener('click', () => {
    state.playing = !state.playing;
    state.heldAt = performance.now();
    toggle(play, state.playing, state.playing ? 'Playing' : 'Paused');
  });
  anchor.addEventListener('click', () => {
    state.anchor = !state.anchor;
    toggle(anchor, state.anchor);
  });

  const tabs = [need<HTMLButtonElement>('#tab-assets'), need<HTMLButtonElement>('#tab-frame')];
  const panels = [need<HTMLElement>('#panel-assets'), need<HTMLElement>('#panel-frame')];
  const stage = need<HTMLIFrameElement>('#stage');
  const show = (index: number): void => {
    for (const [i, tab] of tabs.entries()) {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      const panel = panels[i];
      if (panel) panel.hidden = i !== index;
    }
    need<HTMLElement>('#controls').hidden = index !== 0;
    const picked = state.biome === ALL ? (biomes()[0] ?? '') : state.biome;
    if (index === 1) stage.src = `./frame.html?screen=art&biome=${encodeURIComponent(picked)}`;
  };
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener('click', () => show(i));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const next = (i + 1) % tabs.length;
      show(next);
      tabs[next]?.focus();
    });
  }
}

function tick(timeMs: number): void {
  const at = state.playing ? timeMs : state.heldAt;
  for (const entry of cards.values()) entry.paint(at);
  requestAnimationFrame(tick);
}

wire();
rebuild();
requestAnimationFrame(tick);
for (const asset of ASSETS) {
  loadSprite(asset)
    .then((sprite) => sprites.set(asset.id, sprite))
    .catch((error: unknown) => console.warn(String(error)));
}
