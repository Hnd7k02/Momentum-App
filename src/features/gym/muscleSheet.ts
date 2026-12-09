import { addDays, addWeeks, startOfWeek, weekKeyOf, type DateKey, type WeekKey } from '../../core/dates';
import { shareOf } from '../../core/gym/distribution';
import { percentChange, type BestSet } from '../../core/gym/performance';
import { GYM_TREND } from '../../core/config/constants';
import { exerciseLine as lineOfTrend, exercisesOf, firstTrained, groupLine, restingExercises, unevenGroup } from '../../core/gym/state';
import type { ExerciseTrend } from '../../core/gym/trend';
import { workVolumeByWeek } from '../../core/gym/volume';
import type { MuscleGroup } from '../../core/model';
import type { GymOverview } from '../../storage/services/gymService';
import { fromBaseline, windowOf, type MuscleTrendPoint } from './muscleAnalytics';
import type { MuscleState, ShownPerformance } from './muscleState';

/**
 * The muscle sheet's view model (contract §9): one group, as the one rule
 * gives it today, with the part of its line and of its work volume the
 * chosen range shows.
 *
 * **It computes nothing of its own.** The group's state and figure are the
 * very `ShownMuscle` the row and the body read; its line is `groupLine()`,
 * whose last point is that figure by construction, drawn from the baseline
 * of the group's first day (D170); an exercise's change is its trend
 * (`core/gym/trend.ts`), the comparison the group's figure is the weighted
 * mean of, and its line the same trend session by session; and the work
 * volume is `workVolumeByWeek()`. What this file adds is *which rows* each
 * of them is handed, and the order they are shown in.
 *
 * **The range is the chart's and the volume's, and nothing else's** (K3):
 * the figure, the state and the exercises' changes are the same whatever
 * range is chosen.
 *
 * Three things on it are shown and never scored: the best working set of an
 * exercise, the list of what was recorded, and the work volume (D152) —
 * which enters no state and no colour.
 */

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The change of every exercise — **the one figure an exercise has**
 * (D176): its trend, the last three sessions against the three before
 * (K3). The sheet's rows and the exercise detail both read this map, so an
 * exercise cannot carry one number here and another there. `null` for an
 * exercise with fewer than four sessions.
 */
export function exerciseChanges(overview: Pick<GymOverview, 'trends'>): Map<string, number | null> {
  const changes = new Map<string, number | null>();
  for (const trend of overview.trends) changes.set(trend.exerciseId, percentChange(trend.ratio));
  return changes;
}

/**
 * The line of one exercise (D187): **at each of its sessions, its trend
 * with that session as the last** — the very comparison its one figure is.
 * So the line ends on the figure, by construction, and an end point in a
 * rise's colour never lies under the zero line. It begins on the baseline
 * of the exercise's first session, at nought (D170).
 *
 * `[]` for an exercise that states no trend yet.
 */
export function exerciseLine(trend: ExerciseTrend | undefined): MuscleTrendPoint[] {
  return trend ? fromBaseline(lineOfTrend(trend), trend.firstDate) : [];
}

/** One exercise of the group, as its row in the sheet shows it. */
export interface SheetExercise {
  id: string;
  /**
   * Its record: the best working set it ever had, and the day (K1). The set
   * is shown as reps × load; the score it was chosen by is not shown.
   */
  best: { date: DateKey; set: BestSet['set'] };
  /** Its trend, raw; `null` with fewer than four sessions. */
  change: number | null;
  /** Its sessions. */
  days: number;
  /** Its share of the group, in whole percents: what its trend weighs in the group's figure. */
  share: number;
  /** Its line, from the baseline of its first session (`exerciseLine`); empty without a trend. */
  line: readonly MuscleTrendPoint[];
  /**
   * It rests (D224): not trained in the 21 counted days before the group's
   * last training day, so it says nothing of the group any more. Its figure
   * stands, without a colour, under the word «ruht».
   */
  resting: boolean;
}

/** One exercise on one day: what "Erfasst" lists for a group with too little to compare. */
export interface SheetRecord {
  exerciseId: string;
  date: DateKey;
  set: BestSet['set'];
}

/** One week of the range: the group's work volume, or `null` where the week has no working set of it. */
export interface SheetWeek {
  week: WeekKey;
  /** The calendar week's number, 1–53. */
  number: number;
  /** Σ reps × effective load in grams over the week, by the group's share; `null` is a gap, never a nought. */
  volume: number | null;
}

