import { recentSequence, comparableTrend, correctionId, workoutContexts, type Correction } from './comparable';
import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import type { GymSetRecord, MuscleShare } from '../model';
import { exerciseTrends } from './trend';
import { gymStatus, groupLine } from './state';
import { exerciseDays, percentChange } from './performance';
import { exerciseDayInputs } from '../../storage/services/gymService';
import { workoutPlaces } from './workoutOrder';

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
function set(n: number, order: number, kg: number, fields: Partial<GymSetRecord> = {}): GymSetRecord {
  const date = addDays('2026-11-02', n);
  return {
    id: n + '-' + order,
    date,
    sessionId: 's' + n,
    createdAt: date + 'T12:00:00Z',
    order,
    reps: 6,
    weightGrams: kg * 1000,
    exerciseId: bench,
    shares: chest,
    ...fields,
  };
}
function before(day: number, order = 0) {
  return set(day, order, 0, { exerciseId: push, shares: prior, loadType: 'bodyweight' });
}
function trial(values: number[], from: number) {
  return values.flatMap((v, i) =>
    i >= from ? [before(i), before(i, 1), before(i, 2), set(i, 3, v)] : [set(i, 0, v)],
  );
}
function pipeline(rows: GymSetRecord[]) {
  const places = workoutPlaces(
    rows.map(({ sessionId: id, date, createdAt }) => ({ id, date, createdAt, performedAt: createdAt })),
  );
  const { inputs } = exerciseDayInputs(rows, places, () => 75000);
  const days = exerciseDays(inputs, { topSets: 3, repsDivisor: 30 });
  const trends = exerciseTrends(days);
  return { rows, places, days, trends, series: trends.find((t) => t.exerciseId === bench)! };
}
const changed = [100, 100, 100, 100, 90, 89];
describe('Original trend with a change in exercise order', () => {
  it('counts all six days and propagates the drop to the group line and body', () => {
    const { trends, series } = pipeline(trial(changed, 4));
    expect(series.sessions).toBe(6);
    expect(percentChange(series.ratio)).toBeCloseTo(-10);
    expect(groupLine(trends, 'chest').slice(-1)[0]?.value).toBeCloseTo(-10);
    expect(gymStatus(trends, '2026-11-07', []).muscles.find((m) => m.muscle === 'chest')?.state).toBe('falling');
  });
});

function compare(rows: GymSetRecord[], overrides?: Map<string, Correction>) {
  const { series, places } = pipeline(rows);
  return comparableTrend(series, workoutContexts(rows, places, overrides));
}
describe('Comparing the first recurring sequence', () => {
  it('keeps the two different days separate and dates the last valid point', () => {
    const { comparison, result } = compare(trial(changed, 4).reverse());
    expect(result.ratio).toBe(1);
    expect(comparison.count).toBe(4);
    expect(comparison.last).toBe('2026-11-05');
    expect(comparison.days.map((d) => d.ratio)).toEqual([null, null, null, 1, null, null]);
    expect(result.latestBest.set.weightGrams).toBe(89000);
    expect(comparison.days[5]?.workouts[0]?.prior).toHaveLength(3);
    expect(gymStatus([result], '2026-11-07', []).muscles.find((m) => m.muscle === 'chest')?.state).toBe('holding');
  });
  it('keeps a real decline and progress under a regular load', () => {
    expect(compare(trial([100, 100, 100, 90, 90, 90], 6)).result.ratio).toBeCloseTo(0.9);
    expect(compare(trial([100, 100, 100, 110, 110, 110], 0)).result.ratio).toBeCloseTo(1.1);
    expect(compare(trial([80, 90, 100], 0)).result.ratio).toBeNull();
  });
  it('does not replace a reference just because a different pattern reaches six days', () => {
    const c = compare(trial([...changed, 120, 125, 130, 135], 4)).comparison;
    expect(c.count).toBe(4);
    expect(c.last).toBe('2026-11-05');
  });
  it('offers a separate comparison only after four consecutive days of the new pattern', () => {
    const short = compare(trial([...changed, 99], 4));
    expect(recentSequence(short.comparison)).toBeNull();
    const next = compare(trial([100, 100, 100, 100, 90, 90, 81, 81], 4));
    const suggestion = recentSequence(next.comparison)!;
    expect(suggestion.since).toBe('2026-11-06');
    expect(suggestion.count).toBe(4);
    expect(suggestion.ratio).toBeCloseTo(0.9);
    expect(next.result.ratio).toBe(1);
    expect(recentSequence(compare(trial([100, 100, 100, 100, 90, 90, 81, 81], 0)).comparison)).toBeNull();
    expect(
      recentSequence(
        compare(trial([...changed, 89, 89, 89], 4), new Map([[correctionId('s6', bench), 'no']])).comparison,
      ),
    ).toBeNull();
  });
  it('retains a real improvement at constant load and a third set in the daily metric', () => {
    const rows = trial([100, 100, 100, 100, 100, 100], 6).map((s, i) => ({ ...s, reps: i < 3 ? 6 : 9 }));
    expect(compare(rows).result.ratio).toBeCloseTo(39 / 36);
    const three = rows.flatMap((s, i) => [s, set(i, 1, 80), set(i, 2, 60)]);
    const result = compare(three).result;
    expect(result.series[0]!.value).toBeLessThan(compare(rows).result.series[0]!.value);
    expect(result.latestBest.set.reps).toBe(9);
    expect(result.ratio).toBeGreaterThan(1);
  });
  it('ignores warm-ups, later sets, calves and 19% but includes 20% in both exercises', () => {
    const classify = (other: GymSetRecord) => compare([other, set(0, 1, 90)]).comparison.days[0]?.type;
    expect(classify({ ...before(0), warmUp: true })).toBe('none');
    expect(classify(before(0, 2))).toBe('none');
    expect(classify({ ...before(0), shares: [{ muscle: 'calves', share: 100 }] })).toBe('none');
    for (const share of [19, 20])
      expect(
        classify({
          ...before(0),
          shares: [
            { muscle: 'calves', share: 100 - share },
            { muscle: 'triceps', share },
          ],
        }),
      ).toBe(share === 20 ? 'prior' : 'none');
  });
  it('detects supersets and keeps different workouts of one date separate', () => {
    const mixed = compare([set(0, 0, 90), before(0, 1), set(0, 2, 80)]).comparison.days[0]!;
    expect(mixed.type).toBe('mixed');
    const sameDay = compare([set(0, 1, 90), before(0), set(0, 2, 100, { sessionId: 'second' })]).comparison
      .days[0]!;
    expect(sameDay.workouts).toHaveLength(2);
    expect(sameDay.type).toBe('mixed');
  });
  it('keeps backdated and ambiguous sets unknown until corrected, with no changes to the raw facts', () => {
    const rows = trial([90, 90, 90, 90], 4);
    rows[0]!.createdAt = '2026-11-09T11:00:00Z';
    const copy = JSON.stringify(rows);
    expect(compare(rows).result.ratio).toBeNull();
    expect(compare(rows, new Map([[correctionId('s0', bench), 'no']])).result.ratio).toBe(1);
    expect(JSON.stringify(rows)).toBe(copy);
    expect(compare([before(0), set(0, 0, 90)]).comparison.days[0]?.type).toBe('unknown');
  });
});

