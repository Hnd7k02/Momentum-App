import { describe, expect, it } from 'vitest';
import { smoothPath } from './smoothPath';

type Point = { x: number; y: number };

/** The curve of the path, read back and walked in small steps. */
function walk(points: readonly Point[]): Point[] {
  const segments = [...smoothPath(points, 9).matchAll(/C(\S+) (\S+) (\S+) (\S+) (\S+) (\S+)/g)].map((match) => match.slice(1).map(Number));
  return segments.flatMap(([x1, y1, x2, y2, x, y], index) => {
    const from = points[index]!;
    return Array.from({ length: 51 }, (_, step) => {
      const t = step / 50;
      const mix = (a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;
      return { x: mix(from.x, x1!, x2!, x!), y: mix(from.y, y1!, y2!, y!) };
    });
  });
}

const line = (...values: number[]): Point[] => values.map((y, x) => ({ x: x * 10, y }));

describe('the curve of the charts', () => {
  it('passes through every point', () => {
    const points = line(0, 4, 3, 7, 7, 2);
    const drawn = [...smoothPath(points).matchAll(/(\S+) (\S+)(?= C|$)/g)].map((match) => match.slice(1).map((n) => Number(n.replace('M', ''))));
    expect(drawn).toEqual(points.map((point) => [point.x, point.y]));
  });

  it('never leaves the height between two neighbours', () => {
    for (const values of [[0, 4, 3, 7, 7, 2], [0, 0.1, 9, 9.1], [5, 5, 5], [0, -8, 8, -8], [0, 1, 1.1, 6, 6, 12, 0]]) {
      const points = line(...values);
      const curve = walk(points);
      points.slice(1).forEach((point, index) => {
        const from = points[index]!;
        for (const { y } of curve.slice(index * 51, (index + 1) * 51)) {
          expect(y).toBeGreaterThanOrEqual(Math.min(from.y, point.y) - 1e-6);
          expect(y).toBeLessThanOrEqual(Math.max(from.y, point.y) + 1e-6);
        }
      });
    }
  });

  it('draws a steady rise as a straight line, not as stairs', () => {
    for (const { x, y } of walk(line(0, 2, 4, 6))) expect(y).toBeCloseTo(x / 5, 6);
  });

  it('is nothing without a point, and a start with one', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([{ x: 0, y: 1 }])).toBe('M0.00 1.00');
  });
});
