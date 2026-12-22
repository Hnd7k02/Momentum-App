import { GYM_TREND } from '../config/constants';
import { isWorkingSet, setScore, type SetInput } from './performance';

/**
 * What a set of a workout says beside itself (contract §10, question 34,
 * the addendum's §1): that it is a **record**, or that it is **better than
 * the same set last time** — and, when the workout ends, how each of its
 * exercises went **against last time** (`againstLast`).
 *
 * A record is K1's (`records.ts`): the set's score beats the highest ever
 * recorded for the exercise — the record standing before the workout's
 * day, and every set of the day before this one, in this workout and in
 * an earlier workout of the same day (D250): an exercise-day is one day,
 * however many workouts it holds. So a second set that beats the first is
 * a record again, and one that only matches it is not. On an exercise's
 * first day nothing is a record, in whichever of its workouts: the day
 * sets the mark (A7).
 *
 * Where a set is no record it may still be better than the set at its
 * place last time — the first working set against the first, the second
 * against the second, exactly the set that stood grey in its row (K6,
 * D251).
 *
 * **Better is more of the same, or more weight** while two thirds of the
 * repetitions stand: the trend counts a raise as progress (D259), and the
 * row it happened in must not stay silent about it (`goesBeyond`).
 *
 * **What a mark says is what was typed.** «+1» is a repetition more at the
 * same typed load, «+2,5 kg» more load — less of it on an assisted
 * exercise, where the typed number is the machine's help — and a hold says
 * its seconds. Where neither holds — less load and many more repetitions,
 * or the same set under a heavier body — a record is «Rekord» and no more,
 * and a set that is merely better says nothing: a number there would claim
 * a step nobody took.
 *
 * Derived from the sets on every load, like the record itself. Nothing
 * here is stored, and nothing that makes a state reads it.
 */

/** A set as a mark reads it: what the metric scores, and what was typed. */
export interface MarkSet {
  id: string;
  /** The set as the metric scores it, its load resolved; `null` where it cannot be scored. */
  scored: SetInput | null;
  /** The typed load in grams: the bar, the added weight, or the machine's help. */
  grams: number;
  reps: number;
  /** The seconds of a hold; absent on every other set. */
  seconds?: number;
  /** The typed number is help taken away, not load put on. */
  assisted: boolean;
  /** Marked as a warm-up: it takes no place among the working sets and no mark. */
  warmUp: boolean;
}

/** The step a set went beyond another, as it was typed. */
export type MarkBy =
  | { what: 'reps'; reps: number }
  | { what: 'load'; grams: number }
  | { what: 'seconds'; seconds: number };

export type SetMark = { kind: 'record'; by: MarkBy | null } | { kind: 'better'; by: MarkBy };

/**
 * The step from `then` to `now`, where it is one a person would name: more
 * seconds, more load, or more repetitions at the same load. `null` where
 * it is none of these.
 */
export function stepBetween(now: MarkSet, then: MarkSet): MarkBy | null {
  if (now.seconds !== undefined || then.seconds !== undefined) {
    if (now.seconds === undefined || then.seconds === undefined) return null;
    const more = now.seconds - then.seconds;
    return more > 0 ? { what: 'seconds', seconds: more } : null;
  }
  // A weight on the bar and a machine's help are no step of one another.
  if (now.assisted !== then.assisted) return null;
  const more = now.assisted ? then.grams - now.grams : now.grams - then.grams;
  if (more > 0) return { what: 'load', grams: more };
  if (more === 0 && now.reps > then.reps) return { what: 'reps', reps: now.reps - then.reps };
  return null;
}

const scoreOf = (set: MarkSet, repsDivisor: number): number | null =>
  set.scored !== null && !set.warmUp && isWorkingSet(set.scored) ? setScore(set.scored, repsDivisor) : null;