export interface MuscleSheetView {
  muscle: MuscleGroup;
  /** The state and the figure the row and the body show. */
  state: MuscleState;
  change: number | null;
  /** The sessions of the group's exercise that has the most. */
  exerciseDays: number;
  compared: boolean;
  /**
   * How many sessions stand on each side of the comparison, for the
   * sentence under the figure: the number the group's exercises share —
   * two while each of them has four or five sessions — and the rule's own
   * three where they differ.
   */
  comparedSessions: number;
  /** How far its colour on the body has run out: 0 fresh, 1 gone. */
  fade: number;
  /** The observations of the range: one point per training day with a value. Empty unless the group states a figure. */
  trend: readonly MuscleTrendPoint[];
  /** What the chart draws (D170): those, from the baseline of the group's first day or from the point before the range. */
  line: readonly MuscleTrendPoint[];
  /** The group's exercises, in the order of their ids; a screen sorts them by the name it shows. */
  exercises: readonly SheetExercise[];
  /** The exercises lie more than ten shown points apart (`isUneven`); only ever said beside a figure. */
  uneven: boolean;
  /** Every session of the group's exercises, newest first. */
  records: readonly SheetRecord[];
  /** The weeks of the range, oldest first. */
  weeks: readonly SheetWeek[];
  /** The latest day the group was trained, where there is one. */
  lastTrained: DateKey | null;
  /** The days since then that count — no day of a pause does. */
  idleDays: number | null;
}

/**
 * The weeks a range shows a volume for: every week that lies wholly inside
 * it, and the week of its last day.
 *
 * A week only partly inside the range at its start is left out: its bar
 * would stand for less than the week held, and a volume is read as a week's.
 * The running week is in, as it stands — it is the one week everybody knows
 * to be unfinished. 30 days are four or five weeks, 90 days twelve or
 * thirteen.
 */
export function rangeWeeks(from: DateKey, to: DateKey): WeekKey[] {
  const last = weekKeyOf(to);
  const monday = startOfWeek(from) === from ? from : addDays(startOfWeek(from), 7);
  if (monday > to) return [last];
  const weeks: WeekKey[] = [];
  for (let week = weekKeyOf(monday); week <= last; week = addWeeks(week, 1)) weeks.push(week);
  return weeks;
}

/** "2026-W46" → 46. */
export function weekNumber(week: WeekKey): number {
  return Number(week.slice(week.indexOf('W') + 1));
}

export function toMuscleSheet({
  muscle,
  overview,
  shown,
  from,
  to,
}: {
  muscle: MuscleGroup;
  overview: GymOverview;
  /** What the screen shows: the one the rows and the body read. */
  shown: ShownPerformance;
  /** The range of the chart and the volume, both ends included. */
  from: DateKey;
  to: DateKey;
}): MuscleSheetView {
  const entry = shown.muscles.find((candidate) => candidate.muscle === muscle);
  const state: MuscleState = entry?.state ?? 'untrained';
  const change = entry?.change ?? null;
  const mine = exercisesOf(overview.trends, muscle);
  const resting = restingExercises(overview.trends, muscle, overview.pauses);

  const exercises: SheetExercise[] = mine.map((trend) => {
    const record = overview.records.get(trend.exerciseId);
    return {
      id: trend.exerciseId,
      best: record ? { date: record.date, set: record.best.set } : { date: trend.lastDate, set: trend.latestBest.set },
      change: percentChange(trend.ratio),
      days: trend.sessions,
      share: shareOf(trend.shares, muscle),
      line: exerciseLine(trend),
      resting: resting.has(trend.exerciseId),
    };
  });
  const sides = new Set(
    mine.filter((trend) => trend.compared > 0 && !resting.has(trend.exerciseId)).map((trend) => trend.compared),
  );
  const comparedSessions = sides.size === 1 ? [...sides][0]! : GYM_TREND.SESSIONS;

  const ids = new Set(mine.map((trend) => trend.exerciseId));
  const volume = new Map(workVolumeByWeek(overview.sets)[muscle].map((week) => [week.week, week.volume]));
  // No figure stated, no line drawn (contract §6): exactly as the row.
  const series = change === null ? [] : groupLine(overview.trends, muscle, overview.pauses);

  return {
    muscle,
    state,
    change,
    exerciseDays: entry?.exerciseDays ?? 0,
    compared: entry?.compared ?? false,
    comparedSessions,
    fade: entry?.fade ?? 0,
    trend: series.filter((point) => point.date >= from),
    line: windowOf(fromBaseline(series, firstTrained(overview.trends, muscle)), from),
    exercises,
    uneven: change !== null && unevenGroup(overview.trends, muscle, overview.pauses),
    records: overview.days
      .filter((day) => ids.has(day.exerciseId))
      .sort((a, b) => byText(b.date, a.date) || byText(a.exerciseId, b.exerciseId))
      .map((day) => ({ exerciseId: day.exerciseId, date: day.date, set: day.best.set })),
    weeks: rangeWeeks(from, to).map((week) => ({ week, number: weekNumber(week), volume: volume.get(week) ?? null })),
    lastTrained: entry?.status.lastTrained ?? null,
    idleDays: entry?.status.idleDays ?? null,
  };
}
