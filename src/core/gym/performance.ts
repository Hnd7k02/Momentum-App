import { GYM_TREND } from '../config/constants';
import type { DateKey } from '../dates';
import type { MuscleShare } from '../model';
import type { GymMetric } from './metric';

/**
 * What a set, and an exercise on one day, are worth (K1, D219) — and
 * nothing that touches storage or React.
 *
 * ```
 *   sets → set scores → the day's value: the mean of its best working sets
 *        → (trend.ts) the trend of an exercise → (state.ts) the state of a group
 * ```
 *
 * Every function here is pure and deterministic. The body, the rows, the
 * muscle detail and the exercise detail all read what this pipeline
 * produces; none of them computes any part of it, so there is exactly one
 * place where a Gym number can be wrong.
 *
 * ## One metric
 *
 * The database begins with this metric (D214, D219): there is no day in it
 * that was read by another, and nothing here knows of one. The metric's two
 * values — the divisor of the set score and how many sets the mean rests
 * on — come from the config snapshot (`metric.ts`), never from a constant
 * read here, so a later metric can be an era under a name of its own.
 *
 * Which of a day's sets it is **compared** by (`HEAVY_FROM`) is a rule of
 * the trend and changes no value.
 */

/* ── The set ────────────────────────────────────────────────────────────── */

export interface SetInput {
  id: string;
  reps: number;
  /**
   * The **effective load** in whole grams — what the set actually asked of
   * the body, not necessarily the number the user typed.
   *
   * For an external lift the two are the same. For a bodyweight or assisted
   * one the caller has already added the bodyweight in force on that day or
   * subtracted the machine's help (`core/gym/load.ts`), because that
   * resolution needs a dated weight history and this module is pure
   * arithmetic. A set whose load could not be resolved is not passed in at
   * all, which is the same treatment a zero-rep set gets.
   *
   * Integers, so two identical sets always compare equal.
   */
  weightGrams: number;
  /**
   * What was **on the bar**, where that is another number than the load: the
   * added weight of a bodyweight set, a machine's help counted below nought.
   * Absent on every other set, whose load is the bar. It scores nothing; it
   * says whether the user put more weight on (`trend.ts`) — a body that
   * weighs more is no raise.
   */
  barGrams?: number;
  /**
   * The seconds held — on a set of an exercise held for time, and then the
   * whole of what it is worth (K8). Absent on every other set. A timed set
   * has no load and no repetitions.
   */
  seconds?: number;
  /**
   * Position within the exercise on that day, for a deterministic
   * tie-break: across the day's workouts in their order (D250), so the
   * second workout's first set comes after the first workout's last.
   */
  order: number;
  /**
   * Present, and `true`, only on a set the user marked as a warm-up (D151).
   * Never `false`: an unmarked set has no such key.
   */
  warmUp?: true;
}

/**
 * A set counts when it describes work that happened.
 *
 * Zero reps is not a set, zero weight is not a load, and a negative or
 * non-finite number is a bug upstream rather than a very bad workout. All are
 * dropped rather than scored, so a stray empty row a user tapped into
 * existence cannot drag a day down.
 */
export function isScorableSet(set: SetInput): boolean {
  // A set held for time (K8): whole seconds, and more than none.
  if (set.seconds !== undefined) return Number.isInteger(set.seconds) && set.seconds > 0;
  return (
    Number.isFinite(set.reps) &&
    Number.isFinite(set.weightGrams) &&
    Number.isInteger(set.weightGrams) &&
    set.reps > 0 &&
    set.weightGrams > 0
  );
}

/**
 * A working set: scorable, and not marked as a warm-up (D151). Only these
 * enter the day's value, the record and the work volume.
 */
export function isWorkingSet(set: SetInput): boolean {
  return set.warmUp !== true && isScorableSet(set);
}

