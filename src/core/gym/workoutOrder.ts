import type { DateKey } from '../dates';
import type { GymSetRecord } from '../model';

/**
 * The order of a day's workouts, and of the sets in them (D250).
 *
 * A day can hold more than one workout. They stand in the order they
 * began: by `performedAt`, then `createdAt`, then the session's id — the
 * stamps every workout is written with, so the order is the same on every
 * device and never left to how the database happens to return two
 * workouts begun in the same millisecond. Two workouts of different days
 * are ordered by their days first: a workout entered later for a past day
 * still stands on that day.
 *
 * A set's place in its day is its workout's place, then its own place in
 * the workout (`order`, which counts per workout), then when it was
 * stored, then its id — so the same sets give the same bits on every
 * device (D150), however many workouts the day holds.
 *
 * Pure: the stamps in, an order out.
 */

/** A workout, as far as its place among the workouts reads it. */
export interface WorkoutPlace {
  capturedDayV1?: DateKey;
  id: string;
  date: DateKey;
  performedAt: string;
  createdAt: string;
}

/**
 * A workout that is still a draft on its day (D128): it becomes a session
 * with its first set, and then stands after every workout the day holds.
 */
export interface DraftPlace {
  date: DateKey;
}

/** The workout a reading is for: a stored one by its place, or a draft on its day. */
export type ThisWorkout = WorkoutPlace | DraftPlace;

/** Code-unit order: the same on every device, whatever its locale collates. */
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Two workouts in the order they stand: by day, then by when each began, then by id. */
export function compareWorkouts(a: WorkoutPlace, b: WorkoutPlace): number {
  return (
    compareText(a.date, b.date) ||
    compareText(a.performedAt, b.performedAt) ||
    compareText(a.createdAt, b.createdAt) ||
    compareText(a.id, b.id)
  );
}

/**
 * Whether `other` stands before the workout `than` — never the workout
 * itself. A draft comes after every workout of its day.
 */
export function isEarlierWorkout(other: WorkoutPlace, than: ThisWorkout): boolean {
  if (other.date !== than.date) return other.date < than.date;
  if (!('id' in than)) return true;
  return compareWorkouts(other, than) < 0;
}

/** Each workout's place, by its id. */
export type WorkoutPlaces = ReadonlyMap<string, WorkoutPlace>;

export function workoutPlaces(workouts: readonly WorkoutPlace[]): Map<string, WorkoutPlace> {
  return new Map(
    workouts.map((workout) => [
      workout.id,
      {
        id: workout.id, date: workout.date, performedAt: workout.performedAt, createdAt: workout.createdAt,
        ...(workout.capturedDayV1 ? { capturedDayV1: workout.capturedDayV1 } : {}),
      },
    ]),
  );
}

/** A set, as far as its place in the day reads it. */
export type PlacedSet = Pick<GymSetRecord, 'id' | 'sessionId' | 'date' | 'order' | 'createdAt'>;

/**
 * The workout a set belongs to. A set whose workout is not known stands on
 * its own day under its workout's id, before every workout that is.
 */
export function placeOfSet(set: Pick<GymSetRecord, 'sessionId' | 'date'>, places: WorkoutPlaces): WorkoutPlace {
  return places.get(set.sessionId) ?? { id: set.sessionId, date: set.date, performedAt: '', createdAt: '' };
}

/**
 * Two sets of one day — or of two days — in the order they were done: by
 * day, the order of the day's workouts, the set's place in its workout,
 * when it was stored, and last its id.
 */
export function compareSetsDone(places: WorkoutPlaces): (a: PlacedSet, b: PlacedSet) => number {
  return (a, b) =>
    compareText(a.date, b.date) ||
    (a.sessionId === b.sessionId ? 0 : compareWorkouts(placeOfSet(a, places), placeOfSet(b, places))) ||
    a.order - b.order ||
    compareText(a.createdAt, b.createdAt) ||
    compareText(a.id, b.id);
}
