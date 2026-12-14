// The numbers of a scroll bar that the screen draws itself, for a list that opens at its newest line, at the bottom. Owner: Cameron (lead).
export interface ScrollBar {
  readonly top: number;
  readonly h: number;
}

const MIN_THUMB = 12;

export function maxScroll(content: number, view: number): number {
  return Math.max(0, content - view);
}

export function clampScroll(fromBottom: number, content: number, view: number): number {
  return Math.max(0, Math.min(maxScroll(content, view), fromBottom));
}

// The thumb inside a track of the given height. There is no thumb when the whole list fits.
export function scrollBar(content: number, view: number, fromBottom: number, track: number): ScrollBar | null {
  const most = maxScroll(content, view);
  if (most === 0) return null;
  const h = Math.max(MIN_THUMB, Math.round((track * view) / content));
  const up = clampScroll(fromBottom, content, view) / most;
  return { top: Math.round((track - h) * (1 - up)), h };
}

// How far the list is scrolled up when the top of the thumb is dragged to a place in the track.
export function scrollAt(thumbTop: number, content: number, view: number, track: number): number {
  const bar = scrollBar(content, view, 0, track);
  if (!bar || track === bar.h) return 0;
  const up = 1 - Math.max(0, Math.min(1, thumbTop / (track - bar.h)));
  return Math.round(up * maxScroll(content, view));
}
