import { describe, expect, it } from 'vitest';
import type { Series, Single } from '../../core/gym/singles';
import { GRAMS_PER_POUND } from '../../core/gym/weight';
import type { GymSetRecord } from '../../core/model';
import { attemptOf, brokenRecord, climbed, jumped, labelled, startOf, stepped, suggestions, timesBody } from './exhibit';

const set = (exerciseId: string, kg: number, reps = 5) => ({ exerciseId, weightGrams: kg * 1000, reps }) as GymSetRecord;
const single = (kg: number) => ({ id: 'a', exerciseId: 'ex_bench_press', date: '2026-12-01', weightGrams: kg * 1000 }) as Single;

describe('the record the present one broke', () => {
  const broken = (...steps: [kg: number, date: string][]) => {
    const curve = steps.map(([kg, date]) => ({ ...single(kg), date }));
    const row: Series = { id: 'ex_bench_press', best: curve[curve.length - 1], timeline: curve, curve };
    return brokenRecord(row)?.weightGrams;
  };

  it('is the one of the last day before: two records of one evening are one gain', () => {
    expect(broken([130, '2026-09-12'], [135, '2026-12-20'], [140, '2026-12-20'])).toBe(130_000);
    expect(broken([130, '2026-09-12'], [135, '2026-11-02'], [140, '2026-12-20'])).toBe(135_000);
  });

  it('is the step before on the first day of all, and nothing for a first', () => {
    expect(broken([100, '2026-12-20'], [102.5, '2026-12-20'])).toBe(100_000);
    expect(broken([100, '2026-12-20'])).toBeUndefined();
  });
});

describe('a lift against the bodyweight of its day', () => {
  it('is said in tenths', () => {
    expect(timesBody(100_000, 78_000)).toBe(13);
    expect(timesBody(39_000, 78_000)).toBe(5);
  });

  it('claims a whole number only once it is reached', () => {
    expect(timesBody(77_900, 78_000)).toBe(9);
    expect(timesBody(78_000, 78_000)).toBe(10);
    expect(timesBody(155_900, 78_000)).toBe(19);
    expect(timesBody(156_000, 78_000)).toBe(20);
  });

  it('says nothing without a weighing, and nothing below half the bodyweight', () => {
    expect(timesBody(100_000, null)).toBeNull();
    expect(timesBody(38_900, 78_000)).toBeNull();
  });
});

describe('where a new attempt begins', () => {
  it('at the record, before there is one at the heaviest set, and before that at the empty bar', () => {
    expect(startOf('ex_bench_press', single(100), set('ex_bench_press', 120), 'kg')).toBe(100_000);
    expect(startOf('ex_bench_press', undefined, set('ex_bench_press', 67.5), 'kg')).toBe(67_500);
    expect(startOf('ex_bench_press', undefined, undefined, 'kg')).toBe(20_000);
    expect(startOf('ex_bench_press', undefined, undefined, 'lb')).toBe(Math.round(45 * GRAMS_PER_POUND));
    expect(startOf('ex_incline_press', undefined, undefined, 'kg')).toBeNull();
  });
});

describe('minus, plus and the quick steps', () => {
  it('go 2.5 kg or 5 lb, and first to the next whole step', () => {
    expect(stepped(100, 1, 'kg')).toBe(102.5);
    expect(stepped(100, -1, 'kg')).toBe(97.5);
    expect(stepped(101.25, 1, 'kg')).toBe(102.5);
    expect(stepped(101.25, -1, 'kg')).toBe(100);
    expect(stepped(135, 1, 'lb')).toBe(140);
    expect(stepped(0, 1, 'kg')).toBe(2.5);
  });

  it('never reach nought', () => {
    expect(stepped(2.5, -1, 'kg')).toBe(2.5);
    expect(jumped(5, -10, 'kg')).toBe(2.5);
    expect(jumped(101.25, 5, 'kg')).toBe(106.25);
  });
});

describe('an exercise to begin with', () => {
  const heaviest = (...sets: GymSetRecord[]) => new Map(sets.map((entry) => [entry.exerciseId, entry]));
  const ids = (list: { id: string }[]) => list.map((entry) => entry.id);
  const all = () => true;

  it('is one of the user\'s own: those on a bar first, the heaviest on top, three at most', () => {
    const own = heaviest(set('ex_leg_press', 160), set('ex_bench_press', 67.5, 8), set('ex_squat', 85), set('ex_lat_pulldown', 60));
    expect(suggestions(own, [], all)).toEqual([
      { id: 'ex_squat', set: own.get('ex_squat') },
      { id: 'ex_bench_press', set: own.get('ex_bench_press') },
      { id: 'ex_leg_press', set: own.get('ex_leg_press') },
    ]);
  });

  it('is none that has an attempt already, and none the app no longer offers', () => {
    const own = heaviest(set('ex_squat', 85), set('ex_bench_press', 67.5), set('ex_deadlift', 100));
    const tried: Series = { id: 'ex_squat', timeline: [], curve: [] };
    expect(ids(suggestions(own, [tried], (id) => id !== 'ex_deadlift'))).toEqual(['ex_bench_press']);
  });

  it('is one everybody knows on a device without a workout', () => {
    expect(suggestions(new Map(), [], all)).toEqual([{ id: 'ex_bench_press' }, { id: 'ex_squat' }, { id: 'ex_deadlift' }]);
  });
});

describe('the line of records', () => {
  it('is as high as a fifth of the best weight at least, so a small step looks small', () => {
    expect(climbed(80, 80, 100)).toBe(0);
    expect(climbed(100, 80, 100)).toBe(climbed(100, 40, 100));
    expect(climbed(102.5, 100, 102.5)).toBeCloseTo(climbed(100, 80, 100) * (2.5 / 20.5));
  });

  it('is not written over: a label the next step would go through is left out', () => {
    const fits = (i: number) => i !== 0;
    expect([...labelled([20, 30, 300], [40, 40, 40], fits)].sort()).toEqual([1, 2]);
  });
});

describe('the labels along the line of records', () => {
  it('stand where they have room: the last always, then the first, then the newest', () => {
    expect([...labelled([20, 160, 300], [40, 40, 40])].sort()).toEqual([0, 1, 2]);
    expect([...labelled([20, 45, 300], [40, 40, 40])].sort()).toEqual([0, 2]);
    expect([...labelled([20, 150, 180, 300], [40, 40, 40, 40])].sort()).toEqual([0, 2, 3]);
    expect([...labelled([280, 300], [40, 40])]).toEqual([1]);
    expect([...labelled([], [])]).toEqual([]);
  });
});

it('stores of an attempt what an attempt is, and nothing derived', () => {
  const derived: Single = { ...single(100), createdAt: 'x', success: true, record: true, previous: 95_000, order: 1 };
  expect(attemptOf(derived)).toEqual({
    id: 'a', exerciseId: 'ex_bench_press', date: '2026-12-01', weightGrams: 100_000, success: true, createdAt: 'x',
  });
  // The unit it was typed in is a fact of it, and its absence is one too.
  expect(attemptOf({ ...derived, weightUnit: 'lb' })).toHaveProperty('weightUnit', 'lb');
  expect(attemptOf(derived)).not.toHaveProperty('weightUnit');
});
