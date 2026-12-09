import type { ExerciseLoadType } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import type { Translator } from '../../i18n';
import { MINUS } from '../../i18n/typography';

/**
 * A set in words (question 20, D205; contract §10): **the load first** —
 * «80 kg × 8», never «8 × 80 kg» — and one place that writes it, for the
 * workout, the muscle detail and the exercise detail.
 *
 * Two readings of a set, and they are kept apart:
 *
 * - **as it was entered** (the workout): the bar, or what was added to the
 *   body with its plus, or the machine's help with its minus — in the unit
 *   it was typed in, the very number that was typed (K7);
 * - **as it was scored** (a record, a session's best set): the effective
 *   load, which for a pull-up is the body and what hung from it.
 *
 * A set held for time is its seconds in both (K8).
 */

/** What a caller hands in to print a weight: `useWeights()` is one. */
export interface WeightWords {
  label(unit: WeightUnit): string;
  format(grams: number, unit?: WeightUnit): string;
}

/** A set as it was entered. */
export interface EnteredSet {
  loadType: ExerciseLoadType;
  weightGrams: number;
  reps: number;
  seconds?: number;
  /** The unit it was typed in. */
  unit: WeightUnit;
}

/**
 * The sign an entered load carries (contract §10): what is added to the
 * body always has its plus, the machine's help its minus, and a bar none.
 */
export function loadSign(loadType: ExerciseLoadType): '' | '+' | typeof MINUS {
  if (loadType === 'bodyweight') return '+';
  if (loadType === 'assisted') return MINUS;
  return '';
}

/** "80", "+5", "−25": an entered load with its sign and without its unit. */
export function enteredLoadText(set: Pick<EnteredSet, 'loadType' | 'weightGrams' | 'unit'>, weights: WeightWords): string {
  return `${loadSign(set.loadType)}${weights.format(set.weightGrams, set.unit)}`;
}

/**
 * A set as it was entered: «80 kg × 8», «+5 kg × 5», «−25 kg × 6»,
 * «60 Sek.». Without its unit where the unit stands beside the line
 * already — «Zuletzt: 80 × 8 · 80 × 7».
 */
export function enteredSetText(
  set: EnteredSet,
  words: { t: Translator; weights: WeightWords },
  withUnit = true,
): string {
  const { t, weights } = words;
  if (set.loadType === 'timed') return t('gym.set.timed', { seconds: set.seconds ?? 0 });
  const load = enteredLoadText(set, weights);
  return withUnit
    ? t('gym.set.loaded', { load, unit: weights.label(set.unit), reps: set.reps })
    : t('gym.set.bare', { load, reps: set.reps });
}

/**
 * A set as it was scored — its effective load in the exercise's unit, or
 * its seconds: «83,4 kg × 5», «60 Sek.».
 */
export function scoredSetText(
  set: { reps: number; weightGrams: number; seconds?: number },
  unit: WeightUnit,
  words: { t: Translator; weights: WeightWords },
): string {
  const { t, weights } = words;
  if (set.seconds !== undefined) return t('gym.set.timed', { seconds: set.seconds });
  return t('gym.set.loaded', { load: weights.format(set.weightGrams, unit), unit: weights.label(unit), reps: set.reps });
}
