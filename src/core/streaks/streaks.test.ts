import { describe, expect, it } from 'vitest';
import { buildConfigSnapshot } from '../config/snapshot';
import { addDays, startOfWeek, weekKeyOf, type DateKey } from '../dates';
import type { ConfigSnapshotRecord, PausePeriodRecord } from '../model';
import { NO_STREAK, heldFrom, weekStanding, weekStreak } from './index';

/**
 * K4 (D222): held, full, the streak, the full weeks.
 */

/** A Monday. The app is set up on it unless a test says otherwise. */
const SETUP = '2026-09-07';

const snapshot = (effectiveFrom: DateKey, weeklyTarget: number, id = effectiveFrom): ConfigSnapshotRecord => ({
  id,
  effectiveFrom,
  createdAt: `${effectiveFrom}T08:00:00.000Z`,
  config: buildConfigSnapshot(weeklyTarget),
});

const pause = (from: DateKey, to: DateKey | null): PausePeriodRecord => ({
  id: `pause-${from}`,
  from,
  to,
  reason: null,
  createdAt: `${from}T08:00:00.000Z`,
  updatedAt: `${from}T08:00:00.000Z`,
});

/** The Monday of the week `weeks` after the setup week. */
const monday = (weeks: number): DateKey => addDays(startOfWeek(SETUP), 7 * weeks);

/** Training days: for each week after the setup week, on that many of its days. */
function trainings(perWeek: readonly number[]): DateKey[] {
  return perWeek.flatMap((count, week) => Array.from({ length: count }, (_, day) => addDays(monday(week), day)));
}

/** The streak on the Wednesday of the week after the weeks given, target 3 throughout. */
function streakAfter(perWeek: readonly number[], pauses: PausePeriodRecord[] = [], target = 3) {
  return weekStreak(trainings(perWeek), [snapshot(SETUP, target)], pauses, addDays(monday(perWeek.length), 2));
}

describe('held and full', () => {
  it('is held from half the target, rounded up', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(heldFrom)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  });

  it('is full when the target is reached, held from half of it, open below', () => {
    expect(weekStanding(5, 5)).toBe('full');
    expect(weekStanding(6, 5)).toBe('full');
    expect(weekStanding(4, 5)).toBe('held');
    expect(weekStanding(3, 5)).toBe('held');
    expect(weekStanding(2, 5)).toBe('open');
    expect(weekStanding(0, 5)).toBe('open');
    // With a target of one or two, held and full are the same week.
    expect(weekStanding(1, 1)).toBe('full');
    expect(weekStanding(1, 2)).toBe('held');
    expect(weekStanding(0, 1)).toBe('open');
  });
});

describe('the streak', () => {
  it('is nothing before the app is set up', () => {
    expect(weekStreak(['2026-09-08'], [], [], '2026-09-10')).toEqual(NO_STREAK);
    expect(NO_STREAK).toEqual({ current: 0, fullWeeks: 0, weeks: [], thisWeek: null });
    // A first snapshot that lies after today: a clock set back.
    expect(weekStreak([], [snapshot('2026-10-05', 3)], [], '2026-09-10')).toEqual(NO_STREAK);
  });

  it('counts the weeks in a row that are at least held', () => {
    const streak = streakAfter([3, 2, 3, 2]);
    expect(streak.current).toBe(4);
    expect(streak.weeks.map((week) => week.standing)).toEqual(['full', 'held', 'full', 'held', 'open']);
  });

  it('rewards the one who aims at five and manages three, only less than for the full target', () => {
    const streak = streakAfter([3, 5, 3], [], 5);
    expect(streak.current).toBe(3);
    expect(streak.fullWeeks).toBe(1);
  });

  it('ends at a week that ended short of held', () => {
    const streak = streakAfter([3, 3, 1, 2, 3]);
    expect(streak.current).toBe(2);
    expect(streak.weeks[2]).toMatchObject({ standing: 'open', breaks: true });
  });

  it('is nought after a week without a workout', () => {
    expect(streakAfter([3, 3, 0]).current).toBe(0);
  });

  it('counts a day once, however often it is listed', () => {
    const days = [monday(0), monday(0), monday(0)];
    const streak = weekStreak(days, [snapshot(SETUP, 3)], [], addDays(monday(0), 6));
    expect(streak.thisWeek).toMatchObject({ trainings: 1, standing: 'open' });
  });
});

