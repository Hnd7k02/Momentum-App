import { setClock } from '../../../core/clock';
import type { DateKey } from '../../../core/dates';
import type { WeightUnit } from '../../../core/gym/weight';
import type { GymSessionRecord } from '../../../core/model';
import { applyOnboarding } from '../configurationService';
import { addSet, createSession, ensureExerciseCatalogue, finishSession } from '../gymService';

/**
 * A device for the tests of the storage layer (WP4 block 1b): set up as the
 * introduction sets one up, and trained on as the workout screen trains —
 * through the services, never by writing rows a build could not have
 * written.
 */

/** The local clock at an hour of a day. */
export function at(day: DateKey, hour = 9): Date {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour, 0, 0);
}

/** Stops the clock at an hour of a day. */
export function freezeAt(day: DateKey, hour = 9): void {
  setClock({ now: () => at(day, hour) });
}

/** A device the introduction has set up, with the catalogue seeded. */
export async function setUpDevice(weeklyTarget = 3, weightUnit: WeightUnit = 'kg'): Promise<void> {
  await applyOnboarding({ weeklyTarget, weightUnit });
  await ensureExerciseCatalogue();
}

/** One set as a test writes it: the exercise, the weight in kilograms, the repetitions. */
export type SetSpec = readonly [exerciseId: string, kg: number, reps: number];

/**
 * A finished workout on `day`, logged on that day at `hour`: the clock is
 * moved there first, as time moves, and stays there. A second one on the
 * same day is a workout of its own (D250) — give it a later hour, so the
 * two stand in the order they were done.
 */
export async function logWorkout(day: DateKey, sets: readonly SetSpec[], hour = 18): Promise<GymSessionRecord> {
  freezeAt(day, hour);
  const session = await createSession(day, day);
  for (const [exerciseId, kg, reps] of sets) {
    await addSet({ sessionId: session.id, exerciseId, reps, weightGrams: Math.round(kg * 1000) }, day);
  }
  return (await finishSession(session.id, day)) ?? session;
}
