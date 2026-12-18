// The lock after a press that spends or sells: the key stays down and grey for a moment, and a second press does nothing. Owner: Cameron (lead).

export const PRESS_LOCK_MS = 400;

export interface PressLock {
  // True when the press may act. Every press, dropped or not, starts the lock again, so quick presses act once.
  press(id: string): boolean;
  // The key whose press started the lock, while the lock lasts.
  held(id: string): boolean;
  active(): boolean;
}

export function createPressLock(ms = PRESS_LOCK_MS, clock: () => number = () => performance.now()): PressLock {
  let until = Number.NEGATIVE_INFINITY;
  let last = '';
  return {
    press(id) {
      const t = clock();
      const ready = t >= until;
      until = t + ms;
      if (ready) last = id;
      return ready;
    },
    held: (id) => last === id && clock() < until,
    active: () => clock() < until,
  };
}
