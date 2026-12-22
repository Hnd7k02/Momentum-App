import type { GymSetRecord } from '../../core/model';
import type { Attempt } from '../../core/model/v5';
import type { Series, Single } from '../../core/gym/singles';
import { GRAMS_PER_POUND, type WeightUnit } from '../../core/gym/weight';
import { implementOf, loadBar } from './iron/loading';

/** What stands in the room: an exercise with a record. */
export type Exhibit = Series & { best: Single };
export const exhibited = (row: Series): row is Exhibit => row.best !== undefined;

/**
 * The record the present one broke: the last one of a day before — two
 * records of one evening are one gain — and on the first day of all the step
 * before it. None for a first.
 */
export function brokenRecord({ best, curve }: Series): Single | undefined {
  const earlier = curve.filter(({ date }) => date !== best?.date);
  return earlier[earlier.length - 1] ?? curve[curve.length - 2];
}

/** What an attempt stores: a derived single carries more. */
export const attemptOf = ({ id, date, exerciseId, weightGrams, weightUnit, success, createdAt }: Attempt): Attempt => ({
  id,
  date,
  exerciseId,
  weightGrams,
  ...(weightUnit && { weightUnit }),
  success,
  createdAt,
});

/**
 * How many times the bodyweight of its day a lift was, in tenths. A whole
 * number is said only once it is reached, and below half the bodyweight the
 * comparison is not worth a line.
 */
export function timesBody(grams: number, body: number | null): number | null {
  if (!body || grams * 2 < body) return null;
  const tenths = Math.round((grams * 10) / body);
  return tenths % 10 === 0 && grams * 10 < body * tenths ? tenths - 1 : tenths;
}

/**
 * Where a new attempt begins, in grams: at the record, before there is one
 * at the heaviest set, and before that at the empty bar.
 */
export function startOf(exerciseId: string, best: Single | undefined, set: GymSetRecord | undefined, unit: WeightUnit): number | null {
  if (best) return best.weightGrams;
  if (set) return set.weightGrams;
  if (implementOf(exerciseId) !== 'barbell') return null;
  return Math.round(loadBar(0, unit).bar * (unit === 'lb' ? GRAMS_PER_POUND : 1000));
}

/** One tap on minus or plus, and the quick steps beneath them. */
export const STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 };
export const JUMPS: Record<WeightUnit, readonly number[]> = { kg: [-10, -5, 5, 10], lb: [-20, -10, 10, 20] };

/** The next step up or down: a weight between two steps goes to the nearer end first. Never below one step. */
export function stepped(weight: number, direction: 1 | -1, unit: WeightUnit): number {
  const place = weight / STEP[unit];
  const next = direction > 0 ? Math.floor(place + 1e-6) + 1 : Math.ceil(place - 1e-6) - 1;
  return Math.max(1, next) * STEP[unit];
}

export const jumped = (weight: number, jump: number, unit: WeightUnit): number =>
  Math.max(STEP[unit], Math.round((weight + jump) * 100) / 100);

/** An exercise to begin with, and the heaviest set it was trained with. */
export interface Suggestion {
  id: string;
  set?: GymSetRecord;
}

const KNOWN = ['ex_bench_press', 'ex_squat', 'ex_deadlift'];

/**
 * Up to three exercises that have no record yet: the user's own, those on a
 * bar first and the heaviest on top. On a device without a workout the three
 * lifts everybody knows.
 */
export function suggestions(
  heaviest: ReadonlyMap<string, GymSetRecord>,
  rows: readonly Series[],
  offered: (id: string) => boolean,
): Suggestion[] {
  const known = heaviest.size ? [] : KNOWN.map((id): Suggestion => ({ id }));
  const own = [...heaviest].map(([id, set]): Suggestion => ({ id, set }));
  const onBar = ({ id }: Suggestion) => Number(implementOf(id) === 'barbell');
  return [...known, ...own.sort((a, b) => onBar(b) - onBar(a) || b.set!.weightGrams - a.set!.weightGrams)]
    .filter(({ id }) => offered(id) && !rows.some((row) => row.id === id))
    .slice(0, 3);
}

/** The line of records at its highest, in pixels. */
const HIGHEST = 104;

/**
 * How high a record stands above the first one, in pixels. The whole height
 * is a fifth of the best weight at least: a small step must look small
 * (D163).
 */
export const climbed = (grams: number, first: number, best: number): number =>
  (HIGHEST * (grams - first)) / Math.max(best - first, best / 5);

/**
 * Which labels along a line have room: the last always, then the first, then
 * the others from the newest back. Centres and widths in pixels; `fits` says
 * of one label whether the line itself leaves it alone.
 */
export function labelled(
  centres: readonly number[],
  widths: readonly number[],
  fits: (i: number) => boolean = () => true,
): Set<number> {
  const gap = 8;
  const last = centres.length - 1;
  const kept = new Set<number>();
  const free = (i: number) =>
    fits(i) && [...kept].every((k) => Math.abs(centres[k]! - centres[i]!) >= (widths[k]! + widths[i]!) / 2 + gap);
  if (last >= 0) kept.add(last);
  if (last > 0 && free(0)) kept.add(0);
  for (let i = last - 1; i > 0; i -= 1) if (free(i)) kept.add(i);
  return kept;
}
