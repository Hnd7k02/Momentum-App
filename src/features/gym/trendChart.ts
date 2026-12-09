import { addDays, diffInDays, type DateKey } from '../../core/dates';
import type { MuscleTrendPoint } from './muscleAnalytics';

/**
 * The geometry of the muscle detail's chart (block 2b, contract §6) — pure,
 * so it is tested without a screen.
 *
 * - **The scale is the rows', and nothing is cut off**: 8 % reaches the
 *   edge, the change at which the green on the body is full (D180), and a
 *   line that goes further widens the scale in steps of four.
 * - A line that only rises stands on its zero line and one that only falls
 *   hangs from it; one that does both has the zero line between.
 * - **Time runs evenly from the first day of the range to today**: a point
 *   stands where its day is, so a pause in training is a longer stretch of
 *   line and never a kink. A line that comes from before the range enters
 *   at the left edge, at the value it had there.
 */

/** The change, in percent, that reaches the edge of the plot at the least. */
export const CHART_SCALE = 8;
/** What the reach grows by when a change goes beyond it. */
export const CHART_STEP = 4;

/** How far the plot reaches from its zero line. */
export function chartReach(values: readonly number[]): number {
  const largest = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  return Math.max(CHART_SCALE, Math.ceil(largest / CHART_STEP - 1e-9) * CHART_STEP);
}

export interface ChartRange {
  low: number;
  high: number;
}

/** The plot's range: from zero to the reach on each side the values go to. */
export function chartRange(values: readonly number[]): ChartRange {
  const reach = chartReach(values);
  const low = values.some((value) => value < 0) ? -reach : 0;
  const high = values.some((value) => value > 0) || low === 0 ? reach : 0;
  return { low, high };
}

/** A point of the plot: x from the left and y from the top, both 0 to 1. */
export interface ChartPoint {
  x: number;
  y: number;
  date: DateKey;
  value: number;
}

/** Where a change stands: 0 is the upper edge, 1 the lower; linear in the change. */
export function chartY(value: number, range: ChartRange): number {
  return (range.high - Math.max(range.low, Math.min(range.high, value))) / (range.high - range.low);
}

/**
 * The line in the plot: each observation where its day is between `from`
 * and `to`. A point before `from` is where the line comes from: the line
 * enters at the left edge, at the value it has there on its way to the
 * first point of the range.
 */
export function chartPoints(
  line: readonly MuscleTrendPoint[],
  from: DateKey,
  to: DateKey,
  range: ChartRange,
): ChartPoint[] {
  const span = Math.max(1, diffInDays(from, to));
  const out: ChartPoint[] = [];
  line.forEach((point, index) => {
    if (point.date >= from) {
      out.push({ x: Math.min(1, diffInDays(from, point.date) / span), y: chartY(point.value, range), date: point.date, value: point.value });
      return;
    }
    const next = line[index + 1];
    // Only the last point before the range matters, and only with one after it.
    if (!next || next.date < from) return;
    const whole = diffInDays(point.date, next.date);
    const share = whole <= 0 ? 0 : diffInDays(point.date, from) / whole;
    const value = point.value + (next.value - point.value) * share;
    out.push({ x: 0, y: chartY(value, range), date: from, value });
  });
  return out;
}

/** Where the end value stands beside its point. */
export const CHART_VALUE = {
  /** This near the plot's upper or lower edge the value keeps inside the plot. */
  EDGE: 0.2,
  /** A line that ends less steeply than this share of the plot's height ends level. */
  LEVEL: 0.04,
} as const;

/**
 * Whether the end value stands below its point rather than above it.
 *
 * It stands **away from the zero line**: above a point over nought and
 * below one under it — there is neither the wash nor the zero line, which
 * both lie between the line and nought. **Unless the line itself comes
 * from there**: a line that falls to an end over nought reaches its point
 * from above, and a figure above the point would stand on the line; so
 * would one below the end of a line that rises to an end under nought. At
 * the plot's upper edge the value stands below whatever the line does, and
 * at its lower edge above — it never leaves the plot.
 */
export function endValueBelow(points: readonly ChartPoint[]): boolean {
  const end = points[points.length - 1];
  if (!end) return false;
  if (end.y < CHART_VALUE.EDGE) return true;
  if (end.y > 1 - CHART_VALUE.EDGE) return false;
  const before = points[points.length - 2];
  const under = end.value < 0;
  if (before === undefined) return under;
  return under ? !(before.y > end.y + CHART_VALUE.LEVEL) : before.y < end.y - CHART_VALUE.LEVEL;
}

/** A mark under the plot: where it stands, 0 to 1, and the day it names. */
export interface ChartTick {
  x: number;
  date: DateKey;
  /** A month's first day, or a day of a short range. */
  kind: 'month' | 'day';
}

/** From how many days on the marks are months. */
const MONTHS_FROM_DAYS = 45;
/** No more marks than fit under a plot on a narrow phone. */
const MOST_TICKS = 5;

/**
 * The marks under the plot (contract §6: «unten die Monate»): the first day
 * of each month of the range, thinned evenly where they are too many — a
 * year shows every third. A range of a few weeks holds one month's first
 * day at most, so it is marked week by week instead, back from today.
 */
export function chartTicks(from: DateKey, to: DateKey): ChartTick[] {
  const span = Math.max(1, diffInDays(from, to));
  if (span < MONTHS_FROM_DAYS) {
    const ticks: ChartTick[] = [];
    for (let day = to; day >= from; day = addDays(day, -7)) ticks.unshift({ x: diffInDays(from, day) / span, date: day, kind: 'day' });
    return ticks.slice(-MOST_TICKS);
  }
  const months: DateKey[] = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7));
  for (;;) {
    const first = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01` as DateKey;
    if (first > to) break;
    if (first >= from) months.push(first);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  const step = Math.max(1, Math.ceil(months.length / MOST_TICKS));
  // Thinned from the newest back, so the running month is always named.
  return months
    .filter((_, index) => (months.length - 1 - index) % step === 0)
    .map((date) => ({ x: diffInDays(from, date) / span, date, kind: 'month' as const }));
}

const at = (n: number) => n.toFixed(2);

/** The eased path through the points, in a 100 × 100 box: level at each, so it never overshoots a neighbour. */
export function chartPath(points: readonly ChartPoint[]): string {
  const first = points[0];
  if (!first) return '';
  let d = `M${at(first.x * 100)} ${at(first.y * 100)}`;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]!;
    const b = points[index]!;
    const middle = ((a.x + b.x) / 2) * 100;
    d += ` C${at(middle)} ${at(a.y * 100)} ${at(middle)} ${at(b.y * 100)} ${at(b.x * 100)} ${at(b.y * 100)}`;
  }
  return d;
}
