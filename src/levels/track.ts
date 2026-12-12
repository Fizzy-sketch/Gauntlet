// The path of the world map as a line you can walk: a distance along it gives a point. Owner: Tony.

export interface TrackPoint {
  readonly x: number;
  readonly y: number;
}

export interface Track {
  readonly length: number;
  readonly stops: readonly number[];
  at(distance: number): TrackPoint;
}

export function buildTrack(points: readonly (readonly number[])[], stopPoints: readonly number[]): Track {
  const spots = points.map(([x = 0, y = 0]) => ({ x, y }));
  const marks: number[] = [];
  let walked = 0;
  spots.forEach((spot, i) => {
    const before = spots[i - 1];
    if (before) walked += Math.hypot(spot.x - before.x, spot.y - before.y);
    marks.push(walked);
  });
  const first = spots[0];
  if (!first) throw new Error('The path has no points');
  const last = spots[spots.length - 1] ?? first;
  const stops = stopPoints.map((index) => {
    const mark = marks[index];
    if (mark === undefined)
      throw new Error(`A stop points at path point ${index}, but the path has ${spots.length} points`);
    return mark;
  });

  return {
    length: walked,
    stops,
    at(distance) {
      if (distance <= 0) return first;
      for (let i = 1; i < spots.length; i++) {
        const end = marks[i] ?? 0;
        if (end < distance) continue;
        const start = marks[i - 1] ?? 0;
        const a = spots[i - 1] ?? first;
        const b = spots[i] ?? last;
        const share = end === start ? 0 : (distance - start) / (end - start);
        return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
      }
      return last;
    },
  };
}
