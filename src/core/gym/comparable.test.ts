import { describe, expect, it } from 'vitest';
import { exerciseDayInputs } from '../../storage/services/gymService';
import { GYM_TREND } from '../config/constants';
import { addDays } from '../dates';
import type { GymSetRecord, MuscleShare } from '../model';
import { comparableTrend, correctionId, workoutContexts, type Correction } from './comparable';
import { exerciseDays } from './performance';
import { exerciseTrends } from './trend';
import { workoutPlaces } from './workoutOrder';

/**
 * Which days of an exercise are compared with one another: four series, by
 * the place the exercise had in the workout.
 */

const bench = 'ex_bench_press',
  push = 'ex_push_up';
const chest: MuscleShare[] = [
  { muscle: 'chest', share: 70 },
  { muscle: 'triceps', share: 20 },
  { muscle: 'shoulders', share: 10 },
];
const prior: MuscleShare[] = [
  { muscle: 'chest', share: 60 },
  { muscle: 'triceps', share: 25 },
  { muscle: 'core', share: 15 },
];
const dayOf = (n: number) => addDays('2026-11-02', n);

/** A set of the bench press on the `n`-th day, at a place of its workout: `kg` × 6. */
function set(n: number, order: number, kg: number, fields: Partial<GymSetRecord> = {}): GymSetRecord {
  return {
    id: n + '-' + order,
    date: dayOf(n),
    sessionId: 's' + n,
    createdAt: dayOf(n) + 'T12:00:00Z',
    order,
    reps: 6,
    weightGrams: kg * 1000,
    exerciseId: bench,
    shares: chest,
    ...fields,
  };
}
/** A set of push-ups, which share the chest and the triceps with it. */
const pushUp = (n: number, order: number, fields: Partial<GymSetRecord> = {}) =>
  set(n, order, 0, { exerciseId: push, shares: prior, loadType: 'bodyweight', ...fields });

/** One day of the bench press per value, each after as many sets of push-ups as `before` says. */
const trial = (values: readonly number[], before: (index: number) => number = () => 0) =>
  values.flatMap((kg, n) => [...Array.from({ length: before(n) }, (_, order) => pushUp(n, order)), set(n, before(n), kg)]);

function compare(rows: GymSetRecord[], corrections?: Map<string, Correction>) {
  const places = workoutPlaces(
    rows.map(({ sessionId: id, date, createdAt }) => ({ id, date, createdAt, performedAt: createdAt })),
  );
  const { inputs } = exerciseDayInputs(rows, places, () => 75000);
  const all = exerciseTrends(exerciseDays(inputs, { topSets: 3, repsDivisor: 30 }));
  return comparableTrend(all.find((trend) => trend.exerciseId === bench)!, workoutContexts(rows, places, corrections));
}
const keysOf = (rows: GymSetRecord[], corrections?: Map<string, Correction>) =>
  compare(rows, corrections).comparison.days.map((day) => day.key);

describe('the place an exercise had in its workout', () => {
  it('is one of four, by the working sets for a shared muscle before it', () => {
    expect(GYM_TREND.LATE_FROM_PRIOR_SETS).toBe(5);
    const before = [0, 1, 4, 5, 12];
    expect(keysOf(trial([90, 90, 90, 90, 90], (n) => before[n]!))).toEqual(['fresh', 'after', 'after', 'late', 'late']);
  });

  it('counts no warm-up, no set after it, no other muscle and no share below a fifth', () => {
    const classify = (other: GymSetRecord) => keysOf([other, set(0, 1, 90)])[0];
    expect(classify(pushUp(0, 0))).toBe('after');
    expect(classify(pushUp(0, 0, { warmUp: true }))).toBe('fresh');
    expect(classify(pushUp(0, 2))).toBe('fresh');
    expect(classify(pushUp(0, 0, { shares: [{ muscle: 'calves', share: 100 }] }))).toBe('fresh');
    const triceps = (share: number): MuscleShare[] => [
      { muscle: 'calves', share: 100 - share },
      { muscle: 'triceps', share },
    ];
    expect(classify(pushUp(0, 0, { shares: triceps(19) }))).toBe('fresh');
    expect(classify(pushUp(0, 0, { shares: triceps(20) }))).toBe('after');
  });

  it('is a superset where another exercise came between its own sets, or two workouts of the day differ', () => {
    expect(keysOf([set(0, 0, 90), pushUp(0, 1), set(0, 2, 80)])).toEqual(['mixed']);
    const day = compare([pushUp(0, 0), set(0, 1, 90), set(0, 0, 100, { sessionId: 'second', id: 'b' })]).comparison.days[0]!;
    expect(day.workouts).toHaveLength(2);
    expect(day.key).toBe('mixed');
  });

  it('is read from the places of the sets, whenever they were entered', () => {
    // A workout entered a week later, for its own day.
    const late = trial([90, 90, 90, 90]).map((row, index) => (index === 3 ? { ...row, createdAt: '2026-11-20T21:00:00Z' } : row));
    expect(keysOf(late)).toEqual(['fresh', 'fresh', 'fresh', 'fresh']);
    expect(compare(late).result.ratio).toBe(1);
  });

  it('is unknown only where a place is missing or taken twice', () => {
    expect(keysOf([pushUp(0, 0), set(0, 0, 90)])).toEqual([null]);
    const { comparison, result } = compare([pushUp(0, 0), set(0, 0, 90)]);
    expect([comparison.speaking, comparison.count, comparison.last, result.ratio]).toEqual([null, 0, null, null]);
  });

  it('is what the user says it is, and changes nothing that is stored', () => {
    const rows = [pushUp(0, 0), set(0, 1, 90), ...trial([0, 90, 90, 90]).filter((row) => row.date !== dayOf(0))];
    const copy = JSON.stringify(rows);
    expect(keysOf(rows)).toEqual(['after', 'fresh', 'fresh', 'fresh']);
    expect(keysOf(rows, new Map([[correctionId('s0', bench), 'no']]))).toEqual(['fresh', 'fresh', 'fresh', 'fresh']);
    expect(keysOf(rows, new Map([[correctionId('s1', bench), 'yes']]))).toEqual(['after', 'after', 'fresh', 'fresh']);
    // Also where nobody could tell.
    expect(keysOf([pushUp(0, 0), set(0, 0, 90)], new Map([[correctionId('s0', bench), 'yes']]))).toEqual(['after']);
    expect(JSON.stringify(rows)).toBe(copy);
  });
});

