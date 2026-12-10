import type { ExerciseLoadType, GymSetRecord } from '../../core/model';
import { formatWeight, parseWeight, type WeightUnit } from '../../core/gym/weight';
import type { LastRecorded } from '../../storage/services/gymService';

/**
 * The next set of an exercise, before it is one (K6, contract §10, D251).
 *
 * The row a set is confirmed in **starts empty, and last time stands grey
 * in it**: the working set of the last day at the place of the one that
 * comes now is the fields' placeholder. Where last time has no set at that
 * place — the exercise is new, or this workout goes further than last time
 * did — the set before it in this workout stands there, because the next
 * set is almost always the same one again. Otherwise the fields are empty
 * and grey nothing.
 *
 * **A placeholder is never a value** (D251): nothing reads one and no
 * field is filled from one. Only what is typed is read — every field the
 * row needs — and a row with something missing says what. A load typed as
 * its grey number says is the grams of the set it came from (D130): the
 * number typed is the number shown, and rounded pounds read again would
 * move the grams. Nothing here is stored and nothing here is a set: a row
 * that is never confirmed writes nothing (D128). Pure, so the rule is
 * tested without a screen.
 */

/** What an open row shows in grey. A field with nothing to show is `null`. */
export interface RowStart {
  /** The load as it was entered — bar, added weight or assistance — in grams. */
  grams: number | null;
  reps: number | null;
  seconds: number | null;
  /** Last time's set at this place, or the set before it in this workout — or nothing. */
  from: 'last' | 'previous' | null;
}

const NOTHING: RowStart = { grams: null, reps: null, seconds: null, from: null };

/** How many of this workout's sets are working sets: the place the next one takes among last time's. */
export function workingSets(sets: readonly Pick<GymSetRecord, 'warmUp'>[]): number {
  let count = 0;
  for (const set of sets) if (set.warmUp !== true) count += 1;
  return count;
}

/** What the next row of an exercise shows in grey: its placeholder, never its value. */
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
 * Whether an exercise shows a row to confirm: until this workout has as
 * many working sets as last time had — one, where there was no last time —
 * and whenever the user asked for one more with «Satz».
 */
export function rowStandsOpen(
  sets: readonly Pick<GymSetRecord, 'warmUp'>[],
  last: LastRecorded | null,
  asked: boolean,
): boolean {
  return asked || workingSets(sets) < Math.max(1, last?.sets.length ?? 0);
}

/** What stands in an open row's fields: what was typed, `null` where nobody typed. */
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

/**
 * What an open row shows in grey (D251): its start as text, in the row's
 * unit — the fields' placeholders, empty where it has none. Shown, and
 * never read.
 */
export interface RowPlaceholder {
  load: string;
  reps: string;
  seconds: string;
}

const typedIn = (text: string | null): boolean => text !== null && text.trim() !== '';

/**
 * Whether anything was typed into a row: a field of its kind of exercise
 * that holds text. A field typed into and emptied again holds none — the
 * row waits, and says nothing when it is left (D237, D251).
 */
export function anythingTyped(loadType: ExerciseLoadType, typed: RowTyped): boolean {
  return loadType === 'timed' ? typedIn(typed.seconds) : typedIn(typed.load) || typedIn(typed.reps);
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
 * The grams of a typed load (D130, D251). A load typed as its grey number
 * says — the same number at the precision it stands grey with, in either
 * decimal mark — is the load of the set the grey number came from, to the
 * gram: in pounds the grey number is rounded to two decimals, and reading
 * it again would move the grams («132,28 lb» of 60 kg are 60 001 g), and
 * the set would beat the one it repeats by a gram. Any other number is
 * read as it was typed.
 */
function typedGrams(text: string, unit: WeightUnit, greyGrams: number | null): number | null {
  const grams = parseWeight(text, unit);
  if (grams === null || greyGrams === null) return grams;
  return formatWeight(grams, unit) === formatWeight(greyGrams, unit) ? greyGrams : grams;
}

/**
 * Reads an open row: what a tap on its check would write, or what is
 * missing.
 *
 * **Only what was typed is read** (D251): a field with nothing typed in is
 * missing, whatever stands grey in it. A load is read in the row's unit —
 * and where it was typed as the grey number says, it is the grams of the
 * set that stands grey (`greyGrams`, `typedGrams`): nothing else of the
 * grey number is read, and never where nothing was typed. A field emptied
 * again is never a zero — except the added weight of a bodyweight
 * exercise, where empty is nothing added (K8); an assisted exercise needs
 * its assistance typed, an explicit 0 included; a hold its seconds.
 */
export function readRow(
  loadType: ExerciseLoadType,
  typed: RowTyped,
  unit: WeightUnit,
  /** The load of the set that stands grey in the row, in grams; `null` where none does. */
  greyGrams: number | null = null,
): RowReading {
  if (loadType === 'timed') {
    const seconds = typed.seconds === null ? null : wholeFrom(typed.seconds);
    return seconds !== null && seconds >= 1
      ? { ok: true, values: { reps: 0, weightGrams: 0, seconds } }
      : { ok: false, problem: 'seconds' };
  }
  const reps = typed.reps === null ? null : wholeFrom(typed.reps);
  const loadText = typed.load ?? '';
  const grams = typedGrams(loadText, unit, greyGrams) ?? (loadType === 'bodyweight' && loadText.trim() === '' ? 0 : null);
  const repsKnown = reps !== null && reps >= 1;
  if (repsKnown && grams !== null) return { ok: true, values: { reps: reps!, weightGrams: grams } };
  return { ok: false, problem: repsKnown ? 'load' : grams === null ? 'loadAndReps' : 'reps' };
}
