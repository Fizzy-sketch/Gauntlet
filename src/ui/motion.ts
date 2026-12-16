// The reduced motion setting: the player's choice when there is one, and what the browser asks for when there is none (DESIGN.md, Motion, rule 5). Owner: Cameron (lead).
const KEY = 'gauntlet.reduced-motion';
let chosen: boolean | null | undefined;

function saved(): boolean | null {
  try {
    const value = globalThis.localStorage?.getItem(KEY);
    return value === null || value === undefined ? null : value === '1';
  } catch {
    return null;
  }
}

export function reducedMotion(): boolean {
  if (chosen === undefined) chosen = saved();
  if (chosen !== null) return chosen;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Keeps the choice for the next visit when the browser can; `null` goes back to what the browser asks for. */
export function setReducedMotion(on: boolean | null): void {
  chosen = on;
  try {
    if (on === null) globalThis.localStorage?.removeItem(KEY);
    else globalThis.localStorage?.setItem(KEY, on ? '1' : '0');
  } catch {
    // A browser that cannot save keeps the choice until the page closes.
  }
}