describe('the comparison', () => {
  it('sets a day against days at a similar place, not against a rested chest', () => {
    // Every second day after three sets of push-ups, and a tenth weaker there.
    const rows = trial([100, 90, 100, 90, 100, 90, 100, 90], (n) => (n % 2 === 1 ? 3 : 0));
    const { result, comparison } = compare(rows);
    expect(result.ratio).toBe(1);
    expect(comparison).toMatchObject({ speaking: 'after', count: 4, last: dayOf(7) });
    expect(comparison.days.map((day) => day.included)).toEqual([false, true, false, true, false, true, false, true]);
  });

  it('gives the figure to a new order as soon as it can say something', () => {
    const changed = (values: readonly number[]) => compare(trial(values, (n) => (n >= 4 ? 3 : 0)));
    // The first days of the new order: what was last said still stands, and is dated.
    const first = changed([100, 100, 100, 100, 90]);
    expect(first.result.ratio).toBe(1);
    expect(first.comparison).toMatchObject({ speaking: 'fresh', count: 4, last: dayOf(3) });
    expect(first.comparison.days.map((day) => day.ratio)).toEqual([null, null, null, 1, null]);
    // An improvement there is said on the second day of it, a fall on the fourth.
    expect(changed([100, 100, 100, 100, 90, 94]).comparison).toMatchObject({ speaking: 'after', count: 2 });
    expect(changed([100, 100, 100, 100, 90, 94]).result.ratio).toBeCloseTo(94 / 90, 12);
    expect(changed([100, 100, 100, 100, 90, 81, 81]).result.ratio).toBe(1);
    expect(changed([100, 100, 100, 100, 90, 90, 81, 81]).result.ratio).toBeCloseTo(0.9, 12);
  });

  it('says less rather than something old: a statement stands for three weeks at most', () => {
    const rows = [...trial([100, 100, 100, 100]), pushUp(30, 0), set(30, 1, 90)];
    const { result, comparison } = compare(rows);
    expect(result.ratio).toBeNull();
    expect([comparison.speaking, comparison.count, comparison.last]).toEqual([null, 0, null]);
    expect(comparison.days.some((day) => day.included)).toBe(false);
  });

  it('draws the line it states, and ends it on the figure', () => {
    const { result } = compare(trial([100, 100, 100, 100, 90, 94], (n) => (n >= 4 ? 3 : 0)));
    const line = result.series.map((point) => point.ratio);
    expect(line.slice(0, 5)).toEqual([null, null, null, 1, 1]);
    expect(line[5]).toBe(result.ratio);
    // The best set of its latest day, whatever was compared.
    expect(result.latestBest.set.weightGrams).toBe(94000);
  });

  it('keeps the trend over all of its sessions beside it', () => {
    const { comparison, result } = compare(trial([100, 100, 100, 100, 90, 90], (n) => (n >= 4 ? 3 : 0)));
    expect(result.ratio).toBe(1);
    expect(comparison.original.sessions).toBe(6);
    expect(comparison.original.ratio).toBeCloseTo(0.9, 12);
  });
});
