// How an enemy moves in a fight: an idle motion for its kind, a lunge when it acts and a shake when it is hit. The timings and distances are those of the sketches of Cameron (aqua) (docs/VENDORS.md, Animations). Owner: Cameron (lead).
export const MOTIONS = ['bob', 'hover', 'sway', 'hum', 'hop', 'breathe'] as const;
export type Motion = (typeof MOTIONS)[number];

export interface Shift {
  readonly x: number;
  readonly y: number;
}

export const SHAKE_MS = 400;
const STILL: Shift = { x: 0, y: 0 };
const LARGE = 64;
const HUGE = 128;
const HOP = { every: 1.6, air: 0.5, height: 4 };
const HUM = { every: 1.8, buzz: 0.25, step: 0.06 };
const SHAKE_STEP_MS = 50;
const LUNGE = 4;
const SWAY_BENDS = 6;

export function isMotion(value: string): value is Motion {
  return MOTIONS.some((motion) => motion === value);
}

// A step of the motion, in dp, is 3 pixels of the sketch page: one pixel of a small enemy, which that page shows at three times its size.
export function motionUnit(size: number): number {
  if (size > HUGE) return 3;
  return size > LARGE ? 2 : 1;
}

// The sway is not here: it bends the picture row by row (swayShift).
export function idleShift(motion: Motion, seconds: number, unit: number): Shift {
  if (motion === 'bob') return { x: 0, y: Math.round(Math.sin(seconds * 5)) * unit };
  if (motion === 'breathe') return { x: 0, y: Math.round(Math.sin(seconds * 2.4) * 0.6) * unit };
  if (motion === 'hover') return { x: 0, y: Math.round(Math.sin(seconds * 3) * 2) * unit };
  if (motion === 'hop') {
    const hop = (seconds % HOP.every) / HOP.air;
    return hop < 1 ? { x: 0, y: -Math.round(Math.sin(hop * Math.PI) * HOP.height) * unit } : STILL;
  }
  if (motion === 'hum') {
    const buzzing = seconds % HUM.every < HUM.buzz && Math.floor(seconds / HUM.step) % 2 === 1;
    return buzzing ? { x: unit, y: 0 } : STILL;
  }
  return STILL;
}

// The top of the picture leans the most and its foot stays in place.
export function swayShift(seconds: number, row: number, height: number, unit: number): number {
  const at = Math.min(Math.max(row, 0), height);
  const lean = 1 - at / height;
  return Math.round(Math.sin(seconds * 3 + at / (height / SWAY_BENDS)) * 1.5 * lean) * unit;
}

// Toward the player, who is below the enemy. progress goes from 0 to 1.
export function lungeDrop(progress: number, unit: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  return Math.round(Math.sin(progress * Math.PI) * LUNGE) * unit;
}

export function shakeShift(ms: number, unit: number): number {
  if (ms < 0 || ms >= SHAKE_MS) return 0;
  return Math.floor(ms / SHAKE_STEP_MS) % 2 === 1 ? unit : -unit;
}
