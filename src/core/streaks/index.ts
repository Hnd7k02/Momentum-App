import type { WeekKey } from '../dates';

/**
 * The week streak, as the app counted it until WP4: consecutive weeks the
 * weekly target was met, the running week never breaking it.
 *
 * Nothing reads it since the rating left (block 1b). It stays as the
 * starting point for K4 (block 2a), which counts a week from half its
 * target — «gehalten» — and knows full weeks and the week of a pause.
 */

export interface Streak {
  current: number;
  best: number;
}

export interface StreakWeek {
  weekKey: WeekKey;
  met: boolean;
  /** A week still running cannot have broken the streak yet. */
  inProgress: boolean;
}

/**
 * Consecutive weeks the target was met.
 *
 * The week in progress can extend the streak once its target is met, but
 * cannot break it before it has finished — the user still has days left.
 */
export function weekStreak(weeks: StreakWeek[]): Streak {
  let current = 0;
  let best = 0;
  for (const week of weeks) {
    if (week.met) {
      current += 1;
      best = Math.max(best, current);
    } else if (!week.inProgress) {
      current = 0;
    }
  }
  return { current, best };
}
