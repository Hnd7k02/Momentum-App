import { describe, expect, it } from 'vitest';
import { weekStreak, type StreakWeek } from './index';

const week = (met: boolean, inProgress = false): StreakWeek => ({
  weekKey: '2025-W01',
  met,
  inProgress,
});

describe('weekly target streak', () => {
  it('counts consecutive weeks the target was met', () => {
    expect(weekStreak([week(true), week(true)])).toEqual({ current: 2, best: 2 });
  });

  it('breaks on a finished week that missed the target', () => {
    const streak = weekStreak([week(true), week(true), week(false), week(true)]);
    expect(streak.current).toBe(1);
    expect(streak.best).toBe(2);
  });

  it('does not break on the week still running', () => {
    // Three sessions short on a Tuesday is not a broken streak yet.
    const streak = weekStreak([week(true), week(true), week(false, true)]);
    expect(streak.current).toBe(2);
    expect(streak.best).toBe(2);
  });

  it('extends once the running week meets its target', () => {
    const streak = weekStreak([week(true), week(true), week(true, true)]);
    expect(streak.current).toBe(3);
  });
});
