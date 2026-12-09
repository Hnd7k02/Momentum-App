import { describe, expect, it } from 'vitest';
import { overviewFrom, weekly } from './fixtures/overview';
import { lineRange, lineValues, lineY } from './ExerciseLineChart';

/**
 * A small change must look small in the exercise detail (D160, D163).
 *
 * Until STOP 5b the detail drew bars from the smallest day to the largest,
 * so a fall of a tenth was drawn as a bar a third as high. The owner chose
 * the line at STOP 5b (D175), and the same statements are held for it: a
 * session stands where the exercise's trend up to it puts it, on a scale
 * that reaches 8 % at the least (D180), never on a scale from the smallest
 * value to the largest.
 */
const values = (...kilograms: number[]): number[] => lineValues(overviewFrom(weekly('ex_chest_fly', kilograms)).trends[0]);

describe('a session stands at the exercise\'s trend up to it', () => {
  it('draws the baseline on the zero line, the scale’s reach at the edge and half of it halfway', () => {
    const range = lineRange(values(100, 100, 104, 104));
    expect(range).toEqual({ low: 0, high: 8 });
    // From the top: the zero line is the lower edge of a series that only rises.
    expect(lineY(0, range)).toBe(1);
    expect(lineY(8, range)).toBe(0);
    expect(lineY(4, range)).toBeCloseTo(0.5, 10);
    // A series that reaches twelve percent is drawn to twelve.
    const further = lineRange(values(100, 100, 112, 112));
    expect(further).toEqual({ low: 0, high: 12 });
    expect(lineY(6, further)).toBeCloseTo(0.5, 10);
  });

  it('draws a fall of a tenth as a fall of a tenth', () => {
    const drawn = values(100, 100, 90, 90);
    expect(drawn).toHaveLength(2);
    expect(drawn[1]).toBeCloseTo(-10, 9);
    const range = lineRange(drawn);
    expect(range).toEqual({ low: -12, high: 0 });
    // Ten twelfths of the way down — and never at the lower edge, which is
    // where a scale from the smallest value to the largest put it.
    expect(lineY(drawn[1]!, range)).toBeCloseTo(10 / 12, 9);
    expect(lineY(drawn[1]!, range)).toBeLessThan(0.9);
    // A fall of three percent is a quarter of the way.
    expect(lineY(-3, range)).toBeCloseTo(0.25, 10);
  });

  it('keeps the ratio between any two changes, whatever else the series holds', () => {
    for (const kilograms of [[100, 100, 103, 103, 106, 106], [100, 100, 110, 110, 130, 130], [100, 100, 96, 96, 108, 108]]) {
      const drawn = values(...kilograms);
      const range = lineRange(drawn);
      const zero = lineY(0, range);
      const a = drawn[1]!;
      const b = drawn[drawn.length - 1]!;
      // The distance from the zero line is the change, to scale.
      expect((zero - lineY(a, range)) / (zero - lineY(b, range))).toBeCloseTo(a / b, 10);
    }
  });

  it('keeps a point beyond the range at its edge', () => {
    const range = { low: -8, high: 8 };
    expect(lineY(20, range)).toBe(0);
    expect(lineY(-20, range)).toBe(1);
  });
});