/** The working sets among these, the best first by the metric's score — of two at the same score the earlier. */
function byScore(sets: readonly MarkSet[], repsDivisor: number): { set: MarkSet; score: number }[] {
  return sets
    .flatMap((set) => {
      const score = scoreOf(set, repsDivisor);
      return score === null ? [] : [{ set, score }];
    })
    .sort((a, b) => b.score - a.score);
}

/** The best working set among these, or `null` where none can be scored. */
export function bestSet(sets: readonly MarkSet[], repsDivisor: number): MarkSet | null {
  return byScore(sets, repsDivisor)[0]?.set ?? null;
}

/** The same set again, as it was typed: what the body weighed that day makes no step of it. */
const sameTyped = (a: MarkSet, b: MarkSet): boolean =>
  a.grams === b.grams && a.reps === b.reps && a.seconds === b.seconds && a.assisted === b.assisted;

/**
 * Whether a set goes beyond another of its exercise. More repetitions or
 * seconds of the same do, whatever the body weighed; more weight does while
 * two thirds of the repetitions stand, as the trend counts it (D259).
 * Everything else — a far heavier set of a few, a lighter one of many — is
 * the score's to say.
 */
function goesBeyond(now: { set: MarkSet; score: number }, then: { set: MarkSet; score: number }): boolean {
  if (sameTyped(now.set, then.set)) return false;
  const step = stepBetween(now.set, then.set);
  if (step !== null && (step.what !== 'load' || now.set.reps >= then.set.reps * GYM_TREND.RAISE_REPS_KEPT)) return true;
  const back = stepBetween(then.set, now.set);
  if (back !== null && back.what !== 'load') return false;
  return now.score > then.score;
}

/**
 * The marks of one exercise's sets of a day, by set id. A set without an
 * entry says nothing.
 */
export function setMarks(input: {
  /** This workout's sets of the exercise, in their order. */
  today: readonly MarkSet[];
  /**
   * The exercise's sets of the day's earlier workouts, in their order
   * (D250): they raise the bar this workout's sets are held against, and
   * carry no mark of their own here. Left out, the day has no earlier
   * workout.
   */
  earlierToday?: readonly MarkSet[];
  /** The set that holds the record standing before the day; `null` on the exercise's first day. */
  standing: MarkSet | null;
  /** Last time's working sets, in their order. */
  last: readonly MarkSet[];
  repsDivisor: number;
}): Map<string, SetMark> {
  const { today, standing, last, repsDivisor } = input;
  const marks = new Map<string, SetMark>();
  let { bar, barScore } = barOfDay(standing, input.earlierToday ?? [], repsDivisor);
  let place = 0;
  for (const set of today) {
    if (set.warmUp) continue;
    const then = last[place];
    place += 1;
    const score = scoreOf(set, repsDivisor);
    if (score === null) continue;
    if (bar !== null && barScore !== null && score > barScore) {
      marks.set(set.id, { kind: 'record', by: stepBetween(set, bar) });
      bar = set;
      barScore = score;
      continue;
    }
    if (then === undefined) continue;
    const thenScore = scoreOf(then, repsDivisor);
    if (thenScore === null || !goesBeyond({ set, score }, { set: then, score: thenScore })) continue;
    const by = stepBetween(set, then);
    if (by) marks.set(set.id, { kind: 'better', by });
  }
  return marks;
}

/**
 * The bar a workout's first set is held against: the record standing
 * before the day, raised by every set of the day's earlier workouts that
 * beat it (D250) — the earlier of two at the same score. No bar on the
 * exercise's first day (A7), whatever its earlier workouts did.
 */
function barOfDay(
  standing: MarkSet | null,
  earlierToday: readonly MarkSet[],
  repsDivisor: number,
): { bar: MarkSet | null; barScore: number | null } {
  let bar = standing;
  let barScore = standing === null ? null : scoreOf(standing, repsDivisor);
  if (barScore === null) return { bar, barScore };
  for (const set of earlierToday) {
    const score = scoreOf(set, repsDivisor);
    if (score !== null && score > barScore) {
      bar = set;
      barScore = score;
    }
  }
  return { bar, barScore };
}

