import { describe, expect, it } from 'vitest';
import { GYM_METRIC } from '../config/constants';
import {
  bestWorkingSet,
  exerciseDayValue,
  exerciseDays,
  isScorableSet,
  isWorkingSet,
  median,
  percentChange,
  setScore,
  type ExerciseDayInput,
  type SetInput,
} from './performance';

/**
 * K1 (D219): what a set and an exercise-day are worth.
 *
 * Loads in grams, so every score is an integer and the expectations below
 * are exact — no `toBeCloseTo` anywhere a rule is held.
 */

const METRIC = { repsDivisor: GYM_METRIC.repsDivisor, topSets: GYM_METRIC.topSets };
const kg = (value: number): number => Math.round(value * 1000);

let next = 0;
const set = (weightKg: number, reps: number, extra: Partial<SetInput> = {}): SetInput => {
  next += 1;
  return { id: `s${next}`, reps, weightGrams: kg(weightKg), order: next, ...extra };
};
const sets = (weightKg: number, ...reps: number[]): SetInput[] => reps.map((count) => set(weightKg, count));
const CHEST = [{ muscle: 'chest' as const, share: 100 }];

describe('a set', () => {
  it('counts when it describes work that happened', () => {
    expect(isScorableSet(set(60, 8))).toBe(true);
    expect(isScorableSet(set(60, 0))).toBe(false);
    expect(isScorableSet(set(0, 8))).toBe(false);
    expect(isScorableSet(set(-5, 8))).toBe(false);
    expect(isScorableSet({ ...set(60, 8), reps: Number.NaN })).toBe(false);
    expect(isScorableSet({ ...set(60, 8), weightGrams: 60000.5 })).toBe(false);
  });

  it('is a working set unless it is marked as a warm-up', () => {
    expect(isWorkingSet(set(60, 8))).toBe(true);
    expect(isWorkingSet(set(60, 8, { warmUp: true }))).toBe(false);
    expect(isWorkingSet(set(60, 0))).toBe(false);
  });

  it('scores load × (1 + reps ÷ 30), as an integer', () => {
    // 80 kg × 8: 80 × (1 + 8 ÷ 30) = 101.33 kg — times 30, in grams.
    expect(setScore(set(80, 8), 30)).toBe(80_000 * 38);
    expect(Number.isInteger(setScore(set(62.5, 7), 30))).toBe(true);
  });

  it('rises with more load and with more reps', () => {
    expect(setScore(set(82.5, 8), 30)).toBeGreaterThan(setScore(set(80, 8), 30));
    expect(setScore(set(80, 9), 30)).toBeGreaterThan(setScore(set(80, 8), 30));
  });

  it('takes its divisor from the metric, never from a constant', () => {
    expect(setScore(set(80, 8), 40)).toBe(80_000 * 48);
  });
});

describe('a set held for time (K8)', () => {
  const held = (seconds: number, extra: Partial<SetInput> = {}): SetInput => {
    next += 1;
    return { id: `s${next}`, reps: 0, weightGrams: 0, seconds, order: next, ...extra };
  };

  it('counts when it was held for a whole number of seconds, more than none', () => {
    expect(isScorableSet(held(60))).toBe(true);
    expect(isScorableSet(held(1))).toBe(true);
    expect(isScorableSet(held(0))).toBe(false);
    expect(isScorableSet(held(-5))).toBe(false);
    expect(isScorableSet(held(30.5))).toBe(false);
    expect(isScorableSet(held(Number.NaN))).toBe(false);
  });

  it('scores its seconds, whatever the divisor', () => {
    expect(setScore(held(60), 30)).toBe(60);
    expect(setScore(held(60), 40)).toBe(60);
    expect(setScore(held(75), 30)).toBeGreaterThan(setScore(held(60), 30));
  });

  it('is a working set unless it is marked as a warm-up, like any set', () => {
    expect(isWorkingSet(held(45))).toBe(true);
    expect(isWorkingSet(held(45, { warmUp: true }))).toBe(false);
  });

  it('gives a day the mean of its best three holds, and names the longest', () => {
    const day = [held(40), held(60), held(50), held(30)];
    const value = exerciseDayValue(day, METRIC);
    expect(value?.value).toBe(50);
    expect(value?.counted).toBe(3);
    expect(value?.best.set.seconds).toBe(60);
    expect(value?.best.score).toBe(60);
  });

  it('names the earlier of two holds of the same length', () => {
    const first = held(60);
    const second = held(60);
    expect(bestWorkingSet([second, first], 30)?.set.id).toBe(first.id);
  });
});