/**
 * The score of one set (K1), as an integer: `load × (repsDivisor + reps)`.
 *
 * That is `load × (1 + reps ÷ repsDivisor)` times the divisor. It orders
 * two sets exactly as the score itself does and every ratio of two of them
 * is the ratio of the scores, but it stays an integer for integer inputs —
 * so two identical sets always compare equal, which a product of a
 * fraction would not promise.
 *
 * More load and more reps both raise it. The divisor is the score's one
 * constant, carried in the config snapshot; it converts the user's own sets
 * into one another and compares them with nobody (D150). **It is never
 * printed as kilograms**: it would read as a maximum the user never lifted.
 *
 * **A set held for time scores its seconds** (K8): a longer hold is a
 * better set, and nothing else enters. The two kinds of score never meet —
 * a score is only ever compared with another of the same exercise, and an
 * exercise is held for time or it is not.
 */
export function setScore(set: SetInput, repsDivisor: number): number {
  if (set.seconds !== undefined) return set.seconds;
  return set.weightGrams * (repsDivisor + set.reps);
}

export interface BestSet {
  /** The set's score, in the unit of `setScore`. */
  score: number;
  /** One set that achieves it — for a screen to name; ties never change `score`. */
  set: SetInput;
}

/**
 * The best working set of an exercise on one day: the highest set score
 * among its working sets. What a screen names as the day's best set, and
 * what the record of an exercise is made of (`records.ts`) — **not** the
 * day's value, which is a mean (`exerciseDayValue`).
 *
 * `null` when no working set is scorable. Of two sets with the same score a
 * screen names the earlier by `order`, then the heavier — two sets equal in
 * all three print the same line.
 */
export function bestWorkingSet(sets: readonly SetInput[], repsDivisor: number): BestSet | null {
  let best: BestSet | null = null;
  for (const set of sets) {
    if (!isWorkingSet(set)) continue;
    const score = setScore(set, repsDivisor);
    if (best === null || score > best.score || (score === best.score && namedBefore(set, best.set))) {
      best = { score, set };
    }
  }
  return best;
}

function namedBefore(a: SetInput, b: SetInput): boolean {
  return a.order < b.order || (a.order === b.order && a.weightGrams > b.weightGrams);
}

/* ── The day ────────────────────────────────────────────────────────────── */

/** What an exercise was worth on one day (K1). */
export interface DayValue {
  /**
   * The mean of the set scores of the day's working sets, the best
   * `topSets` at most. In the unit of `setScore`; only ever divided by
   * another value of the same metric.
   */
  value: number;
  /**
   * What the trend compares days by: their **heavy sets**, those from four
   * fifths of the day's heaviest load, `topSets` at most. The mean over the
   * best of them alone, over the best two, and so on — for a comparison
   * with a day of fewer. A warm-up nobody marked, a step on the way up and
   * a back-off set are no measure for the set that counts.
   */
  over: readonly number[];
  /** The same over the best of all its working sets, up to `value`: the trend's second reading. */
  all: readonly number[];
  /**
   * The heavy sets in plain terms, each a mean: their effective load, what
   * was on the bar, and their repetitions. They score nothing; the trend
   * reads from them whether the user put more weight on. A hold has none.
   */
  load: number;
  bar: number;
  /** The bar over the heaviest of them alone, over the two heaviest, and so on to `bar`: `over` for the weight. */
  bars: readonly number[];
  reps: number;
  /** How many sets the mean rests on: 1 to `topSets`. */
  counted: number;
  /** The day's best working set, for a screen to name and for the record. */
  best: BestSet;
}

/**
 * The value of an exercise on one day (K1): **the mean of the set scores of
 * its working sets, and of the best three where the day has more.**
 *
 * Not the best set alone: it overlooks the commonest progress there is,
 * filling up the later sets — 80 kg × 8/7/6 becoming 80 kg × 8/8/8. And not
 * the mean of all sets: it would punish a fourth set, added on a good day,
 * for being lighter than the three before it. The mean of the best three
 * answers both (konzept §4).
 *
 * A warm-up never counts (D151), and a day whose sets are all warm-ups or
 * describe no work is no exercise-day at all — `null`, never a zero.
 *
 * Every sum is one of integers, taken in descending order of score, and is
 * divided once: the same sets give the same bits whatever order they were
 * handed in. Of two sets with one score the heavier stands first, so it is
 * settled which of them the best three hold.
 */
