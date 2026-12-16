// Plans the round of a roamer: a figure that walks between spots on a drawn map, with a seed setting where it goes next, how long it stays and what it does there. The plan depends only on the data, so the map is still drawn from the time alone. Owner: Tony.
import type { RoamerFile } from './assets';

export type Point = readonly [number, number];

export interface Step {
  readonly clip: string;
  readonly startMs: number;
  readonly endMs: number;
  readonly clipSpanMs: number;
  readonly from: Point;
  readonly to: Point;
  readonly west: boolean;
}

export interface Round {
  readonly steps: readonly Step[];
  readonly totalMs: number;
}

export interface Shown {
  readonly clip: string;
  readonly clipMs: number;
  readonly x: number;
  readonly y: number;
  readonly west: boolean;
}

const SECOND = 1000;
const LONG_STAY = 0.4;
const EARLY_LOOK = 0.5;

// The linear congruential generator of Numerical Recipes: small, and the same on every machine.
function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function planRound(file: RoamerFile, clipMs: (id: string) => number): Round {
  const roll = dice(file.seed);
  const pick = <T>(from: readonly T[]): T | undefined => from[Math.floor(roll() * from.length)];
  const pointOf = (index: number): Point => {
    const [x = 0, y = 0] = file.spots[index]?.at ?? [];
    return [x, y];
  };
  const steps: Step[] = [];
  let clock = 0;
  let here = 0;
  let before = -1;
  let west = false;
  let lastAct = '';

  // A walk ends on a beat of its clip, where the figure is nearest to its standing pose, so that the next clip joins it.
  const beatMs = clipMs(file.walk) / file.beats;
  const add = (clip: string, ms: number, from: Point, to: Point): void => {
    const clipSpanMs = clip === file.walk ? Math.max(1, Math.round(ms / beatMs)) * beatMs : ms;
    steps.push({ clip, startMs: clock, endMs: clock + ms, clipSpanMs, from, to, west });
    clock += ms;
  };
  const stand = (clip: string): void => add(clip, clipMs(clip), pointOf(here), pointOf(here));
  const turn = (): void => {
    stand(file.turn);
    west = !west;
  };
  const act = (): void => {
    const acts = file.spots[here]?.acts ?? [];
    const fresh = acts.filter((id) => id !== lastAct);
    const chosen = pick(fresh.length ? fresh : acts);
    if (chosen === undefined) return;
    stand(chosen);
    lastAct = chosen;
  };

  for (let visit = 0; visit < file.visits; visit++) {
    const last = visit === file.visits - 1;
    const open = file.spots
      .map((_, index) => index)
      .filter((index) => index !== here && index !== before && (index !== 0 || visit < file.visits - 2));
    const next = last ? 0 : (pick(open) ?? 0);
    if (next === here) continue;
    const from = pointOf(here);
    const to = pointOf(next);
    if (to[0] !== from[0] && to[0] < from[0] !== west) turn();
    add(file.walk, (Math.hypot(to[0] - from[0], to[1] - from[1]) / file.pace) * SECOND, from, to);
    before = here;
    here = next;
    if (roll() < EARLY_LOOK) stand(file.idle);
    act();
    stand(file.idle);
    if (roll() < LONG_STAY) {
      stand(file.idle);
      act();
    }
  }
  if (west) turn();
  return { steps, totalMs: clock };
}

export function shownAt(round: Round, timeMs: number): Shown | undefined {
  if (round.totalMs <= 0) return undefined;
  const at = ((timeMs % round.totalMs) + round.totalMs) % round.totalMs;
  const step = round.steps.find((entry) => at >= entry.startMs && at < entry.endMs);
  if (!step) return undefined;
  const done = (at - step.startMs) / (step.endMs - step.startMs);
  return {
    clip: step.clip,
    clipMs: done * step.clipSpanMs,
    x: step.from[0] + (step.to[0] - step.from[0]) * done,
    y: step.from[1] + (step.to[1] - step.from[1]) * done,
    west: step.west,
  };
}
