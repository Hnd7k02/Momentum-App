import { GYM_TREND } from '../config/constants';
import type { DateKey } from '../dates';
import type { GymSetRecord } from '../model';
import { shareOf, sharesEnough } from './distribution';
import { compareSetsDone, type WorkoutPlaces } from './workoutOrder';
import { walkSessions, type ExerciseTrend } from './trend';

/**
 * Which days of an exercise are compared with one another (V8).
 *
 * A bench press after five sets of push-ups is not the bench press of a
 * rested chest. So a day is compared with days on which the exercise came
 * at a similar place: **four series at most**, by the working sets for a
 * shared muscle that stood before it in the workout.
 *
 * ```
 *   fresh   none
 *   after   one to four
 *   late    five and more
 *   mixed   in between its own sets: a superset — or two workouts of the
 *           day with a different order
 * ```
 *
 * Four, and not one for every exact order: whoever trains freely would
 * start from nothing each time. **The latest day's series speaks as soon as
 * it can** (`walkSessions`), so a changed plan, a superset or a workout
 * entered a day later reaches the figure and never freezes it.
 */

/** The place an exercise had in a workout: the series its day belongs to. */
export type SeriesKey = 'fresh' | 'after' | 'late' | 'mixed';
export type Correction = 'yes' | 'no';
export interface WorkoutContext {
  sessionId: string;
  /** The working sets for a shared muscle before its first one. */
  prior: GymSetRecord[];
  sets: GymSetRecord[];
  correction?: Correction;
  /** `null` where the order of the sets cannot be known. */
  key: SeriesKey | null;
}
export interface ContextDay {
  date: DateKey;
  workouts: WorkoutContext[];
  key: SeriesKey | null;
  /** One of the days today's statement rests on. */
  included: boolean;
  /** What its own series says with it as the last day; `null` while it says nothing. */
  ratio: number | null;
}
export interface Comparison {
  days: ContextDay[];
  /** The series today's statement is from, or `null` without one. */
  speaking: SeriesKey | null;
  /** The days it rests on; 0 without one. */
  count: number;
  /** How many of them, counted from the last, its figure is made of. */
  span: number;
  /** The day it was made on. */
  last: DateKey | null;
  original: ExerciseTrend;
}

export const correctionId = (session: string, exercise: string) => JSON.stringify([session, exercise]);

function overlaps(set: GymSetRecord, target: GymSetRecord) {
  return target.shares.some(
    ({ muscle, share }) => sharesEnough(share) && sharesEnough(shareOf(set.shares, muscle)),
  );
}

function context(
  work: GymSetRecord[],
  sets: GymSetRecord[],
  ordered: boolean,
  correction?: Correction,
): WorkoutContext {
  const target = sets[0]!;
  const end = sets[sets.length - 1]!.order;
  const other = ordered
    ? work.filter((s) => s.order < end && s.exerciseId !== target.exerciseId && overlaps(s, target))
    : [];
  const prior = other.filter((s) => s.order < target.order);
  // What the user says goes before what the order of the sets shows.
  let key: SeriesKey | null;
  if (correction === 'no') key = 'fresh';
  else if (!correction && !ordered) key = null;
  else if (!correction && other.length > prior.length) key = 'mixed';
  else if (prior.length >= GYM_TREND.LATE_FROM_PRIOR_SETS) key = 'late';
  else key = correction || prior.length > 0 ? 'after' : 'fresh';
  return { sessionId: target.sessionId, prior, sets, key, correction };
}

/** Every workout of every exercise-day, with the place the exercise had in it. */
export function workoutContexts(
  sets: readonly GymSetRecord[],
  places: WorkoutPlaces,
  corrections = new Map<string, Correction>(),
) {
  const bySession = new Map<string, GymSetRecord[]>();
  for (const row of sets) {
    if (row.warmUp || !(row.seconds ? row.seconds > 0 : row.reps > 0)) continue;
    const list = bySession.get(row.sessionId);
    if (list) list.push(row);
    else bySession.set(row.sessionId, [row]);
  }
  const byDay = new Map<string, WorkoutContext[]>();
  const compare = compareSetsDone(places);
  for (const [session, work] of bySession) {
    work.sort(compare);
    // The sets' own places say the order, whenever they were entered. Only
    // where one is missing or taken twice nobody can tell.
    const ordered = work.every((s, i) => Number.isInteger(s.order) && s.order !== work[i - 1]?.order);
    const exercises = new Map<string, GymSetRecord[]>();
    for (const set of work) {
      const list = exercises.get(set.exerciseId);
      if (list) list.push(set);
      else exercises.set(set.exerciseId, [set]);
    }
    for (const [id, rows] of exercises) {
      const part = context(work, rows, ordered, corrections.get(correctionId(session, id)));
      const k = JSON.stringify([id, rows[0]!.date]);
      const list = byDay.get(k);
      if (list) list.push(part);
      else byDay.set(k, [part]);
    }
  }
  for (const parts of byDay.values()) parts.sort((a, b) => compare(a.sets[0]!, b.sets[0]!));
  return byDay;
}

/** The series of a day: that of its workouts, `mixed` where they differ. */
function keyOfDay(workouts: readonly WorkoutContext[]): SeriesKey | null {
  const keys = new Set(workouts.map((workout) => workout.key));
  if (keys.size === 0 || keys.has(null)) return null;
  return keys.size === 1 ? workouts[0]!.key : 'mixed';
}

/**
 * The trend of an exercise, its days compared by the place it had in them.
 * One vote per calendar day, regardless of how many workouts contributed.
 */
export function comparableTrend(original: ExerciseTrend, contexts: ReturnType<typeof workoutContexts>) {
  const days = original.series.map(({ date }) => {
    const workouts = contexts.get(JSON.stringify([original.exerciseId, date])) ?? [];
    return { date, workouts, key: keyOfDay(workouts) };
  });
  const readings = walkSessions(original.series, (index) => days[index]!.key);
  const { stated, series, on } = readings[readings.length - 1]!;

  // The days today's statement rests on: the last ones of its series, up to its own day.
  const basis = new Set<DateKey>();
  for (let index = days.length - 1; basis.size < stated.basis; index -= 1) {
    const { date, key } = days[index]!;
    if (key === series && date <= on!) basis.add(date);
  }
  const comparison: Comparison = {
    days: days.map((day, index) => ({ ...day, included: basis.has(day.date), ratio: readings[index]!.own.ratio })),
    speaking: series,
    count: stated.basis,
    span: stated.span,
    last: on,
    original,
  };
  const result: ExerciseTrend = {
    ...original,
    ...stated,
    series: original.series.map((point, index) => ({ ...point, ratio: readings[index]!.stated.ratio })),
  };
  return { result, comparison };
}