export function exerciseDayValue(sets: readonly SetInput[], metric: GymMetric): DayValue | null {
  const best = bestWorkingSet(sets, metric.repsDivisor);
  if (best === null) return null;
  const working: BestSet[] = [];
  for (const set of sets) if (isWorkingSet(set)) working.push({ score: setScore(set, metric.repsDivisor), set });
  working.sort((a, b) => b.score - a.score || b.set.weightGrams - a.set.weightGrams);
  const counted = Math.min(working.length, Math.max(1, metric.topSets));
  let total = 0;
  const all = working.slice(0, counted).map(({ score }, index) => (total += score) / (index + 1));

  const heavyFrom = Math.max(...working.map(({ set }) => set.weightGrams)) * GYM_TREND.HEAVY_FROM - 1e-6;
  const heavy = working.filter(({ set }) => set.weightGrams >= heavyFrom).slice(0, counted);
  const over: number[] = [];
  const weights: number[] = [];
  let sum = 0;
  let load = 0;
  let reps = 0;
  for (const { score, set } of heavy) {
    sum += score;
    over.push(sum / (over.length + 1));
    load += set.weightGrams;
    weights.push(set.barGrams ?? set.weightGrams);
    reps += set.reps;
  }
  let bar = 0;
  const bars = weights.sort((a, b) => b - a).map((weight, index) => (bar += weight) / (index + 1));
  return {
    value: total / counted,
    over,
    all,
    load: load / heavy.length,
    bar: bar / heavy.length,
    bars,
    reps: reps / heavy.length,
    counted,
    best,
  };
}

/** Code-unit order: the same on every device, whatever its locale collates. */
function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The sets of one exercise on one day, with the distribution they were logged under. */
export interface ExerciseDayInput {
  date: DateKey;
  exerciseId: string;
  /** The distribution the day's sets were logged under (K2) — the set's own fact, never today's catalogue. */
  shares: readonly MuscleShare[];
  sets: readonly SetInput[];
}

/**
 * One exercise on one day, as the rest of the pipeline sees it: a
 * **session** of the exercise (K3, O2) — a day on which it has at least one
 * working set.
 */
export interface ExerciseDay extends DayValue {
  date: DateKey;
  exerciseId: string;
  /** The distribution the day was logged under. */
  shares: readonly MuscleShare[];
}

/**
 * Collapses each day's sets into one value per exercise.
 *
 * An exercise whose sets are all unscorable or all warm-ups produces
 * nothing at all rather than a zero: it was not performed, and "not
 * performed" is not a bad performance.
 *
 * Sorted by date and exercise id, so every sum built on the list is taken
 * in one order and does not depend on record ids.
 */
export function exerciseDays(inputs: readonly ExerciseDayInput[], metric: GymMetric): ExerciseDay[] {
  const days: ExerciseDay[] = [];
  for (const input of inputs) {
    const value = exerciseDayValue(input.sets, metric);
    if (!value) continue;
    days.push({ date: input.date, exerciseId: input.exerciseId, shares: input.shares, ...value });
  }
  return days.sort((a, b) => compareIds(a.date, b.date) || compareIds(a.exerciseId, b.exerciseId));
}

/* ── Arithmetic others share ────────────────────────────────────────────── */

/**
 * The median of a non-empty list: the middle value, or the mean of the two
 * middle ones.
 */
export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** A ratio as a percentage change: 1.2 → +20. `null` stays `null`. */
export function percentChange(ratio: number | null): number | null {
  return ratio === null ? null : (ratio - 1) * 100;
}
