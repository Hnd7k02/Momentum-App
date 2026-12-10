import { describe, expect, it } from 'vitest';
import { buildConfigSnapshot } from '../config/snapshot';
import { addDays, startOfWeek, type DateKey } from '../dates';
import type { ConfigSnapshotRecord, PausePeriodRecord } from '../model';
import { NO_STREAK, weekStreak } from '../streaks';
import {
  MILESTONE_COUNT,
  MILESTONE_SERIES,
  milestonesOf,
  milestonesReachedThrough,
  type MilestoneSeriesId,
  type MilestoneSet,
  type Milestones,
} from './milestones';

/**
 * K5 (O1, D240): the list, what reaches a mark, and that a mark stands on
 * its set and on nothing stored.
 */

const DAY = '2026-11-02';

const lift = (exerciseId: string, kg: number, reps = 1, date: DateKey = DAY, extra: Partial<MilestoneSet> = {}): MilestoneSet => ({
  exerciseId,
  date,
  weightGrams: Math.round(kg * 1000),
  reps,
  ...extra,
});

const none = (): number | null => null;

function read(sets: MilestoneSet[], bodyweightGramsOn: (date: DateKey) => number | null = none): Milestones {
  return milestonesOf({ sets, bodyweightGramsOn, streak: NO_STREAK, trainingDays: [] });
}

const row = (milestones: Milestones, id: MilestoneSeriesId) => milestones.series.find((series) => series.id === id)!;
const reachedMarks = (milestones: Milestones, id: MilestoneSeriesId) =>
  row(milestones, id)
    .marks.filter((mark) => mark.reachedOn !== null)
    .map((mark) => mark.mark);

describe('the list (O1)', () => {
  it('has 46 marks in twelve rows', () => {
    expect(MILESTONE_SERIES).toHaveLength(12);
    expect(MILESTONE_COUNT).toBe(46);
    expect(MILESTONE_SERIES.map((series) => [series.id, series.marks.length])).toEqual([
      ['bench', 9],
      ['squat', 5],
      ['deadlift', 6],
      ['overheadPress', 4],
      ['pullUps', 5],
      ['dips', 2],
      ['muscleUp', 2],
      ['benchRelative', 2],
      ['squatRelative', 2],
      ['deadliftRelative', 2],
      ['streak', 4],
      ['fullWeeks', 3],
    ]);
  });

  it('names one exercise of the catalogue per row, and none for the weeks (1g)', () => {
    expect(MILESTONE_SERIES.map((series) => series.exerciseId)).toEqual([
      'ex_bench_press',
      'ex_squat',
      'ex_deadlift',
      'ex_overhead_press',
      'ex_pull_up',
      'ex_dip',
      'ex_muscle_up',
      'ex_bench_press',
      'ex_squat',
      'ex_deadlift',
      null,
      null,
    ]);
  });

  it('is open everywhere without a set, and counts nothing towards anything', () => {
    const milestones = read([]);
    expect(milestones.reached).toBe(0);
    expect(milestones.total).toBe(46);
    expect(milestones.nextUp).toBeNull();
    for (const series of milestones.series) {
      expect(series.highest).toBeNull();
      // No data is not a zero.
      expect(series.have).toBeNull();
      expect(series.missing).toBeNull();
    }
  });
});

describe('a weight mark', () => {
  it('is reached by one repetition at the load or more, and every mark below with it', () => {
    const milestones = read([lift('ex_bench_press', 87.5, 1)]);
    expect(reachedMarks(milestones, 'bench')).toEqual([40, 60, 80]);
    expect(row(milestones, 'bench').highest?.mark).toBe(80);
    expect(row(milestones, 'bench').next?.mark).toBe(100);
    expect(row(milestones, 'bench').have).toBe(87_500);
    expect(row(milestones, 'bench').need).toBe(100_000);
  });

  it('counts a warm-up: moved is moved (1a)', () => {
    // A mark does not read the warm-up flag at all — a set is a set.
    expect(reachedMarks(read([lift('ex_squat', 60, 5)]), 'squat')).toEqual([60]);
  });

  it('is kilograms whatever was typed: 220 lb do not reach 100 kg (1b)', () => {
    // 220 lb are 99 790 g.
    const milestones = read([{ exerciseId: 'ex_bench_press', date: DAY, weightGrams: 99_790, reps: 3 }]);
    expect(reachedMarks(milestones, 'bench')).toEqual([40, 60, 80]);
    expect(reachedMarks(read([lift('ex_bench_press', 100)]), 'bench')).toEqual([40, 60, 80, 100]);
  });

  it('needs a repetition', () => {
    expect(reachedMarks(read([lift('ex_deadlift', 140, 0)]), 'deadlift')).toEqual([]);
  });

  it('is dated by the earliest day that reached it', () => {
    const milestones = read([lift('ex_bench_press', 60, 5, '2026-11-09'), lift('ex_bench_press', 60, 5, '2026-10-05'), lift('ex_bench_press', 80, 1, '2026-11-16')]);
    const marks = row(milestones, 'bench').marks;
    expect(marks.find((mark) => mark.mark === 60)?.reachedOn).toBe('2026-10-05');
    expect(marks.find((mark) => mark.mark === 80)?.reachedOn).toBe('2026-11-16');
  });

  it('counts only the exercise it names (1g)', () => {
    const milestones = read([lift('ex_incline_press', 100), lift('ex_front_squat', 140), lift('ex_romanian_deadlift', 180), lift('custom_1', 200)]);
    expect(milestones.reached).toBe(0);
  });
});

