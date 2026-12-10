import { describe, expect, it } from 'vitest';
import type { GymSetRecord } from '../model';
import { compareSetsDone, compareWorkouts, isEarlierWorkout, placeOfSet, workoutPlaces, type WorkoutPlace } from './workoutOrder';

/**
 * The order of a day's workouts and of their sets (D250, D150): one order,
 * the same on every device, whatever order the rows come in.
 */

const DAY = '2026-11-13';

const workout = (id: string, date: string, hour: number, created = hour): WorkoutPlace => ({
  id,
  date,
  performedAt: `${date}T${String(hour).padStart(2, '0')}:00:00.000Z`,
  createdAt: `${date}T${String(created).padStart(2, '0')}:00:00.000Z`,
});

const set = (id: string, sessionId: string, date: string, order: number, created = '2026-11-13T12:00:00.000Z') =>
  ({ id, sessionId, date, order, createdAt: created }) as Pick<GymSetRecord, 'id' | 'sessionId' | 'date' | 'order' | 'createdAt'>;

/** Every order of a list (a handful of entries at most). */
function permutations<T>(list: readonly T[]): T[][] {
  if (list.length <= 1) return [[...list]];
  return list.flatMap((head, index) =>
    permutations([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [head, ...rest]),
  );
}

describe('the workouts of a day', () => {
  it('stand in the order they began: by day, then by when they began, then by when they were stored, then by id', () => {
    const pull = workout('b_pull', DAY, 9);
    const free = workout('a_free', DAY, 19);
    const twin = workout('c_twin', DAY, 19);
    const sameStamp = workout('d_same', DAY, 19, 20);
    const yesterday = workout('z_yesterday', '2026-11-12', 23);
    // A workout entered today for yesterday began today, and still stands on its own day.
    const late = { ...workout('y_late', '2026-11-12', 23), performedAt: '2026-11-13T21:00:00.000Z' };
    const ordered = [late, yesterday, pull, free, twin, sameStamp].sort(compareWorkouts);
    expect(ordered.map((entry) => entry.id)).toEqual(['z_yesterday', 'y_late', 'b_pull', 'a_free', 'c_twin', 'd_same']);
    for (const order of permutations([pull, free, twin, sameStamp, yesterday])) {
      expect([...order].sort(compareWorkouts).map((entry) => entry.id)).toEqual(['z_yesterday', 'b_pull', 'a_free', 'c_twin', 'd_same']);
    }
  });

  it('an earlier one is never the workout itself, and a draft comes after every workout of its day', () => {
    const pull = workout('pull', DAY, 9);
    const free = workout('free', DAY, 19);
    expect(isEarlierWorkout(pull, free)).toBe(true);
    expect(isEarlierWorkout(free, pull)).toBe(false);
    expect(isEarlierWorkout(free, free)).toBe(false);
    expect(isEarlierWorkout(free, { date: DAY })).toBe(true);
    expect(isEarlierWorkout(workout('next', '2026-11-14', 6), { date: DAY })).toBe(false);
    expect(isEarlierWorkout(workout('before', '2026-11-12', 23), pull)).toBe(true);
  });
});

describe('the sets of a day', () => {
  it('stand in the order of their workouts, then in their own order — each workout counts from 0', () => {
    const places = workoutPlaces([workout('evening', DAY, 19), workout('morning', DAY, 9)]);
    const sets = [
      set('e0', 'evening', DAY, 0),
      set('e1', 'evening', DAY, 1),
      set('m0', 'morning', DAY, 0),
      set('m1', 'morning', DAY, 1),
      set('m2', 'morning', DAY, 2),
      set('y5', 'yesterday', '2026-11-12', 5),
    ];
    for (const order of permutations(sets)) {
      expect([...order].sort(compareSetsDone(places)).map((entry) => entry.id)).toEqual(['y5', 'm0', 'm1', 'm2', 'e0', 'e1']);
    }
  });

  it('of a workout that is not known stand on their day under its id', () => {
    expect(placeOfSet({ sessionId: 'gone', date: DAY }, new Map())).toEqual({ id: 'gone', date: DAY, performedAt: '', createdAt: '' });
  });
});
