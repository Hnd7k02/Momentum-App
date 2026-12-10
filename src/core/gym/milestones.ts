import { compareDateKeys, startOfWeekKey, weekKeyOf, type DateKey, type WeekKey } from '../dates';
import type { ExerciseLoadType } from '../model';
import type { WeekStreak } from '../streaks';

/**
 * Milestones (K5, O1, D240) — single marks one collects, and nothing else:
 * no rank, no points, nothing weighed against anything.
 *
 * **Derived from the sets on every load and stored nowhere.** Delete or
 * correct the set a mark stands on and the mark is open again; the store
 * `tombstones` of the app before WP4 is not in this database and nothing
 * here writes one.
 *
 * The list is the owner's (konzept §8, O1): 46 marks in twelve rows.
 *
 * - **A weight mark** is reached by one set of at least one repetition at
 *   that load or more. A warm-up counts — moved is moved (O1, 1a); for the
 *   metric, the trend and the record a warm-up still counts for nothing.
 * - **The marks are kilograms** whatever unit the set was typed in (1b):
 *   220 lb are 99,79 kg and do not reach 100 kg. The comparison is in
 *   whole grams.
 * - **Pull-ups, dips and the muscle-up count without a machine's help**
 *   (1c); weight added to the body is allowed.
 * - **A mark relative to the bodyweight** needs a weight entry on or before
 *   the day of the set (1d). Without one the row says what is missing.
 * - **Each mark counts the one exercise it names** (1g) — no dumbbell
 *   press, no front squat, no chin-up, and never an exercise of the
 *   user's.
 * - **A streak's mark is reached when the weeks in a row first number it**,
 *   and a later break does not take it back: it is collected. It still
 *   stands on the sets — delete the workouts and it is open again.
 *
 * Machines are left out on purpose: their weights say nothing between two
 * gyms (konzept §8). Nothing here compares the user with anyone: a mark is
 * a fixed number, the same for everybody, and says only "this was moved".
 *
 * Pure: sets, weight entries and the streak in, marks out.
 */

export type MilestoneKind = 'load' | 'reps' | 'relative' | 'streak' | 'fullWeeks';

export type MilestoneSeriesId =
  | 'bench'
  | 'squat'
  | 'deadlift'
  | 'overheadPress'
  | 'pullUps'
  | 'dips'
  | 'muscleUp'
  | 'benchRelative'
  | 'squatRelative'
  | 'deadliftRelative'
  | 'streak'
  | 'fullWeeks';

export interface MilestoneSeriesDef {
  id: MilestoneSeriesId;
  kind: MilestoneKind;
  /** The one exercise the row counts; `null` for the two rows of weeks. */
  exerciseId: string | null;
  /**
   * The marks, rising: kilograms for a load, repetitions in one set,
   * **tenths** of the bodyweight for a relative mark (15 is 1,5×), weeks.
   */
  marks: readonly number[];
}

/** The list, in the order the screen shows it. 46 marks. */
export const MILESTONE_SERIES: readonly MilestoneSeriesDef[] = [
  { id: 'bench', kind: 'load', exerciseId: 'ex_bench_press', marks: [40, 60, 80, 100, 120, 140, 160, 180, 200] },
  { id: 'squat', kind: 'load', exerciseId: 'ex_squat', marks: [60, 100, 140, 180, 220] },
  { id: 'deadlift', kind: 'load', exerciseId: 'ex_deadlift', marks: [60, 100, 140, 180, 220, 260] },
  { id: 'overheadPress', kind: 'load', exerciseId: 'ex_overhead_press', marks: [40, 60, 80, 100] },
  { id: 'pullUps', kind: 'reps', exerciseId: 'ex_pull_up', marks: [1, 5, 10, 15, 20] },
  { id: 'dips', kind: 'reps', exerciseId: 'ex_dip', marks: [10, 20] },
  { id: 'muscleUp', kind: 'reps', exerciseId: 'ex_muscle_up', marks: [1, 5] },
  { id: 'benchRelative', kind: 'relative', exerciseId: 'ex_bench_press', marks: [10, 15] },
  { id: 'squatRelative', kind: 'relative', exerciseId: 'ex_squat', marks: [15, 20] },
  { id: 'deadliftRelative', kind: 'relative', exerciseId: 'ex_deadlift', marks: [20, 25] },
  { id: 'streak', kind: 'streak', exerciseId: null, marks: [4, 12, 26, 52] },
  { id: 'fullWeeks', kind: 'fullWeeks', exerciseId: null, marks: [10, 25, 50] },
];

/** How many marks there are. */
export const MILESTONE_COUNT = MILESTONE_SERIES.reduce((sum, series) => sum + series.marks.length, 0);

