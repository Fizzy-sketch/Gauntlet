// Checks the path and the stops of the world map against the run. Owner: Tony.
import { describe, expect, it } from 'vitest';
import { runPath } from './run';
import { buildTrack } from './track';
import mapFile from './world-map.json';

const { area, names, path, stops } = mapFile;
const MAX_STEP = 8;

describe('world-map.json', () => {
  it('has one stop for each stop of the run, in the same order', () => {
    expect(stops.map((stop) => stop.id)).toEqual(runPath().map((stop) => stop.id));
  });

  it('puts every stop on a point of the path, further along than the stop before it', () => {
    const points = stops.map((stop) => stop.point);
    for (const point of points) expect(path[point], `point ${point}`).toBeDefined();
    expect(points).toEqual([...points].sort((a, b) => a - b));
    expect(new Set(points).size).toBe(points.length);
  });

  it('keeps the whole path inside the map area', () => {
    for (const [x = -1, y = -1] of path) {
      expect(x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h, `${x},${y}`).toBe(true);
    }
  });

  it('is one unbroken path with no jumps', () => {
    path.forEach(([x = 0, y = 0], i) => {
      const [beforeX = x, beforeY = y] = path[i - 1] ?? [];
      expect(Math.hypot(x - beforeX, y - beforeY), `point ${i}`).toBeLessThanOrEqual(MAX_STEP);
    });
  });

  it('gives the name of each level one place, and keeps every name inside the map area', () => {
    const levels = names.flatMap((name) => (name.level === undefined ? [] : [name.level]));
    expect(levels).toEqual([1, 2, 3, 4]);
    for (const { at } of names) {
      const [x = -1, y = -1] = at;
      expect(x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h, `${x},${y}`).toBe(true);
    }
  });

  it('ends at the world boss', () => {
    expect(stops[stops.length - 1]?.point).toBe(path.length - 1);
  });
});

describe('buildTrack', () => {
  const track = buildTrack(
    [
      [0, 0],
      [3, 4],
      [3, 14],
    ],
    [0, 2],
  );

  it('measures the path and the distance of each stop', () => {
    expect(track.length).toBe(15);
    expect(track.stops).toEqual([0, 15]);
  });

  it('gives the point at a distance along the path', () => {
    expect(track.at(2.5)).toEqual({ x: 1.5, y: 2 });
    expect(track.at(10)).toEqual({ x: 3, y: 9 });
  });

  it('stays on the ends of the path', () => {
    expect(track.at(-5)).toEqual({ x: 0, y: 0 });
    expect(track.at(99)).toEqual({ x: 3, y: 14 });
  });

  it('refuses a stop that is not on the path', () => {
    expect(() => buildTrack([[0, 0]], [3])).toThrow('path point 3');
  });
});
