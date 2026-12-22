import type { StreakWeek, WeekStanding, WeekStreak } from '../../core/streaks';
import type { WeekKey } from '../../core/dates';

/** How many weeks Home's streak shows as marks (contract §6, `final-home`). */
export const HOME_STREAK_WEEKS = 8;

/** One week as a mark: how it stood against its own target. */
export interface StreakMark {
  weekKey: WeekKey;
  standing: WeekStanding;
  running: boolean;
  /** A pause covered at least one of its days: short of held, it broke nothing. */
  paused: boolean;
}

/**
 * The marks under Home's streak (block 2b, contract §6): the last weeks,
 * oldest first, the running one last — fewer where the app is younger.
 *
 * It decides nothing: a week's standing is the core's (`core/streaks`),
 * read against the week's own target, and so is that a pause covered it —
 * a week of pause that was not held is no miss, and has a mark of its own.
 */
export function streakMarks(streak: Pick<WeekStreak, 'weeks'>, count: number = HOME_STREAK_WEEKS): StreakMark[] {
  return streak.weeks
    .slice(-count)
    .map(({ weekKey, standing, running, paused }: StreakWeek) => ({ weekKey, standing, running, paused }));
}