/**
 * A workout's record of an exercise, for its closing screen: its best
 * working set where it beats the record standing before the day and every
 * set of the day's earlier workouts (D250) — and by what it beat the
 * higher of the two. `null` where the workout set none, and on the
 * exercise's first day (A7).
 */
export function dayRecord(input: {
  /** This workout's sets of the exercise. */
  today: readonly MarkSet[];
  /** The exercise's sets of the day's earlier workouts; left out, there is none. */
  earlierToday?: readonly MarkSet[];
  standing: MarkSet | null;
  repsDivisor: number;
}): { set: MarkSet; by: MarkBy | null } | null {
  const { today, standing, repsDivisor } = input;
  const { bar, barScore } = barOfDay(standing, input.earlierToday ?? [], repsDivisor);
  if (bar === null || barScore === null) return null;
  // Of two sets at the same score the earlier is named, as the record names the earlier day.
  const best = byScore(today, repsDivisor)[0];
  if (best === undefined || best.score <= barScore) return null;
  return { set: best.set, by: stepBetween(best.set, bar) };
}

/** What an exercise says of itself when its workout ends: a record, or how it went against last time. */
export type AgainstLast =
  | { kind: 'record' | 'better'; by: MarkBy | null }
  | { kind: 'same' | 'less' | 'first' };

/** Whether it went better than last time: a record is that too. */
export function wentBetter(says: AgainstLast | null): boolean {
  return says?.kind === 'better' || says?.kind === 'record';
}

/**
 * An exercise of a workout against last time, for the closing screen: one
 * answer, and the set of today it is said of. `null` where no set of today
 * can be scored; `says` is `null` where last time cannot be.
 *
 * **Progress counts wherever it is**, and the first of these speaks:
 *
 * - `record`: as the row said it (`dayRecord`);
 * - `better`, with its step: a set of today goes beyond the best of last
 *   time (`goesBeyond`) — the best one, or a heavier one before it;
 * - `better`, without a figure: the best set is no further and the others
 *   are — 80 kg × 8, 7, 6 becoming 8, 8, 8, the commonest progress there is
 *   (K1). Best against best, second against second, as many as both have,
 *   so that a set left out or added says nothing;
 * - `less`: the best set fell short, and nothing made up for it;
 * - `same`: everything else. Weaker sets after an equal best one are no
 *   finding, as one weak evening is none (D259).
 *
 * The row in the workout compares a set with the one at its place, this
 * compares the exercise: a single set that was better in a weaker workout
 * is green there and does not turn the whole into progress here.
 */
export function againstLast(input: {
  today: readonly MarkSet[];
  earlierToday?: readonly MarkSet[];
  standing: MarkSet | null;
  /** Last time's working sets; empty where there was none. */
  last: readonly MarkSet[];
  repsDivisor: number;
}): { set: MarkSet; says: AgainstLast | null } | null {
  const { last, repsDivisor } = input;
  const now = byScore(input.today, repsDivisor);
  const best = now[0];
  if (best === undefined) return null;
  const record = dayRecord(input);
  if (record !== null) return { set: record.set, says: { kind: 'record', by: record.by } };
  if (last.length === 0) return { set: best.set, says: { kind: 'first' } };

  const before = byScore(last, repsDivisor);
  const then = before[0];
  if (then === undefined) return { set: best.set, says: null };
  const further = now.find((entry) => goesBeyond(entry, then));
  if (further !== undefined) {
    return { set: further.set, says: { kind: 'better', by: stepBetween(further.set, then.set) } };
  }
  let more = 0;
  for (const [place, entry] of now.entries()) {
    const other = before[place];
    if (other !== undefined && !sameTyped(entry.set, other.set)) more += entry.score - other.score;
  }
  if (more > 0) return { set: best.set, says: { kind: 'better', by: null } };
  return { set: best.set, says: { kind: goesBeyond(then, best) ? 'less' : 'same' } };
}
