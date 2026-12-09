import type { ExerciseLoadType, GymSetRecord } from '../../core/model';
import { parseWeight, type WeightUnit } from '../../core/gym/weight';
import type { LastRecorded } from '../../storage/services/gymService';

/**
 * The next set of an exercise, before it is one (K6, contract §10).
 *
 * The row a set is confirmed in **starts from what was done last time**: the
 * working set of the last day at the place of the one that comes now. Where
 * last time has no set at that place — the exercise is new, or today goes
 * further than last time did — it starts from the set before it today,
 * because the next set is almost always the same one again. Otherwise it
 * starts empty.
 *
 * Nothing here is stored and nothing here is a set: a row that is never
 * confirmed writes nothing (D128). Pure, so the rule is tested without a
 * screen.
 */

/** What an open row starts from. A field with nothing to start from is `null`. */
export interface RowStart {
  /** The load as it was entered — bar, added weight or assistance — in grams. */
  grams: number | null;
  reps: number | null;
  seconds: number | null;
  /** Last time's set at this place, or the set before it today — or nothing. */
  from: 'last' | 'previous' | null;
}

const NOTHING: RowStart = { grams: null, reps: null, seconds: null, from: null };

/** How many of today's sets are working sets: the place the next one takes among last time's. */
export function workingSets(sets: readonly Pick<GymSetRecord, 'warmUp'>[]): number {
  let count = 0;
  for (const set of sets) if (set.warmUp !== true) count += 1;
  return count;
}

/** What the next row of an exercise starts from. */
export function rowStart(
  sets: readonly Pick<GymSetRecord, 'warmUp' | 'weightGrams' | 'reps' | 'seconds'>[],
  last: LastRecorded | null,
): RowStart {
  const sameAsLast = last?.sets[workingSets(sets)];
  if (sameAsLast) {
    return {
      grams: sameAsLast.seconds === undefined ? sameAsLast.weightGrams : null,
      reps: sameAsLast.seconds === undefined ? sameAsLast.reps : null,
      seconds: sameAsLast.seconds ?? null,
      from: 'last',
    };
  }
  const before = sets[sets.length - 1];
  if (before) {
    return {
      grams: before.seconds === undefined ? before.weightGrams : null,
      reps: before.seconds === undefined ? before.reps : null,
      seconds: before.seconds ?? null,
      from: 'previous',
    };
  }
  return NOTHING;
}

/**
 * Whether an exercise shows a row to confirm: until today has as many
 * working sets as last time had — one, where there was no last time — and
 * whenever the user asked for one more with «+ Satz».
 */
export function rowStandsOpen(
  sets: readonly Pick<GymSetRecord, 'warmUp'>[],
  last: LastRecorded | null,
  asked: boolean,
): boolean {
  return asked || workingSets(sets) < Math.max(1, last?.sets.length ?? 0);
}

/** What stands in an open row's fields: `null` is a field nobody typed in. */
export interface RowTyped {
  load: string | null;
  reps: string | null;
  seconds: string | null;
}

export const NOTHING_TYPED: RowTyped = { load: null, reps: null, seconds: null };

const wholeFrom = (text: string): number | null => {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
};

/** What an open row shows where nobody typed: its start as text, in the row's unit; empty where it has none. */
export interface RowShown {
  load: string;
  reps: string;
  seconds: string;
}

const sameWhole = (typed: string, shown: string): boolean => {
  if (typed.trim() === '' || shown.trim() === '') return typed.trim() === shown.trim();
  const value = wholeFrom(typed);
  return value !== null && value === wholeFrom(shown);
};

const sameLoad = (typed: string, shown: string, unit: WeightUnit): boolean => {
  if (typed.trim() === '' || shown.trim() === '') return typed.trim() === shown.trim();
  const value = parseWeight(typed, unit);
  // The value, not the text: «132,28» is «132.28».
  return value !== null && value === parseWeight(shown, unit);
};

/**
 * What was really typed (D237): a field whose value is the one the row
 * shows by itself counts as not typed in — «80» typed over «80», a slip put
 * right again. Such a field is the grams the row started from when the row
 * is read, never its text read again (D130): in pounds the text is rounded.
 */
export function typedFields(typed: RowTyped, shown: RowShown, unit: WeightUnit): RowTyped {
  return {
    load: typed.load !== null && sameLoad(typed.load, shown.load, unit) ? null : typed.load,
    reps: typed.reps !== null && sameWhole(typed.reps, shown.reps) ? null : typed.reps,
    seconds: typed.seconds !== null && sameWhole(typed.seconds, shown.seconds) ? null : typed.seconds,
  };
}

/**
 * Whether a row was changed: the fields its kind of exercise has, and
 * whether one of them holds another value than the row started with. A row
 * that was changed confirms itself when it is left (D237); one that was
 * not waits for its check.
 */
export function rowChanged(loadType: ExerciseLoadType, typed: RowTyped, shown: RowShown, unit: WeightUnit): boolean {
  const fields = typedFields(typed, shown, unit);
  return loadType === 'timed' ? fields.seconds !== null : fields.load !== null || fields.reps !== null;
}

/** What a confirmed row writes. */
export interface RowValues {
  reps: number;
  weightGrams: number;
  seconds?: number;
}

/** Why a row cannot be confirmed yet: what is still missing. */
export type RowProblem = 'load' | 'reps' | 'loadAndReps' | 'seconds';

export type RowReading = { ok: true; values: RowValues } | { ok: false; problem: RowProblem };


/**
 * Reads an open row: what a tap on its confirm button would write, or what
 * is missing.
 *
 * **A field nobody typed in is what the row started from, exactly** (D130):
 * the grams of last time's set, never its text parsed again — in pounds the
 * text is rounded, and parsing it would move the stored grams. A typed load
 * is read in the row's unit. An emptied field is never a zero — except the
 * added weight of a bodyweight exercise, where empty is nothing added; an
 * assisted exercise needs its assistance typed, an explicit 0 included.
 */
export function readRow(loadType: ExerciseLoadType, typed: RowTyped, start: RowStart, unit: WeightUnit): RowReading {
  if (loadType === 'timed') {
    const seconds = typed.seconds === null ? start.seconds : wholeFrom(typed.seconds);
    return seconds !== null && seconds >= 1
      ? { ok: true, values: { reps: 0, weightGrams: 0, seconds } }
      : { ok: false, problem: 'seconds' };
  }
  const reps = typed.reps === null ? start.reps : wholeFrom(typed.reps);
  let grams: number | null;
  if (typed.load === null) grams = start.grams ?? (loadType === 'bodyweight' ? 0 : null);
  else grams = parseWeight(typed.load, unit) ?? (loadType === 'bodyweight' && typed.load.trim() === '' ? 0 : null);
  const repsKnown = reps !== null && reps >= 1;
  if (repsKnown && grams !== null) return { ok: true, values: { reps: reps!, weightGrams: grams } };
  return { ok: false, problem: repsKnown ? 'load' : grams === null ? 'loadAndReps' : 'reps' };
}