describe('the best working set of a day', () => {
  it('is the highest set score among the working sets', () => {
    const day = [set(60, 10), set(80, 8), set(70, 9)];
    expect(bestWorkingSet(day, 30)?.set).toBe(day[1]);
    expect(bestWorkingSet(day, 30)?.score).toBe(80_000 * 38);
  });

  it('never names a warm-up, however heavy', () => {
    const day = [set(100, 10, { warmUp: true }), set(60, 8)];
    expect(bestWorkingSet(day, 30)?.set).toBe(day[1]);
  });

  it('is null where nothing counts', () => {
    expect(bestWorkingSet([], 30)).toBeNull();
    expect(bestWorkingSet([set(60, 0), set(40, 10, { warmUp: true })], 30)).toBeNull();
  });

  it('names the earlier of two equal sets, then the heavier', () => {
    const first = set(60, 8, { order: 1 });
    const second = set(60, 8, { order: 2 });
    expect(bestWorkingSet([second, first], 30)?.set).toBe(first);
    // 60 × (30 + 10) = 75 × (30 + 2): the same score from two sets.
    const light = set(60, 10, { order: 3 });
    const heavy = set(75, 2, { order: 3 });
    expect(setScore(light, 30)).toBe(setScore(heavy, 30));
    expect(bestWorkingSet([light, heavy], 30)?.set).toBe(heavy);
  });
});

describe('the value of an exercise on one day (K1)', () => {
  it('is the mean of the set scores of the working sets', () => {
    const value = exerciseDayValue(sets(80, 8, 7, 6), METRIC);
    expect(value?.value).toBe((80_000 * (38 + 37 + 36)) / 3);
    expect(value?.counted).toBe(3);
  });

  it('sees the commonest progress there is: filling up the later sets', () => {
    // The best set is the same on both days; the day is worth more.
    const before = exerciseDayValue(sets(80, 8, 7, 6), METRIC)!;
    const after = exerciseDayValue(sets(80, 8, 8, 8), METRIC)!;
    expect(after.best.score).toBe(before.best.score);
    expect(after.value).toBeGreaterThan(before.value);
  });

  it('rests on the best three where the day has more', () => {
    const three = exerciseDayValue(sets(80, 8, 8, 7), METRIC)!;
    const withFourth = exerciseDayValue([...sets(80, 8, 8, 7), set(70, 8)], METRIC)!;
    // A fourth, lighter set on a good day costs nothing.
    expect(withFourth.value).toBe(three.value);
    expect(withFourth.counted).toBe(3);
    // And a fourth set that is among the best three enters.
    const better = exerciseDayValue([...sets(80, 8, 8, 7), set(82.5, 8)], METRIC)!;
    expect(better.value).toBe((82_500 * 38 + 80_000 * 38 + 80_000 * 38) / 3);
  });

  it('is the one set, or the mean of two, where the day has fewer', () => {
    expect(exerciseDayValue(sets(80, 8), METRIC)).toMatchObject({ value: 80_000 * 38, counted: 1 });
    expect(exerciseDayValue(sets(80, 8, 6), METRIC)).toMatchObject({ value: 80_000 * 37, counted: 2 });
  });

  it('never counts a warm-up', () => {
    const working = sets(80, 8, 8, 8);
    const withWarmUp = [set(40, 10, { warmUp: true }), set(60, 5, { warmUp: true }), ...working];
    expect(exerciseDayValue(withWarmUp, METRIC)?.value).toBe(exerciseDayValue(working, METRIC)?.value);
  });

  it('is no day at all where every set is a warm-up or describes no work', () => {
    expect(exerciseDayValue([set(40, 10, { warmUp: true })], METRIC)).toBeNull();
    expect(exerciseDayValue([set(0, 0)], METRIC)).toBeNull();
    expect(exerciseDayValue([], METRIC)).toBeNull();
  });

  it('gives the same bits whatever order the sets are handed in', () => {
    const day = [set(62.5, 8), set(62.5, 7), set(60, 9), set(57.5, 11), set(65, 5)];
    const forwards = exerciseDayValue(day, METRIC)!.value;
    const backwards = exerciseDayValue([...day].reverse(), METRIC)!.value;
    const shuffled = exerciseDayValue([day[2]!, day[4]!, day[0]!, day[3]!, day[1]!], METRIC)!.value;
    expect(Object.is(forwards, backwards)).toBe(true);
    expect(Object.is(forwards, shuffled)).toBe(true);
  });

  it('takes how many sets the mean rests on from the metric', () => {
    const day = sets(80, 8, 7, 6);
    expect(exerciseDayValue(day, { repsDivisor: 30, topSets: 1 })?.value).toBe(80_000 * 38);
    expect(exerciseDayValue(day, { repsDivisor: 30, topSets: 2 })?.value).toBe((80_000 * (38 + 37)) / 2);
  });

  it('says the same sets in plain terms too: their load, what was on the bar, their repetitions', () => {
    // The best three of four; the lighter fourth is in none of the means.
    const day = [...sets(80, 8, 8, 5), set(60, 8)];
    expect(exerciseDayValue(day, METRIC)).toMatchObject({ load: 80_000, bar: 80_000, reps: 7 });
    // A body of 80 kg with nothing and with five more on the belt: the bar is the belt.
    const pullUps = [set(80, 8, { barGrams: 0 }), set(85, 6, { barGrams: 5000 })];
    expect(exerciseDayValue(pullUps, METRIC)).toMatchObject({ load: 82_500, bar: 2500, reps: 7 });
  });

  it('settles which of two sets with one score belong to the best three: the heavier', () => {
    // 80 × (30 + 6) = 90 × (30 + 2), and only one of them fits beside the other two.
    const day = [set(80, 6), set(95, 5), set(90, 2), set(95, 5)];
    for (const order of [day, [...day].reverse()]) expect(exerciseDayValue(order, METRIC)).toMatchObject({ reps: 4, bar: 280_000 / 3 });
  });

  it('is compared over the heavy sets alone, and worth what all of the best three are', () => {
    const day = exerciseDayValue([set(60, 10), set(100, 5), set(130, 5)], METRIC)!;
    expect(day.value).toBe((60_000 * 40 + 100_000 * 35 + 130_000 * 35) / 3);
    // 100 kg are less than four fifths of 130.
    expect(day).toMatchObject({ over: [130_000 * 35], load: 130_000, bar: 130_000, bars: [130_000], reps: 5, counted: 3 });
    // The second reading: the best of all of them, up to the day's value.
    expect(day.all).toEqual([130_000 * 35, 115_000 * 35, day.value]);
    // A hold has no load, and every one of its sets counts.
    const hold = [60, 50, 40].map((seconds) => set(0, 0, { seconds }));
    expect(exerciseDayValue(hold, METRIC)).toMatchObject({ value: 50, over: [60, 55, 50], all: [60, 55, 50], load: 0 });
  });

  it('names the best working set of the day beside the value', () => {
    const day = sets(80, 6, 8, 7);
    expect(exerciseDayValue(day, METRIC)?.best.set).toBe(day[1]);
  });
});

