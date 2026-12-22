import { addDays, type DateKey } from '../dates';
import type { Attempt } from '../model/v5';

/**
 * Heavy singles for the check data: half a year of attempts at three lifts,
 * two of them missed, so that a preview shows the room of the best singles
 * with something in it. Each fits the loads the profile trains with. The
 * same `today` gives the same rows.
 */
const SINGLES: readonly (readonly [exerciseId: string, daysBack: number, kg: number, success: boolean])[] = [
  ['ex_squat', 171, 100, true],
  ['ex_squat', 108, 107.5, true],
  ['ex_squat', 52, 112.5, false],
  ['ex_squat', 45, 112.5, true],
  ['ex_bench_press', 163, 72.5, true],
  ['ex_bench_press', 96, 77.5, true],
  ['ex_bench_press', 40, 80, true],
  ['ex_bench_press', 9, 82.5, false],
  ['ex_deadlift', 150, 120, true],
  ['ex_deadlift', 87, 130, true],
  ['ex_deadlift', 24, 140, true],
];

export function checkSingles(today: DateKey): { prAttempts: Attempt[] } {
  return {
    prAttempts: SINGLES.map(([exerciseId, daysBack, kg, success]) => {
      const date = addDays(today, -daysBack);
      return {
        id: `check_single_${exerciseId}_${date}`,
        date,
        exerciseId,
        weightGrams: Math.round(kg * 1000),
        success,
        createdAt: `${date}T17:30:00.000Z`,
      };
    }),
  };
}
