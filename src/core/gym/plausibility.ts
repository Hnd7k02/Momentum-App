import { GYM_PLAUSIBILITY } from '../config/constants';
import type { ExerciseLoadType } from '../model';
import { effectiveLoadGrams } from './load';

/**
 * The question before a set is stored (K6, O3): «Stimmt das?»
 *
 * A slip of the finger — «800» for «80» — would be a record, would move a
 * trend and would reach every milestone at once. So a set whose load lies
 * far above anything the exercise has seen is asked about first, and
 * stored only after the answer.
 *
 * **What is compared is a load, not a score** (O3a): the set's effective
 * load — on a bodyweight exercise the body with what is added to it —
 * against the highest load ever recorded for the exercise, whatever its
 * repetitions were and warm-ups included. Asked beyond one and a half
 * times of it. **An exercise without a set has nothing to compare with**
 * (O3b) and asks from 200 kg. **A hold** asks from twice the longest hold
 * so far (O3c): half as long again is an ordinary step on a plank. A first
 * hold is never asked about — there is no length a first hold could not
 * have.
 *
 * It compares the user's sets with the user's sets and with nobody
 * (D150): the 200 kg is where a first set of anything is more likely a
 * typing error than a lift, and it only asks — it refuses nothing.
 *
 * Pure. What the highest load is, is read from the sets on every load and
 * stored nowhere.
 */

/** What an exercise has seen so far. */
export interface LoadHistory {
  /** The highest effective load of any set of the exercise, in grams; `null` where no set has one. */
  highestGrams: number | null;
  /** The longest hold of the exercise, in seconds; `null` where it has none. */
  longestSeconds: number | null;
}

export const NO_LOAD_HISTORY: LoadHistory = { highestGrams: null, longestSeconds: null };

/** Why a set is asked about. */
export type Doubt =
  | {
      about: 'load';
      /** The load the set would be stored with. */
      grams: number;
      /** The highest load so far; `null` on an exercise without one. */
      highestGrams: number | null;
    }
  | { about: 'seconds'; seconds: number; longestSeconds: number };

export interface DoubtedSet {
  loadType: ExerciseLoadType;
  /** The typed load: the bar, the added weight, the machine's help. */
  weightGrams: number;
  seconds?: number;
  /** The bodyweight in force on the set's day, or `null`. */
  bodyweightGrams: number | null;
}

/** Whether a set is to be asked about before it is stored, and why. */
export function doubtAbout(set: DoubtedSet, history: LoadHistory): Doubt | null {
  if (set.loadType === 'timed') {
    if (set.seconds === undefined || history.longestSeconds === null || history.longestSeconds <= 0) return null;
    return set.seconds >= history.longestSeconds * GYM_PLAUSIBILITY.SECONDS_FACTOR
      ? { about: 'seconds', seconds: set.seconds, longestSeconds: history.longestSeconds }
      : null;
  }
  const grams =
    effectiveLoadGrams(set) ??
    // A body nobody has weighed yet carries at least what was put on it.
    (set.loadType === 'bodyweight' && set.weightGrams > 0 ? set.weightGrams : null);
  if (grams === null) return null;
  if (history.highestGrams === null || history.highestGrams <= 0) {
    return grams >= GYM_PLAUSIBILITY.FIRST_LOAD_GRAMS ? { about: 'load', grams, highestGrams: null } : null;
  }
  return grams > history.highestGrams * GYM_PLAUSIBILITY.LOAD_FACTOR
    ? { about: 'load', grams, highestGrams: history.highestGrams }
    : null;
}

/**
 * How many times the highest so far a doubted set would be, for the
 * sentence under the question: a whole number from two — «mehr als
 * neunmal», `more` unless it is that exactly — and one and a half below
 * that. `null` where there is nothing to compare with.
 */
export function doubtFactor(doubt: Doubt): { times: number; more: boolean } | null {
  const [now, before] = doubt.about === 'load' ? [doubt.grams, doubt.highestGrams] : [doubt.seconds, doubt.longestSeconds];
  if (before === null || before <= 0) return null;
  if (now < before * 2) return { times: 1.5, more: true };
  const times = Math.floor(now / before);
  return { times, more: now > before * times };
}

/** The highest load and the longest hold among sets given by their effective load and seconds. */
export function loadHistoryOf(sets: Iterable<{ effectiveGrams: number | null; seconds?: number }>): LoadHistory {
  let highestGrams: number | null = null;
  let longestSeconds: number | null = null;
  for (const set of sets) {
    if (set.seconds !== undefined) {
      if (set.seconds > 0 && (longestSeconds === null || set.seconds > longestSeconds)) longestSeconds = set.seconds;
      continue;
    }
    const grams = set.effectiveGrams;
    if (grams !== null && grams > 0 && (highestGrams === null || grams > highestGrams)) highestGrams = grams;
  }
  return { highestGrams, longestSeconds };
}
