import type { ExerciseLoadType } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import type { Translator } from '../../i18n';
import type { LastSet, SessionExercise } from '../../storage/services/gymService';
import { enteredLoadText, enteredSetText, type WeightWords } from '../gym/setText';
import type { Standing } from './exerciseState';
import { workingSets } from './nextSet';

/**
 * Last time in the workout's own lines: «Zuletzt: 52,5 kg × 11, 10, 10»
 * over the sets of the exercise on the stage, and the second line of the
 * others — «3 Sätze · zuletzt 60 kg × 10».
 *
 * A set is written as it was entered, in its own unit (`setText.ts`). The
 * body without an added load is its repetitions alone: «8 Wdh.», never
 * «+0 kg × 8».
 */

interface Words {
  t: Translator;
  weights: WeightWords;
}

/**
 * How a set is written: by what it carries. A set with seconds is a hold;
 * one without on an exercise that is held for time today was logged before
 * it became one, and stays what it was — the body with its repetitions.
 */
export function kindOf(loadType: ExerciseLoadType, set: { seconds?: number }): ExerciseLoadType {
  if (set.seconds !== undefined) return 'timed';
  return loadType === 'timed' ? 'bodyweight' : loadType;
}

const bodyAlone = (kind: ExerciseLoadType, set: LastSet): boolean => kind === 'bodyweight' && set.weightGrams === 0;

/** One set of last time. `unit` is the row's: a set without one of its own reads in it. */
export function lastSetText(loadType: ExerciseLoadType, set: LastSet, unit: WeightUnit, words: Words, withUnit = true): string {
  const kind = kindOf(loadType, set);
  if (bodyAlone(kind, set)) return words.t(set.reps === 1 ? 'workout.reps.one' : 'workout.reps', { count: set.reps });
  return enteredSetText({ loadType: kind, ...set, unit: set.weightUnit ?? unit }, words, withUnit);
}

/**
 * Every set of last time, in one line. The same load in all of them is
 * said once, with its unit; otherwise each set says its own, without the
 * unit where it is the row's — that one stands on the switch beside it.
 */
export function lastSetsText(loadType: ExerciseLoadType, sets: readonly LastSet[], unit: WeightUnit, words: Words): string {
  const first = sets[0];
  if (!first) return '';
  const unitOf = (set: LastSet): WeightUnit => set.weightUnit ?? unit;
  const kind = kindOf(loadType, first);
  const alike = sets.every(
    (set) =>
      kindOf(loadType, set) === kind && (kind === 'timed' || (set.weightGrams === first.weightGrams && unitOf(set) === unitOf(first))),
  );
  if (!alike) return sets.map((set) => lastSetText(loadType, set, unit, words, unitOf(set) !== unit)).join(', ');
  if (sets.length === 1) return lastSetText(loadType, first, unit, words);
  // One load and its sets are one thing to read: where the line is too long, it breaks before them, not within.
  if (kind === 'timed') return words.t('gym.set.timed', { seconds: sets.map((set) => set.seconds).join(',\u00a0') });
  const reps = sets.map((set) => set.reps).join(',\u00a0');
  if (bodyAlone(kind, first)) return words.t('workout.reps', { count: reps });
  return words.t('gym.set.loaded', {
    load: enteredLoadText({ loadType: kind, weightGrams: first.weightGrams, unit: unitOf(first) }, words.weights),
    unit: words.weights.label(unitOf(first)),
    reps,
  });
}

/** «1 Satz», «3 Sätze». */
export const setsText = (count: number, t: Translator): string => t(count === 1 ? 'workout.sets.one' : 'workout.sets.many', { count });

/**
 * The second line of an exercise under «Als Nächstes»: how far it is where
 * it was begun, and otherwise what comes — as many sets as last time, and
 * the first of them.
 */
export function comingText(
  entry: Pick<SessionExercise, 'exercise' | 'sets' | 'lastRecorded' | 'unit'>,
  standing: Standing,
  settingUnit: WeightUnit,
  words: Words,
): string {
  const { t } = words;
  const last = entry.lastRecorded?.sets ?? [];
  if (standing !== 'untouched') {
    if (last.length === 0) return setsText(entry.sets.length, t);
    return t(last.length === 1 ? 'workout.setsOf.one' : 'workout.setsOf', { done: workingSets(entry.sets), count: last.length });
  }
  const first = last[0];
  if (!first) return t('workout.never');
  return t('workout.planned', {
    sets: setsText(last.length, t),
    set: lastSetText(entry.exercise.loadType ?? 'external', first, entry.unit ?? settingUnit, words),
  });
}
