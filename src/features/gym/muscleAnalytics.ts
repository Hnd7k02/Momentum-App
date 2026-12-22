import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import type { DateKey } from '../../core/dates';
import { exercisesOf, firstTrained, groupLine, type ValuePoint } from '../../core/gym/state';
import type { MuscleState } from '../../components/BodyRenderer';
import type { GymOverview } from '../../storage/services/gymService';
import { shownPerformance, type ShownPerformance } from './muscleState';

/**
 * The muscle rows' view model: per group, its state and figure as the one
 * rule gives them today (`core/gym/state.ts`), when it was last trained,
 * which exercise that was where that is unambiguous, and the line the mini
 * chart draws.
 *
 * Read-only over the overview the screen already loaded. Every number comes
 * out of the core; the one thing this file adds is *which part* of a line a
 * row shows.
 *
 * ## The line
 *
 * A group's line is its value at each of its training days, reckoned as if
 * that day were the last (`groupLine`, contract §6) — so its last point
 * *is* the row's figure, by construction: the chart cannot end on a number
 * the row does not show.
 *
 * **A line begins on the baseline of the group's first training day**
 * (D170), at nought — the day everything after it is measured from — so a
 * single observation is the shortest line there is, never a dot floating
 * over the zero line (`fromBaseline`).
 *
 * **A row shows the last twelve points of its line** (`SPARKLINE_POINTS`),
 * whatever range the group's detail has chosen for its chart: the range is
 * the detail's (`toMuscleSheet`, `windowOf`), and a row's line, its figure
 * and its state are the same on Home, in «Alle Muskelgruppen» and at every
 * range.
 *
 * A group that states no figure — new, overdue or untrained — draws no line.
 */

export type MuscleDataState =
  /** Untrained: never, or only tried. */
  | 'no-history'
  /** Neglected: how long, and no direction any more. */
  | 'overdue'
  /** Exactly one valid observation — a value, not yet a direction. */
  | 'single-observation'
  /** Trained, with no exercise that states a trend yet («neu»). */
  | 'awaiting-baseline'
  /** Two or more valid observations. */
  | 'measured';

/** One point of a line: a day and the change in percent as of it, raw. */
export type MuscleTrendPoint = ValuePoint;

export interface MuscleAnalyticsView {
  sixPackDone?: boolean;
  id: MuscleGroup;
  state: MuscleState;
  dataState: MuscleDataState;
  /** The row's figure, raw: the group's value — `null` unless it states one. */
  delta: number | null;
  /** How far a rise has gone back to neutral: 0 is all of its green, 1 none of it. */
  fade: number;
  /** The sessions of the group's exercise that has the most. */
  exerciseDays: number;
  /** Whether one of its exercises states a trend. */
  compared: boolean;
  /** The latest day an exercise belonging to the group was trained, or `null`. */
  lastTrainedAt: DateKey | null;
  /** The days since then that count — no day of a pause does. */
  idleDays: number | null;
  /**
   * The observations the row shows: the latest ones, capped for the compact
   * chart (`SPARKLINE_POINTS`). Ascending by date.
   */
  trend: readonly MuscleTrendPoint[];
  /** What the row draws: the same, from the baseline where the line is short enough to show it. */
  line: readonly MuscleTrendPoint[];
  /** How many observations the whole history holds. */
  observations: number;
  /**
   * The exercise recorded on the latest training day, when there was exactly
   * one belonging to the group; `null` when there were several or none.
   */
  latestExerciseLabel: string | null;
  /** Every exercise of the group trained on that day. */
  latestExerciseIds: readonly string[];
}

/**
 * How many points the compact sparkline shows. A presentation constraint,
 * not a domain one: twelve points leave about 7 px per segment, the least
 * that still shows a shape.
 */
export const SPARKLINE_POINTS = 12;

/**
 * The one selection the 3D body, the SVG figure and the muscle rows share:
 * whichever of them selects, the host holds this and hands it to all three.
 * None of them owns a selection of its own.
 */
export type MuscleSelection = MuscleGroup | null;

/**
 * A line as it is drawn (D170): `points` from the baseline of `first` — the
 * day they are measured from, at nought — where there is anything to draw.
 *
 * `first` lies before the first point by construction: a point needs
 * sessions to compare, and the first of them is earlier. A `first` that
 * does not (no day, or one not earlier) adds nothing.
 */
export function fromBaseline(points: readonly MuscleTrendPoint[], first: DateKey | null | undefined): MuscleTrendPoint[] {
  if (points.length === 0 || !first || first >= points[0]!.date) return [...points];
  return [{ date: first, value: 0 }, ...points];
}

/**
 * The part of a line a range shows — the range of the group's detail: its
 * points on or after `from`, and the one before them where there is one —
 * where the line comes from. `from` absent is the whole line.
 */
export function windowOf(line: readonly MuscleTrendPoint[], from: DateKey | null | undefined): MuscleTrendPoint[] {
  if (!from) return [...line];
  const start = line.findIndex((point) => point.date >= from);
  if (start === -1) return [];
  return line.slice(Math.max(0, start - 1));
}

export function toMuscleAnalytics(
  overview: GymOverview,
  /** What the screen shows; derived here when not handed in. */
  shown: ShownPerformance = shownPerformance(overview.status),
): MuscleAnalyticsView[] {
  const shownBy = new Map(shown.muscles.map((entry) => [entry.muscle, entry]));
  return MUSCLE_GROUPS.map((id) => {
    const entry = shownBy.get(id);
    const state: MuscleState = entry?.state ?? 'untrained';
    const delta = entry?.sixPackDone ? null : entry?.change ?? null;
    // No figure stated, no line drawn.
    const series = delta === null ? [] : groupLine(overview.trends, id, overview.pauses, overview.otherTraining);
    const line = fromBaseline(series, firstTrained(overview.trends, id));
    const lastTrainedAt = entry?.sixPackDone ? overview.today : entry?.status.lastTrained ?? null;
    const latestExerciseIds =
      lastTrainedAt === null
        ? []
        : exercisesOf(overview.trends, id)
            .filter((trend) => trend.lastDate === lastTrainedAt)
            .map((trend) => trend.exerciseId);
    const only = latestExerciseIds.length === 1 ? latestExerciseIds[0]! : null;

    const dataState: MuscleDataState =
      state === 'untrained'
        ? 'no-history'
        : state === 'overdue'
          ? 'overdue'
          : state === 'new'
            ? 'awaiting-baseline'
            : series.length <= 1
              ? 'single-observation'
              : 'measured';

    return {
      id,
      state,
      dataState,
      sixPackDone: entry?.sixPackDone,
      delta,
      fade: entry?.fade ?? 0,
      exerciseDays: entry?.exerciseDays ?? 0,
      compared: entry?.compared ?? false,
      lastTrainedAt,
      idleDays: entry?.sixPackDone ? 0 : entry?.status.idleDays ?? null,
      trend: series.slice(-SPARKLINE_POINTS),
      line: line.slice(-SPARKLINE_POINTS),
      observations: series.length,
      latestExerciseLabel: only === null ? null : (overview.names.get(only) ?? only),
      latestExerciseIds,
    };
  });
}
