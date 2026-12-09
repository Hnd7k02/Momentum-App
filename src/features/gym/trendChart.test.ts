import { describe, expect, it } from 'vitest';
import type { DateKey } from '../../core/dates';
import {
  CHART_SCALE,
  CHART_STEP,
  CHART_VALUE,
  chartPath,
  chartPoints,
  chartRange,
  chartReach,
  chartTicks,
  chartY,
  endValueBelow,
  type ChartPoint,
} from './trendChart';

const day = (key: string) => key as DateKey;
const point = (date: string, value: number) => ({ date: day(date), value });

describe('the scale of the muscle detail\'s chart (contract §6, D180)', () => {
  it('reaches 8 % at the least — the change at which a rise on the body is full', () => {
    expect(CHART_SCALE).toBe(8);
    expect(chartReach([])).toBe(8);
    expect(chartReach([0.4, -1.2, 7.9])).toBe(8);
    expect(chartReach([8])).toBe(8);
  });

  it('widens in steps of four where a line goes further, and cuts nothing off', () => {
    expect(CHART_STEP).toBe(4);
    expect(chartReach([8.1])).toBe(12);
    expect(chartReach([-11.9, 3])).toBe(12);
    expect(chartReach([12])).toBe(12);
    expect(chartReach([-12.1])).toBe(16);
    expect(chartReach([31])).toBe(32);
  });

  it('stands on its zero line where a line only rises, and hangs from it where it only falls', () => {
    expect(chartRange([0, 2, 6.1])).toEqual({ low: 0, high: 8 });
    expect(chartRange([0, -2.4])).toEqual({ low: -8, high: 0 });
    // Nothing but the baseline: an empty plot above nought.
    expect(chartRange([0])).toEqual({ low: 0, high: 8 });
    expect(chartRange([])).toEqual({ low: 0, high: 8 });
  });

  it('has the zero line in the middle where a line does both', () => {
    const range = chartRange([0, 1.5, -0.9]);
    expect(range).toEqual({ low: -8, high: 8 });
    expect(chartY(0, range)).toBe(0.5);
    expect(chartY(8, range)).toBe(0);
    expect(chartY(-8, range)).toBe(1);
  });

  it('is linear in the change, and a value never leaves the plot', () => {
    const range = { low: 0, high: 8 };
    expect(chartY(0, range)).toBe(1);
    expect(chartY(4, range)).toBe(0.5);
    expect(chartY(6, range)).toBe(0.25);
    expect(chartY(9, range)).toBe(0);
    expect(chartY(-3, range)).toBe(1);
  });
});

describe('the line in the plot', () => {
  const from = day('2026-09-10');
  const to = day('2026-12-10');
  const range = { low: 0, high: 8 };

  it('puts a point where its day is: time runs evenly from the first day of the range to today', () => {
    const points = chartPoints([point('2026-09-10', 0), point('2026-10-25', 4), point('2026-12-10', 8)], from, to, range);
    expect(points.map((p) => p.x)).toEqual([0, 45 / 91, 1]);
    expect(points.map((p) => p.y)).toEqual([1, 0.5, 0]);
    expect(points.map((p) => p.date)).toEqual(['2026-09-10', '2026-10-25', '2026-12-10']);
  });

  it('lets a line that comes from before the range enter at the left edge, at the value it has there', () => {
    // From 2 % on 31 August to 4 % on 20 September: ten of twenty days gone on 10 September.
    const points = chartPoints([point('2026-07-01', 1), point('2026-08-31', 2), point('2026-09-20', 4), point('2026-12-10', 6)], from, to, range);
    expect(points).toHaveLength(3);
    expect(points[0]).toMatchObject({ x: 0, date: from, value: 3 });
    expect(points[0]!.y).toBe(chartY(3, range));
    expect(points[1]).toMatchObject({ date: '2026-09-20', value: 4 });
  });

  it('draws nothing of a line that ended before the range', () => {
    expect(chartPoints([point('2026-07-01', 1), point('2026-08-31', 2)], from, to, range)).toEqual([]);
  });

  it('passes level through every point, so it never overshoots a neighbour', () => {
    const points: ChartPoint[] = [
      { x: 0, y: 1, date: from, value: 0 },
      { x: 0.5, y: 0.25, date: day('2026-10-25'), value: 6 },
      { x: 1, y: 0.5, date: to, value: 4 },
    ];
    // Each curve's handles lie at its two ends' heights, halfway between them.
    expect(chartPath(points)).toBe('M0.00 100.00 C25.00 100.00 25.00 25.00 50.00 25.00 C75.00 25.00 75.00 50.00 100.00 50.00');
    expect(chartPath([])).toBe('');
    expect(chartPath(points.slice(0, 1))).toBe('M0.00 100.00');
  });
});