/** A stored set, as far as a mark reads it. */
export interface MilestoneSet {
  exerciseId: string;
  date: DateKey;
  /** What was typed, in whole grams (`GymSetRecord.weightGrams`). */
  weightGrams: number;
  reps: number;
  /** How the set was loaded; absent is `external`. */
  loadType?: ExerciseLoadType;
  /** The seconds of a hold; such a set moves no load and counts no repetition. */
  seconds?: number;
}

export interface Milestone {
  /** `bench:100` — stable, for a key and for a test. */
  id: string;
  series: MilestoneSeriesId;
  kind: MilestoneKind;
  exerciseId: string | null;
  mark: number;
  /** The day it was first reached, or `null` while it is open. */
  reachedOn: DateKey | null;
}

export interface MilestoneSeries {
  id: MilestoneSeriesId;
  kind: MilestoneKind;
  exerciseId: string | null;
  marks: Milestone[];
  /** The highest mark reached, or `null` where none is. */
  highest: Milestone | null;
  /** The lowest open mark, or `null` where every one is reached. */
  next: Milestone | null;
  /**
   * What stands towards `next`, in the measure of the row: the heaviest
   * load in **grams**, the most repetitions in one set, the best share of
   * the bodyweight in **hundredths** (93 is 0,93×), the weeks in a row
   * **now**, the full weeks. `null` where nothing counts yet — no data,
   * never a zero.
   */
  have: number | null;
  /** `next` in the measure of `have`. */
  need: number | null;
  /** A relative row whose sets have no weight entry on or before them. */
  missing: 'bodyweight' | null;
}

export interface Milestones {
  series: MilestoneSeries[];
  reached: number;
  total: number;
  /** The open mark the user is closest to, or `null` where nothing counts towards any. */
  nextUp: MilestoneSeries | null;
}

const earlier = (a: DateKey | null, b: DateKey): DateKey => (a === null || compareDateKeys(b, a) < 0 ? b : a);

/** A set that moved a load of its own: a lift with repetitions, no help of a machine, no hold. */
const liftedLoad = (set: MilestoneSet): boolean =>
  set.seconds === undefined && set.reps >= 1 && (set.loadType === undefined || set.loadType === 'external');

/** A set of repetitions with the body: no machine's help, no hold (O1, 1c). */
const bodyReps = (set: MilestoneSet): boolean =>
  set.seconds === undefined && set.reps >= 1 && set.loadType !== 'assisted' && set.loadType !== 'timed';

/**
 * The days on which the weeks in a row first numbered each count, and the
 * days on which the full weeks did — read from the same weeks, by the same
 * rule, as the streak itself (`core/streaks`).
 *
 * The day is the one on which the week became what counts: the day that
 * made it held, or the one that made it full — a day counts once, however
 * many workouts it holds (D250).
 */
function weekMarks(
  streak: WeekStreak,
  trainingDays: readonly DateKey[],
): { run: Map<number, DateKey>; full: Map<number, DateKey> } {
  const perWeek = new Map<WeekKey, DateKey[]>();
  for (const day of new Set(trainingDays)) {
    const key = weekKeyOf(day);
    const days = perWeek.get(key);
    if (days) days.push(day);
    else perWeek.set(key, [day]);
  }
  for (const days of perWeek.values()) days.sort(compareDateKeys);

  const run = new Map<number, DateKey>();
  const full = new Map<number, DateKey>();
  let current = 0;
  let fullWeeks = 0;
  for (const week of streak.weeks) {
    const days = perWeek.get(week.weekKey) ?? [];
    const monday = startOfWeekKey(week.weekKey);
    if (week.standing !== 'open') {
      current += 1;
      if (!run.has(current)) run.set(current, days[week.heldFrom - 1] ?? monday);
    } else if (week.breaks) {
      current = 0;
    }
    if (week.standing === 'full') {
      fullWeeks += 1;
      if (!full.has(fullWeeks)) full.set(fullWeeks, days[week.target - 1] ?? monday);
    }
  }
  return { run, full };
}

/**
 * Every mark, reached or open, as of the sets given.
 *
 * `bodyweightGramsOn` answers with the weight entry in force on a day —
 * the latest on or before it, in whole grams — or `null`; `trainingDays`
 * are the days with a workout, as the streak was read from them.
 */
