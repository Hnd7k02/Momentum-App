import type { MuscleGroup } from '../../core/model';
import { identityToken } from '../body/tokens';
import type { MuscleTrendPoint } from './muscleAnalytics';

/**
 * The row's mini chart (block 2b, contract §6): 84 × 26 (64 × 26 on a
 * narrow phone), the group's line in its own colour, 2.2px with round ends,
 * on a fine line at nought, with a wash of the same colour at 14 %
 * (`--line-fill`) between the two: a rise stands on that line, a fall hangs
 * from it, and which way it went is seen before the number is read.
 *
 * **The colour says which muscle it is and rates nothing** (contract §2.4):
 * the figure beside the chart carries the state, in its ink and with its
 * sign. Until block 2b the line was neutral and its end point carried the
 * state (D154).
 *
 * **Every row of a list shares one scale** (D163, D180): −8 % to +8 %, with
 * nought in the middle — the change at which a fall on the body is all red;
 * a rise there has all of its green a little earlier. A small change looks
 * small, and the ten charts can be read against each other. What goes beyond 8 %
 * stands at the edge; the number beside the chart says how far it went.
 *
 * - A line begins on the baseline of its first day (D170): the row hands
 *   it the observations from the group's first training day at nought
 *   (`MuscleAnalyticsView.line`), so a single observation is the shortest
 *   line there is.
 * - It ends on the row's figure: the last point is the group's value today
 *   (`groupLine`).
 * - The curve between two days is eased, never overshooting either: it
 *   leaves and reaches every point level, so no bend lies above the larger
 *   or below the smaller of two neighbours.
 * - No observation draws nothing at all.
 *
 * Nothing here transforms the numbers it is given. The mapping is to SVG
 * coordinates and lives only in this file.
 */

export const SPARK_WIDTH = 84;
/** The chart's width where the row is narrow (contract §6). */
export const SPARK_WIDTH_NARROW = 64;
export const SPARK_HEIGHT = 26;
/** The change, in percent, that reaches the edge of the chart either way. */
export const SPARK_SCALE = 8;
/** The line stays this far inside the box: its own half width and a little. */
const INSET_X = 1.5;
const INSET_Y = 2;

/** Where a change of `value` percent stands on the shared scale. */
export function sparkY(value: number): number {
  const clamped = Math.max(-SPARK_SCALE, Math.min(SPARK_SCALE, value));
  return SPARK_HEIGHT / 2 - (clamped / SPARK_SCALE) * (SPARK_HEIGHT / 2 - INSET_Y);
}

export function sparkPoints(
  values: readonly number[],
  width: number = SPARK_WIDTH,
): { x: number; y: number }[] {
  const span = width - INSET_X * 2;
  return values.map((value, index) => ({
    x: (values.length === 1 ? 0.5 : index / (values.length - 1)) * span + INSET_X,
    y: sparkY(value),
  }));
}

const at = (n: number) => n.toFixed(1);

/** The eased path through the points: level at each, so it never overshoots a neighbour. */
export function sparkPath(points: readonly { x: number; y: number }[]): string {
  const first = points[0];
  if (!first) return '';
  let d = `M${at(first.x)} ${at(first.y)}`;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1]!;
    const to = points[index]!;
    const middle = (from.x + to.x) / 2;
    d += ` C${at(middle)} ${at(from.y)} ${at(middle)} ${at(to.y)} ${at(to.x)} ${at(to.y)}`;
  }
  return d;
}

export function Sparkline({
  trend,
  muscle,
  width = SPARK_WIDTH,
}: {
  trend: readonly MuscleTrendPoint[];
  /** Whose line it is: it is drawn in the group's own colour. */
  muscle: MuscleGroup;
  /** 84, or 64 where the row is narrow. */
  width?: number;
}) {
  const points = sparkPoints(trend.map((point) => point.value), width);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || points.length < 2) return null;
  const line = sparkPath(points);
  const zero = sparkY(0);
  return (
    <svg
      className="spark"
      width={width}
      height={SPARK_HEIGHT}
      viewBox={`0 0 ${width} ${SPARK_HEIGHT}`}
      fill="none"
      style={{ color: `var(${identityToken(muscle)})` }}
      /* Everything it shows is in the row's own text: the muscle, its state
         and its number. Reading ten curves out loud would add nothing. */
      aria-hidden="true"
      focusable="false"
    >
      <path className="spark__zero" d={`M0 ${zero}H${width}`} />
      <path className="spark__fill" d={`${line} L${at(last.x)} ${at(zero)} L${at(first.x)} ${at(zero)} Z`} />
      <path className="spark__line" d={line} />
    </svg>
  );
}
