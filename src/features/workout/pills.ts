import type { ExerciseLoadType } from '../../core/model';
import { GRAMS_PER_POUND, type WeightUnit } from '../../core/gym/weight';
import { loadIsTapped, typedGrams, typedIn, wholeFrom, type RowField, type RowPlaceholder, type RowStart, type RowTyped } from './nextSet';

/**
 * The pills under the open row: a set filled in by tapping, without the
 * keypad (beside D251).
 *
 * Most sets are last time's again, or last time's and a little more. The
 * grey numbers say what that was, and a pill makes them the row's: «Wie
 * zuletzt», «+1 Wdh.», «+2,5 kg». **Only a tap on a pill fills a field** —
 * a grey number is still never read by itself — and a pill stores nothing:
 * the row it filled waits for its check (`RowTyped.filled`). Pure, like
 * `nextSet.ts`.
 */
export type Pill = 'same' | RowField;

/** What a step adds to a load, in grams: the smallest pair of plates of its unit. */
export const LOAD_STEP: Record<WeightUnit, number> = { kg: 2500, lb: 5 * GRAMS_PER_POUND };
export const REPS_STEP = 1;
export const SECONDS_STEP = 5;

/**
 * The pills a row offers. None where nothing stands grey in its fields —
 * the first set of an exercise, or one that was logged another way before.
 * An assisted exercise has no step for its load: more help is no progress.
 */
export function pillsFor(loadType: ExerciseLoadType, start: RowStart): readonly Pill[] {
  if (loadType === 'timed') return start.seconds === null ? [] : ['same', 'seconds'];
  if (start.grams === null || start.reps === null) return [];
  return loadType === 'assisted' ? ['same', 'reps'] : ['same', 'reps', 'load'];
}

/**
 * The row after a tap on a pill.
 *
 * «Wie zuletzt» fills what the user has not typed: the empty fields, and
 * those a pill filled before — so one tap takes a step back again. A step
 * counts from what stands in its field, or from the grey number, and fills
 * the other field too where that is empty. What was typed stays.
 */
export function fillRow(
  pill: Pill,
  typed: RowTyped,
  row: {
    loadType: ExerciseLoadType;
    start: RowStart;
    placeholder: RowPlaceholder;
    unit: WeightUnit;
    format(grams: number, unit: WeightUnit): string;
  },
): RowTyped {
  const { start, placeholder, unit } = row;
  const stepped = (field: RowField): string => {
    if (field === 'load') {
      const grams = typedGrams(typed.load ?? '', unit, start.grams) ?? start.grams ?? 0;
      return row.format(Math.round(grams + LOAD_STEP[unit]), unit);
    }
    const value = wholeFrom(typed[field] ?? '') ?? start[field] ?? 0;
    return String(value + (field === 'reps' ? REPS_STEP : SECONDS_STEP));
  };

  const next = { load: typed.load, reps: typed.reps, seconds: typed.seconds };
  const filled = new Set(typed.filled);
  let changed = false;
  const fields: readonly RowField[] = row.loadType === 'timed' ? ['seconds'] : ['load', 'reps'];
  for (const field of fields) {
    const own = typedIn(typed[field]) && !(pill === 'same' && filled.has(field));
    if (field !== pill && own) continue;
    const text = field === pill ? stepped(field) : placeholder[field];
    if (text === typed[field]) continue;
    next[field] = text;
    filled.add(field);
    changed = true;
  }
  if (!changed) return typed;
  return { ...next, filled: [...filled], ...(loadIsTapped(typed) && !filled.has('load') ? { loadTapped: true as const } : {}) };
}