describe('repetitions with the body (1c)', () => {
  it('counts the most repetitions in one set, weight added or not', () => {
    const milestones = read([
      lift('ex_pull_up', 0, 6, DAY, { loadType: 'bodyweight' }),
      lift('ex_pull_up', 10, 11, DAY, { loadType: 'bodyweight' }),
    ]);
    expect(reachedMarks(milestones, 'pullUps')).toEqual([1, 5, 10]);
    expect(row(milestones, 'pullUps').have).toBe(11);
  });

  it('counts nothing done with a machine\'s help', () => {
    const milestones = read([lift('ex_pull_up', 20, 12, DAY, { loadType: 'assisted' }), lift('ex_dip', 20, 20, DAY, { loadType: 'assisted' })]);
    expect(milestones.reached).toBe(0);
    expect(row(milestones, 'pullUps').have).toBeNull();
  });

  it('has the first muscle-up and five in one set', () => {
    expect(reachedMarks(read([lift('ex_muscle_up', 0, 1, DAY, { loadType: 'bodyweight' })]), 'muscleUp')).toEqual([1]);
    expect(reachedMarks(read([lift('ex_muscle_up', 0, 5, DAY, { loadType: 'bodyweight' })]), 'muscleUp')).toEqual([1, 5]);
  });
});

describe('relative to the bodyweight (1d)', () => {
  it('is read against the weight entry in force on the day of the set', () => {
    const bodyweight = (date: DateKey) => (date >= '2026-11-01' ? 80_000 : null);
    const milestones = read([lift('ex_bench_press', 80, 1), lift('ex_squat', 119.5, 3), lift('ex_deadlift', 200, 1)], bodyweight);
    expect(reachedMarks(milestones, 'benchRelative')).toEqual([10]);
    expect(row(milestones, 'benchRelative').have).toBe(100);
    // 119,5 kg at 80 kg is 1,49×: short of 1,5×.
    expect(reachedMarks(milestones, 'squatRelative')).toEqual([]);
    expect(row(milestones, 'squatRelative').have).toBe(149);
    expect(row(milestones, 'squatRelative').need).toBe(150);
    expect(reachedMarks(milestones, 'deadliftRelative')).toEqual([20, 25]);
  });

  it('stays open, and says what is missing, without a weight entry on or before the set', () => {
    const later = (date: DateKey) => (date >= '2026-12-01' ? 80_000 : null);
    const milestones = read([lift('ex_bench_press', 120, 1)], later);
    expect(reachedMarks(milestones, 'benchRelative')).toEqual([]);
    expect(row(milestones, 'benchRelative').missing).toBe('bodyweight');
    // The weight mark does not need one.
    expect(reachedMarks(milestones, 'bench')).toEqual([40, 60, 80, 100, 120]);
  });

  it('never reads a weight measured after the set', () => {
    // 60 kg on the bar at 80 kg is 0,75×. A weight of 55 kg measured a month
    // later must not make it 1×.
    const bodyweight = (date: DateKey) => (date >= '2026-12-01' ? 55_000 : 80_000);
    expect(reachedMarks(read([lift('ex_bench_press', 60, 1)], bodyweight), 'benchRelative')).toEqual([]);
  });
});

