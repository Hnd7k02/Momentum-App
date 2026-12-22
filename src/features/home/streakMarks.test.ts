import { describe, expect, it } from 'vitest';
import { weekStanding, type StreakWeek } from '../../core/streaks';
import { addWeeks, weekKeyOf } from '../../core/dates';
import { HOME_STREAK_WEEKS, streakMarks } from './streakMarks';

/**
 * The marks under Home's streak (block 2b). They are the core's weeks,
 * handed on: nothing here decides whether a week was held.
 */

const LAST = weekKeyOf('2026-12-09');

/** Weeks ending in the running one, oldest first; each `[trainings, target, paused?]`. */
function weeks(specs: readonly (readonly [number, number, boolean?])[]): StreakWeek[] {
  return specs.map(([trainings, target, paused], index) => {
    const running = index === specs.length - 1;
    const standing = weekStanding(trainings, target);
    return {
      weekKey: addWeeks(LAST, index - (specs.length - 1)),
      trainings,
      target,
      heldFrom: Math.ceil(target / 2),
      standing,
      running,
      paused: paused ?? false,
      breaks: !running && !paused && standing === 'open',
    };
  });
}

describe('streakMarks', () => {
  it('shows eight weeks', () => {
    expect(HOME_STREAK_WEEKS).toBe(8);
  });

  it('is the last eight weeks, oldest first, the running one last', () => {
    const all = weeks(Array.from({ length: 12 }, (_, index) => [index % 4, 3] as const));
    const marks = streakMarks({ weeks: all });
    expect(marks).toHaveLength(8);
    expect(marks.map((mark) => mark.weekKey)).toEqual(all.slice(-8).map((week) => week.weekKey));
    expect(marks[marks.length - 1]).toMatchObject({ weekKey: LAST, running: true });
    expect(marks.slice(0, -1).every((mark) => !mark.running)).toBe(true);
  });

  it('hands on the standing the core gave each week against its own target', () => {
    // Target 4: full from four, held from two. Target 2 in the last weeks: full from two.
    const marks = streakMarks({ weeks: weeks([[4, 4], [2, 4], [1, 4], [0, 4], [2, 2], [1, 2]]) });
    expect(marks.map((mark) => mark.standing)).toEqual(['full', 'held', 'open', 'open', 'full', 'held']);
  });

  it('is fewer marks where the app is younger, and none before it is set up', () => {
    expect(streakMarks({ weeks: weeks([[1, 3], [0, 3]]) })).toHaveLength(2);
    expect(streakMarks({ weeks: [] })).toEqual([]);
  });

  it('shows a week of pause by what was trained in it, never as a miss of its own', () => {
    const marks = streakMarks({ weeks: weeks([[3, 3], [0, 3, true], [2, 3, true], [1, 3]]) });
    expect(marks.map((mark) => mark.standing)).toEqual(['full', 'open', 'held', 'open']);
    // That a pause covered it is handed on: such a week has a mark of its own.
    expect(marks.map((mark) => mark.paused)).toEqual([false, true, true, false]);
  });

  it('takes another count where one is asked for', () => {
    const all = weeks(Array.from({ length: 6 }, () => [3, 3] as const));
    expect(streakMarks({ weeks: all }, 4)).toHaveLength(4);
  });
});