describe('Local capture day during travel', () => {
  it.each(['2026-11-01T23:30:00Z', '2026-11-03T04:30:00Z'])('uses the original day on either side of midnight (%s)', instant => {
    const row = set(0, 0, 90, { createdAt: instant, capturedDayV1: '2026-11-02' });
    const session = { id: row.sessionId, date: row.date, performedAt: instant, createdAt: instant, capturedDayV1: row.date };
    const context = (s = session, r = row) =>
      workoutContexts([r], workoutPlaces([s])).values().next().value?.[0]?.type;
    expect(context()).toBe('none');
    expect(context({ ...session, capturedDayV1: '2026-11-03' })).toBe('unknown');
    expect(context(session, { ...row, capturedDayV1: '2026-11-03' })).toBe('unknown');
    // The legacy UTC stamp alone cannot disambiguate a backfill from a late local night.
    expect(compare([{ ...row, capturedDayV1: undefined }]).comparison.days[0]?.type).toBe('unknown');
  });
});

it('checks a new contributor against the continuing exercise before reversing the muscle trend', () => {
  const established = compare(trial([100, 100, 100, 105, 105, 105], 6)).result;
  const withNewExercise = (loads: number[], start = 6) => {
    const newcomer = compare(loads.map((kg, i) => set(i + start, 0, kg))).result;
    const pool = [established, { ...newcomer, exerciseId: 'press' }];
    const chest = gymStatus(pool, newcomer.lastDate).muscles.find(row => row.muscle === 'chest')!;
    expect(groupLine(pool, 'chest').slice(-1)[0]?.value).toBeCloseTo(chest.change!);
    return chest;
  };
  expect(withNewExercise([100,100,80])).toMatchObject({ state: 'rising', compared: 1, trainingDays: 9 });
  expect(withNewExercise([100,100,80,80])).toMatchObject({ state: 'rising', compared: 1, trainingDays: 10 });
  expect(withNewExercise([100,100,80,80,75])).toMatchObject({ state: 'falling', compared: 2, trainingDays: 11 });
  // Same comparison results but a movement that was there before
  // the group even had a trend belongs to the original mix.
  expect(withNewExercise([100,100,80,80], 2)).toMatchObject({ state: 'falling', compared: 2 });
  expect(withNewExercise([100,100,110,110])).toMatchObject({ state: 'rising', compared: 2 });
});