export function milestonesOf(input: {
  sets: readonly MilestoneSet[];
  bodyweightGramsOn(date: DateKey): number | null;
  streak: WeekStreak;
  trainingDays: readonly DateKey[];
}): Milestones {
  const byExercise = new Map<string, MilestoneSet[]>();
  for (const set of input.sets) {
    const list = byExercise.get(set.exerciseId);
    if (list) list.push(set);
    else byExercise.set(set.exerciseId, [set]);
  }
  const weeks = weekMarks(input.streak, input.trainingDays);

  const series = MILESTONE_SERIES.map((def): MilestoneSeries => {
    const sets = def.exerciseId === null ? [] : (byExercise.get(def.exerciseId) ?? []);
    const reachedOn = new Map<number, DateKey | null>(def.marks.map((mark) => [mark, null]));
    let have: number | null = null;
    let missing: 'bodyweight' | null = null;

    if (def.kind === 'load') {
      for (const set of sets) {
        if (!liftedLoad(set)) continue;
        have = have === null ? set.weightGrams : Math.max(have, set.weightGrams);
        for (const mark of def.marks) {
          if (set.weightGrams >= mark * 1000) reachedOn.set(mark, earlier(reachedOn.get(mark) ?? null, set.date));
        }
      }
    } else if (def.kind === 'reps') {
      for (const set of sets) {
        if (!bodyReps(set)) continue;
        have = have === null ? set.reps : Math.max(have, set.reps);
        for (const mark of def.marks) {
          if (set.reps >= mark) reachedOn.set(mark, earlier(reachedOn.get(mark) ?? null, set.date));
        }
      }
    } else if (def.kind === 'relative') {
      let lifted = false;
      for (const set of sets) {
        if (!liftedLoad(set)) continue;
        lifted = true;
        const bodyGrams = input.bodyweightGramsOn(set.date);
        if (bodyGrams === null || !(bodyGrams > 0)) continue;
        const hundredths = Math.floor((set.weightGrams * 100) / bodyGrams);
        have = have === null ? hundredths : Math.max(have, hundredths);
        for (const mark of def.marks) {
          // Tenths of the bodyweight, compared in whole grams.
          if (set.weightGrams * 10 >= mark * bodyGrams) reachedOn.set(mark, earlier(reachedOn.get(mark) ?? null, set.date));
        }
      }
      if (lifted && have === null) missing = 'bodyweight';
    } else if (def.kind === 'streak') {
      for (const mark of def.marks) reachedOn.set(mark, weeks.run.get(mark) ?? null);
      have = input.streak.weeks.length === 0 ? null : input.streak.current;
    } else {
      for (const mark of def.marks) reachedOn.set(mark, weeks.full.get(mark) ?? null);
      have = input.streak.weeks.length === 0 ? null : input.streak.fullWeeks;
    }

    const marks = def.marks.map(
      (mark): Milestone => ({
        id: `${def.id}:${mark}`,
        series: def.id,
        kind: def.kind,
        exerciseId: def.exerciseId,
        mark,
        reachedOn: reachedOn.get(mark) ?? null,
      }),
    );
    const reached = marks.filter((mark) => mark.reachedOn !== null);
    const next = marks.find((mark) => mark.reachedOn === null) ?? null;
    return {
      id: def.id,
      kind: def.kind,
      exerciseId: def.exerciseId,
      marks,
      highest: reached[reached.length - 1] ?? null,
      next,
      have,
      need: next === null ? null : needOf(def.kind, next.mark),
      missing,
    };
  });

  let nextUp: MilestoneSeries | null = null;
  let best = 0;
  for (const row of series) {
    if (row.next === null || row.need === null || row.have === null || row.have <= 0) continue;
    const share = row.have / row.need;
    if (share > best) {
      best = share;
      nextUp = row;
    }
  }

  return {
    series,
    reached: series.reduce((sum, row) => sum + row.marks.filter((mark) => mark.reachedOn !== null).length, 0),
    total: MILESTONE_COUNT,
    nextUp,
  };
}

/** A mark in the measure `have` is counted in. */
export function needOf(kind: MilestoneKind, mark: number): number {
  if (kind === 'load') return mark * 1000;
  if (kind === 'relative') return mark * 10;
  return mark;
}

/**
 * The marks a workout reached — what its closing screen names (D240,
 * D250): open in `before`, the marks without the workout, and reached in
 * `through`, the same with it. So a mark is named by a workout that it
 * would not have been reached without: one that another workout of the
 * day reached as well is named by neither, and a week's mark only where
 * the day would not be a training day without the workout. Of each row
 * the highest, so a first bench press at 100 kg is one line and not four.
 */
export function milestonesReachedThrough(before: Milestones, through: Milestones): Milestone[] {
  const reached: Milestone[] = [];
  for (const row of through.series) {
    const open = new Set(
      before.series.find((other) => other.id === row.id)?.marks.filter((mark) => mark.reachedOn === null).map((mark) => mark.id) ?? [],
    );
    const now = row.marks.filter((mark) => mark.reachedOn !== null && open.has(mark.id));
    const highest = now[now.length - 1];
    if (highest) reached.push(highest);
  }
  return reached;
}
