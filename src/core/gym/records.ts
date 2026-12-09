import type { DateKey } from '../dates';
import type { BestSet, ExerciseDay } from './performance';

/**
 * The record of an exercise (K1, D219): **the highest set score ever
 * recorded for it** — over all time, not over a range, and by its working
 * sets only. A set that beats it is a record, whether by more load or by
 * more reps at the same load.
 *
 * Derived on every load like everything else: delete the set and the
 * record is the one before it. Nothing here is stored.
 *
 * **A record is reported only from the second session of an exercise**
 * (assumption A7): the first session sets the mark, otherwise every better
 * set of the first day would be a record. So what a new set is held
 * against is the record *standing before its day* (`recordBefore`), and on
 * the first day there is none.
 */

export interface StandingRecord {
  /** The day it was set — the earliest, where two days reached it. */
  date: DateKey;
  /** The score and the set that holds it. */
  best: BestSet;
}

/**
 * The record of one exercise over its sessions, in any order: the highest
 * best-set score, and of two days at the same score the earlier — the
 * later one matched the record and did not beat it. `null` with no
 * session.
 */
export function recordOf(days: readonly ExerciseDay[]): StandingRecord | null {
  let record: StandingRecord | null = null;
  for (const day of days) {
    if (
      record === null ||
      day.best.score > record.best.score ||
      (day.best.score === record.best.score && day.date < record.date)
    ) {
      record = { date: day.date, best: day.best };
    }
  }
  return record;
}

/**
 * The record standing before `date`: over the sessions on earlier days
 * only. `null` on an exercise's first day — there the day sets the mark and
 * nothing is reported (A7).
 */
export function recordBefore(days: readonly ExerciseDay[], date: DateKey): StandingRecord | null {
  return recordOf(days.filter((day) => day.date < date));
}

/** Whether a set score beats the record standing before its day. Equal is no record. */
export function beatsRecord(score: number, standing: StandingRecord | null): boolean {
  return standing !== null && score > standing.best.score;
}

/** The record of every exercise in a list of exercise-days, by exercise id. */
export function recordsOf(days: readonly ExerciseDay[]): Map<string, StandingRecord> {
  const byExercise = new Map<string, ExerciseDay[]>();
  for (const day of days) {
    const list = byExercise.get(day.exerciseId);
    if (list) list.push(day);
    else byExercise.set(day.exerciseId, [day]);
  }
  const records = new Map<string, StandingRecord>();
  for (const [exerciseId, list] of byExercise) {
    const record = recordOf(list);
    if (record) records.set(exerciseId, record);
  }
  return records;
}
