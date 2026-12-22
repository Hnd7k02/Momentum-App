import { describe, expect, it } from 'vitest';
import {
  SPARK_HEIGHT,
  SPARK_SCALE,
  SPARK_WIDTH,
  SPARK_WIDTH_NARROW,
  sparkPoints,
  sparkY,
} from './Sparkline';

/**
 * The row chart's geometry (contract §6): 84 × 26, 64 × 26 on a narrow
 * phone, and one scale for every row of a list — −8 % to +8 %, zero in the
 * middle (D163, D180).
 *
 * A row once scaled to its own minimum and maximum, "the same shape at any
 * magnitude". The contract's rule is the opposite, and the tests below pin
 * it as tightly: a small change must look small.
 */
describe('sparkPoints', () => {
  it('has the contract\'s sizes', () => {
    expect([SPARK_WIDTH, SPARK_WIDTH_NARROW, SPARK_HEIGHT]).toEqual([84, 64, 26]);
  });

  it('spreads the points evenly and puts the first and last on the margins', () => {
    expect(sparkPoints([0, 4, 8]).map((p) => p.x)).toEqual([1.5, 42, 82.5]);
    expect(sparkPoints([0, 4, 8], SPARK_WIDTH_NARROW).map((p) => p.x)).toEqual([1.5, 32, 62.5]);
  });

  it('puts zero on the middle line and ±8 % on the edges', () => {
    expect(SPARK_SCALE).toBe(8);
    expect(sparkY(0)).toBe(SPARK_HEIGHT / 2);
    expect(sparkY(8)).toBe(2); // a gain reaches the top, the line's own width inside the box
    expect(sparkY(-8)).toBe(24); // a loss the bottom
    expect(sparkY(4)).toBe(7.5); // and half the change is half the way
    expect(sparkY(-2)).toBe(15.75);
  });

  it('shares one scale between rows: a small change looks small', () => {
    const small = sparkPoints([0, 0.5, 1]);
    const large = sparkPoints([0, 4, 8]);
    expect(small).not.toEqual(large);
    const rise = (points: { y: number }[]) => points[0]!.y - points[points.length - 1]!.y;
    expect(rise(small)).toBeCloseTo(1.375, 10); // +1 % climbs an eighth of the half height
    expect(rise(large)).toBe(11); // +8 % climbs all of it
    // +3 % and +7 % are told apart by five and a half pixels.
    expect(sparkY(3) - sparkY(7)).toBe(5.5);
  });

  it('leaves what goes beyond 8 % standing at the edge, never outside the box', () => {
    const points = sparkPoints([0, 30, 78, -60]);
    expect(points.map((p) => p.y)).toEqual([13, 2, 2, 24]);
    expect(points.every((p) => p.y >= 2 && p.y <= SPARK_HEIGHT - 2)).toBe(true);
    expect(points.every((p) => p.x >= 1.5 && p.x <= SPARK_WIDTH - 1.5)).toBe(true);
  });

  it('draws a series with no span flat at its own value — on the zero line when it holds', () => {
    expect(sparkPoints([0, 0]).every((p) => p.y === 13)).toBe(true);
    expect(sparkPoints([4, 4, 4]).every((p) => p.y === 7.5)).toBe(true);
    expect(sparkPoints([-2, -2, -2, -2]).every((p) => p.y === 15.75)).toBe(true);
  });

  it('places a single observation in the middle of the width, at the height of its value', () => {
    expect(sparkPoints([0])).toEqual([{ x: 42, y: 13 }]);
    expect(sparkPoints([])).toEqual([]);
  });
});