describe('the value beside the end point', () => {
  // A plot from −8 % to +8 %: nought in the middle.
  const range = { low: -8, high: 8 };
  const through = (...values: number[]): ChartPoint[] =>
    values.map((value, index) => ({ x: values.length === 1 ? 1 : index / (values.length - 1), y: chartY(value, range), date: day('2026-12-10'), value }));

  it('stands away from the zero line: above an end over nought, below one under it', () => {
    expect(endValueBelow(through(0, 2, 4))).toBe(false);
    // The check profile's shoulders: down to −2,4 % and level there — above, it would stand on the zero line.
    expect(endValueBelow(through(0, 0, -2.4, -2.4))).toBe(true);
    expect(endValueBelow(through(0, -1, -3))).toBe(true);
  });

  it('stands below a line that falls to an end over nought: above, it would stand on the line', () => {
    expect(endValueBelow(through(0, 5, 3))).toBe(true);
  });

  it('stands above a line that rises to an end under nought, for the same reason', () => {
    expect(endValueBelow(through(0, -5, -3))).toBe(false);
  });

  it('stands below the end of a line that crosses nought on its way down', () => {
    // The check profile's back: level at +1,5 %, then down to −0,9 %.
    expect(endValueBelow(through(0, 1.5, 1.5, -0.9))).toBe(true);
  });

  it('takes a line for level that ends less steeply than a twenty-fifth of the plot', () => {
    expect(CHART_VALUE.LEVEL).toBe(0.04);
    // 16 % of height for 16 points of change: 0.6 points are 0.0375 of the plot.
    expect(endValueBelow(through(0, 3.6, 3))).toBe(false);
    expect(endValueBelow(through(0, 3.7, 3))).toBe(true);
    expect(endValueBelow(through(0, -3.6, -3))).toBe(true);
    expect(endValueBelow(through(0, -3.7, -3))).toBe(false);
  });

  it('keeps inside the plot at either edge, whatever the line does', () => {
    expect(CHART_VALUE.EDGE).toBe(0.2);
    // Near the top: below, though the line rises to its end.
    expect(endValueBelow(through(0, 4, 7))).toBe(true);
    // Near the bottom: above, though the line falls to its end.
    expect(endValueBelow(through(0, -4, -7))).toBe(false);
    // A plot that stands on its zero line: a small rise is near the lower edge.
    expect(endValueBelow([{ x: 0, y: 1, date: day('2026-11-01'), value: 0 }, { x: 1, y: 0.9, date: day('2026-12-10'), value: 0.8 }])).toBe(false);
    // One that hangs from it: a small fall is near the upper edge.
    expect(endValueBelow([{ x: 0, y: 0, date: day('2026-11-01'), value: 0 }, { x: 1, y: 0.1, date: day('2026-12-10'), value: -0.8 }])).toBe(true);
  });

  it('stands above a single point over nought, below one under it, and nowhere without one', () => {
    expect(endValueBelow(through(3))).toBe(false);
    expect(endValueBelow(through(-3))).toBe(true);
    expect(endValueBelow([])).toBe(false);
  });
});

describe('the marks under the plot', () => {
  it('names the first day of each month of three months', () => {
    const ticks = chartTicks(day('2026-09-10'), day('2026-12-10'));
    expect(ticks.map((tick) => tick.date)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01']);
    expect(ticks.every((tick) => tick.kind === 'month')).toBe(true);
    expect(ticks[0]!.x).toBeCloseTo(21 / 91, 10);
  });

  it('thins a year evenly from the running month back, to five marks at the most', () => {
    const ticks = chartTicks(day('2025-12-10'), day('2026-12-10'));
    expect(ticks.map((tick) => tick.date)).toEqual(['2026-03-01', '2026-06-01', '2026-09-01', '2026-12-01']);
    expect(ticks.length).toBeLessThanOrEqual(5);
  });

  it('marks four weeks week by week, back from today', () => {
    const ticks = chartTicks(day('2026-11-12'), day('2026-12-10'));
    expect(ticks.map((tick) => tick.date)).toEqual(['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03', '2026-12-10']);
    expect(ticks.every((tick) => tick.kind === 'day')).toBe(true);
    expect(ticks[ticks.length - 1]!.x).toBe(1);
  });
});
