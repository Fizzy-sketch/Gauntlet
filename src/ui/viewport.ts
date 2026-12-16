// Fits the 640x360 design grid to any window (DESIGN.md, Layout and O-13). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';

export const GRID_W = tokens.grid.width;
export const GRID_H = tokens.grid.height;

// The frame is copied whole into WebGL every frame, so it stays small; the CRT pass keeps it sharp when stretched (D-86).
const MAX_FRAME_SCALE = 2;

export interface Viewport {
  readonly frameScale: number;
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly left: number;
  readonly top: number;
  readonly deviceWidth: number;
  readonly deviceHeight: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export function fitViewport(windowWidth: number, windowHeight: number, pixelRatio: number): Viewport {
  const cssPerDp = Math.min(windowWidth / GRID_W, windowHeight / GRID_H);
  const cssWidth = Math.max(1, Math.floor(GRID_W * cssPerDp));
  const cssHeight = Math.max(1, Math.floor(GRID_H * cssPerDp));
  const devicePerDp = cssPerDp * pixelRatio;
  return {
    frameScale: Math.min(MAX_FRAME_SCALE, Math.max(1, Math.ceil(devicePerDp - 0.001))),
    cssWidth,
    cssHeight,
    left: Math.floor((windowWidth - cssWidth) / 2),
    top: Math.floor((windowHeight - cssHeight) / 2),
    deviceWidth: Math.max(1, Math.round(cssWidth * pixelRatio)),
    deviceHeight: Math.max(1, Math.round(cssHeight * pixelRatio)),
  };
}

export function needsRotation(windowWidth: number, windowHeight: number): boolean {
  return windowHeight > windowWidth;
}

export function toGrid(viewport: Viewport, canvasX: number, canvasY: number): Point | null {
  const x = (canvasX / viewport.cssWidth) * GRID_W;
  const y = (canvasY / viewport.cssHeight) * GRID_H;
  if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return null;
  return { x, y };
}