describe('the marks of the weeks', () => {
  const SETUP = '2026-06-01'; // a Monday
  const snapshot = (target: number): ConfigSnapshotRecord => ({
    id: 'config-1',
    effectiveFrom: SETUP,
    createdAt: `${SETUP}T08:00:00.000Z`,
    config: buildConfigSnapshot(target),
  });
  const monday = (week: number): DateKey => addDays(startOfWeek(SETUP), 7 * week);
  const trainings = (perWeek: readonly number[]): DateKey[] =>
    perWeek.flatMap((count, week) => Array.from({ length: count }, (_, day) => addDays(monday(week), day)));

  function weeks(perWeek: readonly number[], pauses: PausePeriodRecord[] = []): Milestones {
    const trainingDays = trainings(perWeek);
    const streak = weekStreak(trainingDays, [snapshot(3)], pauses, addDays(monday(perWeek.length - 1), 6));
    return milestonesOf({ sets: [], bodyweightGramsOn: none, streak, trainingDays });
  }

  it('reaches four weeks in a row on the day the fourth week was held', () => {
    const milestones = weeks([2, 3, 2, 2]);
    expect(reachedMarks(milestones, 'streak')).toEqual([4]);
    // Held from two workouts: the second day of the fourth week.
    expect(row(milestones, 'streak').marks[0]?.reachedOn).toBe(addDays(monday(3), 1));
    expect(row(milestones, 'streak').have).toBe(4);
    expect(row(milestones, 'streak').next?.mark).toBe(12);
  });

  it('keeps a mark the streak reached before it broke, and counts towards the next from the run of today', () => {
    const milestones = weeks([2, 2, 2, 2, 0, 2]);
    expect(reachedMarks(milestones, 'streak')).toEqual([4]);
    // The run of today is one week: that is what stands towards twelve.
    expect(row(milestones, 'streak').have).toBe(1);
  });

  it('counts a day with two workouts once (D250)', () => {
    const twice = (perWeek: readonly number[]): Milestones => {
      const days = trainings(perWeek);
      const trainingDays = [...days, ...days];
      const streak = weekStreak(trainingDays, [snapshot(3)], [], addDays(monday(perWeek.length - 1), 6));
      return milestonesOf({ sets: [], bodyweightGramsOn: none, streak, trainingDays });
    };
    // Every day listed twice is still one held week of one day each: no streak.
    expect(reachedMarks(twice([1, 1, 1, 1]), 'streak')).toEqual([]);
    expect(row(twice([2, 2, 2, 2]), 'streak').marks[0]?.reachedOn).toBe(addDays(monday(3), 1));
  });

  it('names the week’s mark with a workout its day would not be a training day without, and never where another of the day makes it one (D250)', () => {
    const asOf = (trainingDays: DateKey[]): Milestones => {
      const streak = weekStreak(trainingDays, [snapshot(3)], [], addDays(monday(3), 6));
      return milestonesOf({ sets: [], bodyweightGramsOn: none, streak, trainingDays });
    };
    const before = trainings([2, 2, 2, 1]);
    const morning = addDays(monday(3), 1);
    expect(milestonesReachedThrough(asOf(before), asOf([...before, morning])).map((mark) => mark.id)).toEqual(['streak:4']);
    // Another workout of the same day — the evening's without the morning's, or the morning's without the evening's — reaches nothing more.
    expect(milestonesReachedThrough(asOf([...before, morning]), asOf([...before, morning, morning]))).toEqual([]);
  });

  it('opens the mark again when the workouts it stood on are gone', () => {
    expect(reachedMarks(weeks([2, 2, 2, 2]), 'streak')).toEqual([4]);
    expect(reachedMarks(weeks([2, 2, 1, 2]), 'streak')).toEqual([]);
  });

  it('counts full weeks over all time, dated by the workout that made the week full', () => {
    const milestones = weeks([3, 3, 2, 3, 3, 0, 3, 3, 3, 3, 3, 3]);
    expect(reachedMarks(milestones, 'fullWeeks')).toEqual([10]);
    expect(row(milestones, 'fullWeeks').marks[0]?.reachedOn).toBe(addDays(monday(11), 2));
    expect(row(milestones, 'fullWeeks').have).toBe(10);
  });

  it('says nothing of weeks before the app is set up', () => {
    const milestones = read([]);
    expect(row(milestones, 'streak').have).toBeNull();
    expect(row(milestones, 'fullWeeks').have).toBeNull();
  });
});

describe('what comes next, and what a day reached', () => {
  it('names the open mark the user is closest to', () => {
    // 87,5 of 100 kg on the bench is closer than 6 of 10 pull-ups.
    const milestones = read([lift('ex_bench_press', 87.5, 5), lift('ex_pull_up', 0, 6, DAY, { loadType: 'bodyweight' })]);
    expect(milestones.nextUp?.id).toBe('bench');
    expect(milestones.nextUp?.next?.mark).toBe(100);
    expect(milestones.reached).toBe(5);
  });

  it('names of each row the highest mark a workout reached: open without it, reached with it (D250)', () => {
    const earlier = [lift('ex_bench_press', 60, 5, '2026-10-05')];
    const workout = [lift('ex_bench_press', 100, 1, DAY), lift('ex_squat', 60, 5, DAY)];
    expect(milestonesReachedThrough(read(earlier), read([...earlier, ...workout])).map((mark) => mark.id)).toEqual(['bench:100', 'squat:60']);
    expect(milestonesReachedThrough(read([]), read(earlier)).map((mark) => mark.id)).toEqual(['bench:60']);
    // A workout that reached nothing new names nothing.
    expect(milestonesReachedThrough(read(earlier), read(earlier))).toEqual([]);
    // A mark another workout of the day reached as well is not this one's.
    const evening = [lift('ex_bench_press', 100, 2, DAY)];
    expect(milestonesReachedThrough(read([...earlier, ...workout]), read([...earlier, ...workout, ...evening]))).toEqual([]);
  });

  it('opens a mark again when its set is gone: nothing of it is stored', () => {
    const sets = [lift('ex_bench_press', 80, 5, '2026-10-05'), lift('ex_bench_press', 100, 1, DAY)];
    expect(reachedMarks(read(sets), 'bench')).toEqual([40, 60, 80, 100]);
    expect(reachedMarks(read(sets.slice(0, 1)), 'bench')).toEqual([40, 60, 80]);
  });
});