describe('the exercise-days of a history', () => {
  const input = (date: string, exerciseId: string, daySets: SetInput[]): ExerciseDayInput => ({
    date,
    exerciseId,
    shares: CHEST,
    sets: daySets,
  });

  it('holds one value per exercise and day, by date and exercise id', () => {
    const days = exerciseDays(
      [
        input('2026-12-02', 'ex_b', sets(50, 10)),
        input('2026-12-01', 'ex_b', sets(50, 9)),
        input('2026-12-02', 'ex_a', sets(80, 8)),
      ],
      METRIC,
    );
    expect(days.map((day) => `${day.date} ${day.exerciseId}`)).toEqual([
      '2026-12-01 ex_b',
      '2026-12-02 ex_a',
      '2026-12-02 ex_b',
    ]);
  });

  it('leaves out a day without a working set — it is no session, and no zero', () => {
    const days = exerciseDays(
      [input('2026-12-01', 'ex_a', [set(40, 10, { warmUp: true })]), input('2026-12-02', 'ex_a', sets(80, 8))],
      METRIC,
    );
    expect(days).toHaveLength(1);
    expect(days[0]?.date).toBe('2026-12-02');
  });

  it('carries the distribution the day was logged under', () => {
    const shares = [
      { muscle: 'chest' as const, share: 70 },
      { muscle: 'triceps' as const, share: 30 },
    ];
    const [day] = exerciseDays([{ date: '2026-12-01', exerciseId: 'ex_a', shares, sets: sets(80, 8) }], METRIC);
    expect(day?.shares).toBe(shares);
  });
});

describe('the arithmetic the trend shares', () => {
  it('takes the middle value, or the mean of the two middle ones', () => {
    expect(median([3])).toBe(3);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([2, 2, 100])).toBe(2);
  });

  it('reads a ratio as a change in percent', () => {
    expect(percentChange(1.2)).toBeCloseTo(20, 12);
    expect(percentChange(1)).toBe(0);
    expect(percentChange(0.9)).toBeCloseTo(-10, 12);
    expect(percentChange(null)).toBeNull();
  });
});