describe('the running week', () => {
  it('never breaks the streak while it runs', () => {
    // Two held weeks, and on the Wednesday of the third nothing yet.
    const streak = streakAfter([2, 2]);
    expect(streak.current).toBe(2);
    expect(streak.thisWeek).toMatchObject({ running: true, standing: 'open', breaks: false, trainings: 0 });
  });

  it('counts as soon as it is held', () => {
    const days = [...trainings([2, 2]), monday(2), addDays(monday(2), 1)];
    const streak = weekStreak(days, [snapshot(SETUP, 3)], [], addDays(monday(2), 2));
    expect(streak.current).toBe(3);
    expect(streak.thisWeek).toMatchObject({ standing: 'held', trainings: 2 });
  });

  it('breaks the streak once it has ended short of held', () => {
    const days = [...trainings([2, 2]), monday(2)];
    const onSunday = weekStreak(days, [snapshot(SETUP, 3)], [], addDays(monday(2), 6));
    const nextMonday = weekStreak(days, [snapshot(SETUP, 3)], [], monday(3));
    expect(onSunday.current).toBe(2);
    expect(nextMonday.current).toBe(0);
  });

  it('leaves a workout dated after today out of nothing here: the caller hands in what it has', () => {
    // The service filters; the pure function counts what it is given.
    const streak = weekStreak([monday(0), addDays(monday(0), 1)], [snapshot(SETUP, 3)], [], monday(0));
    expect(streak.thisWeek?.trainings).toBe(2);
  });
});

describe('full weeks', () => {
  it('is a counter over all time that a break does not reset', () => {
    const streak = streakAfter([3, 4, 0, 3, 2]);
    expect(streak.fullWeeks).toBe(3);
    expect(streak.current).toBe(2);
  });

  it('counts the running week once it is full', () => {
    const days = [monday(0), addDays(monday(0), 1), addDays(monday(0), 2)];
    expect(weekStreak(days, [snapshot(SETUP, 3)], [], addDays(monday(0), 2))).toMatchObject({ current: 1, fullWeeks: 1 });
  });
});

describe('a week with a day of pause', () => {
  it('is neither a break nor a gain', () => {
    const streak = streakAfter([3, 2, 0, 2], [pause(monday(2), addDays(monday(2), 6))]);
    expect(streak.current).toBe(3);
    expect(streak.weeks[2]).toMatchObject({ standing: 'open', paused: true, breaks: false });
  });

  it('is one with a single paused day', () => {
    const oneDay = [pause(addDays(monday(2), 6), addDays(monday(2), 6))];
    expect(streakAfter([3, 2, 1, 2], oneDay).current).toBe(3);
    expect(streakAfter([3, 2, 1, 2]).current).toBe(1);
  });

  it('counts all the same when it was held or full', () => {
    const paused = [pause(addDays(monday(2), 4), addDays(monday(2), 6))];
    const held = streakAfter([3, 2, 2, 2], paused);
    expect(held.current).toBe(4);
    const full = streakAfter([3, 2, 3, 2], paused);
    expect(full).toMatchObject({ current: 4, fullWeeks: 2 });
  });

  it('keeps a streak across a pause of several weeks', () => {
    const streak = streakAfter([3, 2, 0, 0, 0, 2], [pause(monday(2), addDays(monday(4), 6))]);
    expect(streak.current).toBe(3);
  });

  it('is every week a pause touches: one that runs from Sunday to Monday touches two', () => {
    const streak = streakAfter([3, 0, 0, 2], [pause(addDays(monday(1), 6), monday(2))]);
    expect(streak.weeks.slice(1, 3).map((week) => week.paused)).toEqual([true, true]);
    expect(streak.current).toBe(2);
  });
});

