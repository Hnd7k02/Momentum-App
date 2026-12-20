import { GYM_TREND } from '../config/constants';
import type { DateKey } from '../dates';
import type { MuscleShare } from '../model';
import { median, type BestSet, type ExerciseDay } from './performance';

/**
 * The trend of an exercise (K3, O2, O9, D221): **its last three sessions
 * against the three before.**
 *
 * A **session** (Einheit) of an exercise is a day on which it has at least
 * one working set — one `ExerciseDay`. The trend sets the median of the
 * values of the last `n` sessions against the median of the `n` before
 * them:
 *
 * ```
 *   six sessions or more    n = 3
 *   four or five            n = 2, and with five the oldest rests
 *   fewer than four         no trend
 * ```
 *
 * The median (O9b), not the mean: one light day among three does not move
 * the figure, and a whole light week stays visible as the decline it was.
 * With two against two the median is the mean.
 *
 * **There is no window of time.** Whenever the sessions were, the trend is
 * the same number on every screen; whether the user still trains is said by
 * the colour, which fades (`state.ts`), never by a figure that shrinks on
 * its own.
 *
 * Pure, and in one fixed order: sessions by date, exercises by id.
 */

/** How many sessions each side of the trend rests on: 3, 2, or 0 where there is no trend. */
export function comparedSessions(sessions: number): number {
  if (sessions >= 2 * GYM_TREND.SESSIONS) return GYM_TREND.SESSIONS;
  if (sessions >= GYM_TREND.MIN_SESSIONS) return Math.floor(GYM_TREND.MIN_SESSIONS / 2);
  return 0;
}

/** What a list of session values compares, and the result. */
export interface TrendComparison {
  /** Sessions on each side; 0 where there is no trend. */
  compared: number;
  /** The median of the last `compared` values, or `null`. */
  recent: number | null;
  /** The median of the `compared` values before them, or `null`. */
  before: number | null;
  /** `recent ÷ before`, or `null` with no trend. 1 is unchanged. */
  ratio: number | null;
}

/** The trend over a list of session values, oldest first. */
export function trendOfValues(values: readonly number[]): TrendComparison {
  const compared = comparedSessions(values.length);
  if (compared === 0) return { compared: 0, recent: null, before: null, ratio: null };
  const recent = median(values.slice(-compared));
  const before = median(values.slice(-2 * compared, -compared));
  // A working set has positive reps and load, so a session's value is positive.
  return { compared, recent, before, ratio: before > 0 ? recent / before : null };
}

/** One session of an exercise, and the exercise's trend as of it. */
export interface TrendPoint {
  separate?: boolean;
  date: DateKey;
  /** The session's value (K1). */
  value: number;
  /**
   * The exercise's trend with this session as its last — the comparison
   * above over the sessions up to and including this one — or `null` where
   * there were too few by then.
   */
  ratio: number | null;
}

/** One exercise over all of its sessions. */
export interface ExerciseTrend extends TrendComparison {
  exerciseId: string;
  /**
   * The distribution of its latest session (K2): the one answer to which
   * groups the exercise belongs to, for the state, the trend, when a group
   * was last trained and the exercises listed under it.
   */
  shares: readonly MuscleShare[];
  /** Its sessions. */
  sessions: number;
  firstDate: DateKey;
  lastDate: DateKey;
  /** The best working set of its latest session, for a screen to name. */
  latestBest: BestSet;
  /** Every session, oldest first, each with the trend as of it. */
  series: readonly TrendPoint[];
}

/** Code-unit order: the same on every device, whatever its locale collates. */
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The trend of every exercise in a list of exercise-days — the whole
 * history, in any order.
 *
 * One trend per exercise: frequency adds evidence, never weight. Ordered by
 * exercise id, so every sum built on the list is taken in one order.
 */
export function exerciseTrends(days: readonly ExerciseDay[]): ExerciseTrend[] {
  const byExercise = new Map<string, ExerciseDay[]>();
  for (const day of days) {
    const list = byExercise.get(day.exerciseId);
    if (list) list.push(day);
    else byExercise.set(day.exerciseId, [day]);
  }

  const trends: ExerciseTrend[] = [];
  for (const exerciseId of [...byExercise.keys()].sort(byText)) {
    const ordered = [...byExercise.get(exerciseId)!].sort((a, b) => byText(a.date, b.date));
    const values = ordered.map((day) => day.value);
    const series: TrendPoint[] = ordered.map((day, index) => ({
      date: day.date,
      value: day.value,
      // Median windows never need more than two groups. Copying the
      // entire prefix here grows quadratically with long histories.
      ratio: trendOfValues(values.slice(Math.max(0, index + 1 - 2 * GYM_TREND.SESSIONS), index + 1)).ratio,
    }));
    const latest = ordered[ordered.length - 1]!;
    trends.push({
      exerciseId,
      shares: latest.shares,
      sessions: ordered.length,
      firstDate: ordered[0]!.date,
      lastDate: latest.date,
      latestBest: latest.best,
      series,
      ...trendOfValues(values),
    });
  }
  return trends;
}

/**
 * An exercise's trend as of a day: the trend with its last session on or
 * before `date` as the last — `null` where it had none by then, or too few.
 */
export function trendAsOf(trend: ExerciseTrend, date: DateKey): number | null {
  let ratio: number | null = null;
  for (const point of trend.series) {
    if (point.date > date) break;
    if (!point.separate) ratio = point.ratio;
  }
  return ratio;
}