describe('the week the app was set up in (assumption A9)', () => {
  /** Set up on a Thursday. */
  const thursday = addDays(SETUP, 3);

  it('is never a break', () => {
    const days = [addDays(monday(1), 0), addDays(monday(1), 1)];
    const streak = weekStreak(days, [snapshot(thursday, 3)], [], addDays(monday(2), 2));
    expect(streak.weeks[0]).toMatchObject({ weekKey: weekKeyOf(SETUP), standing: 'open', breaks: false, trainings: 0 });
    expect(streak.current).toBe(1);
  });

  it('counts when it is held or full', () => {
    const days = [thursday, addDays(thursday, 1), ...[0, 1].map((day) => addDays(monday(1), day))];
    const streak = weekStreak(days, [snapshot(thursday, 3)], [], addDays(monday(2), 2));
    expect(streak.weeks[0]).toMatchObject({ standing: 'held' });
    expect(streak.current).toBe(2);
  });

  it('takes the first snapshot’s target, though it began after the Monday', () => {
    const streak = weekStreak([], [snapshot(thursday, 5)], [], addDays(thursday, 1));
    expect(streak.thisWeek).toMatchObject({ target: 5, heldFrom: 3 });
  });

  it('is the first week there is: a week before it has no target and takes no part', () => {
    const before = addDays(SETUP, -3);
    const streak = weekStreak([before], [snapshot(thursday, 3)], [], addDays(thursday, 2));
    expect(streak.weeks).toHaveLength(1);
    expect(streak.weeks[0]?.trainings).toBe(0);
  });
});

describe('a week takes its target from its Monday (D127)', () => {
  it('applies a change from the next week', () => {
    // Target 3; raised to 5 on the Wednesday of the second week.
    const snapshots = [snapshot(SETUP, 3, 'a'), snapshot(addDays(monday(1), 2), 5, 'b')];
    const days = trainings([3, 3, 3]);
    const streak = weekStreak(days, snapshots, [], addDays(monday(3), 2));
    expect(streak.weeks.map((week) => week.target)).toEqual([3, 3, 5, 5]);
    // Three workouts: full under 3, held under 5.
    expect(streak.weeks.map((week) => week.standing)).toEqual(['full', 'full', 'held', 'open']);
    expect(streak).toMatchObject({ current: 3, fullWeeks: 2 });
  });

  it('applies a change made on a Monday to that week', () => {
    const snapshots = [snapshot(SETUP, 3, 'a'), snapshot(monday(1), 5, 'b')];
    const streak = weekStreak(trainings([3, 3]), snapshots, [], addDays(monday(1), 6));
    expect(streak.weeks.map((week) => week.target)).toEqual([3, 5]);
  });

  it('does not rewrite a week lived under a lower target when the target rises', () => {
    const days = trainings([2, 2, 2]);
    const before = weekStreak(days, [snapshot(SETUP, 3, 'a')], [], addDays(monday(3), 1));
    const after = weekStreak(days, [snapshot(SETUP, 3, 'a'), snapshot(addDays(monday(3), 1), 7, 'b')], [], addDays(monday(3), 1));
    expect(after.weeks.slice(0, 3)).toEqual(before.weeks.slice(0, 3));
    expect(after.current).toBe(3);
  });
});

describe('derived on every load (assumption A11)', () => {
  it('gives another answer once a workout is logged for a past day', () => {
    const base = trainings([3, 1, 2]);
    const today = addDays(monday(3), 0);
    expect(weekStreak(base, [snapshot(SETUP, 3)], [], today).current).toBe(1);
    // Yesterday, the Sunday of the third week, is inside the write window —
    // and the second week, with a second workout, would have been held.
    const mended = [...base, addDays(monday(1), 3)];
    expect(weekStreak(mended, [snapshot(SETUP, 3)], [], today).current).toBe(3);
  });

  it('is the same for the same facts in any order', () => {
    const days = trainings([3, 2, 0, 4, 2]);
    const args = [[snapshot(SETUP, 3)], [pause(monday(2), addDays(monday(2), 2))], addDays(monday(5), 3)] as const;
    expect(weekStreak([...days].reverse(), ...args)).toEqual(weekStreak(days, ...args));
  });
});
