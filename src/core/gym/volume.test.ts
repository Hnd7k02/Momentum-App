import { describe, expect, it } from 'vitest';
import type { MuscleGroup, MuscleShare } from '../model';
import { isWorkingSet, type ExerciseDayInput, type SetInput } from './performance';
import { exerciseDayVolume, workVolumeByWeek } from './volume';

/**
 * Work volume (D152): the sum of reps × effective load over the working
 * sets, per muscle group and week. Shown beside the metric and never scored;
 * that nothing which makes a state reads it is held by
 * `volumeUnscored.test.ts`.
 */

let ids = 0;
const set = (reps: number, kg: number, extra: Partial<SetInput> = {}): SetInput => ({
  id: `s${(ids += 1)}`,
  reps,
  weightGrams: Math.round(kg * 1000),
  order: ids,
  ...extra,
});

/** A distribution, written as the catalogue writes one. */
const shares = (distribution: Partial<Record<MuscleGroup, number>>): MuscleShare[] =>
  (Object.entries(distribution) as [MuscleGroup, number][]).map(([muscle, share]) => ({ muscle, share }));

const day = (
  date: string,
  exerciseId: string,
  distribution: Partial<Record<MuscleGroup, number>>,
  sets: SetInput[],
): ExerciseDayInput => ({ date, exerciseId, shares: shares(distribution), sets });

/** Bench press: chest 70, triceps 20, shoulders 10 — the shoulders are below the threshold. */
const bench = (date: string, sets: SetInput[]) => day(date, 'ex_bench_press', { chest: 70, triceps: 20, shoulders: 10 }, sets);

describe('the work of one exercise on one day', () => {
  it('is the sum of reps × load over its sets', () => {
    // 3 × (8 × 80 kg) = 1 920 kg, in gram-reps.
    expect(exerciseDayVolume([set(8, 80), set(8, 80), set(8, 80)])).toBe(1_920_000);
  });

  it('leaves out a set marked as a warm-up', () => {
    expect(exerciseDayVolume([set(10, 40, { warmUp: true }), set(8, 80)])).toBe(640_000);
    expect(isWorkingSet(set(10, 40, { warmUp: true }))).toBe(false);
  });

  it('leaves out a set that describes no work: no reps, or no load', () => {
    expect(exerciseDayVolume([set(0, 80), set(8, 0), set(8, 80)])).toBe(640_000);
    expect(isWorkingSet(set(0, 80))).toBe(false);
    expect(isWorkingSet(set(8, 0))).toBe(false);
  });

  it('reads the load it is handed — the effective one, as the metric does', () => {
    // A pull-up at 78 kg bodyweight with 10 kg added is handed in as 88 kg.
    expect(exerciseDayVolume([set(6, 88)])).toBe(528_000);
  });

  it('has nothing for a set held for time: no load was moved (K8)', () => {
    const held: SetInput = { id: 'held', reps: 0, weightGrams: 0, seconds: 60, order: 1 };
    expect(isWorkingSet(held)).toBe(true);
    expect(exerciseDayVolume([held])).toBe(0);
    // And so no week of a group has a bar for it: a gap, not a nought.
    expect(workVolumeByWeek([day('2026-11-02', 'ex_plank', { core: 100 }, [held])]).core).toEqual([]);
  });
});

describe('the volume of a group in a week', () => {
  it('spreads an exercise over its groups by its distribution', () => {
    // Monday 2 November 2026: 1 920 kg of bench press.
    const weeks = workVolumeByWeek([bench('2026-11-02', [set(8, 80), set(8, 80), set(8, 80)])]);
    expect(weeks.chest).toEqual([{ week: '2026-W45', volume: (1_920_000 * 70) / 100 }]);
    expect(weeks.triceps).toEqual([{ week: '2026-W45', volume: (1_920_000 * 20) / 100 }]);
    // A group the exercise does not reach has no week at all.
    expect(weeks.back).toEqual([]);
  });

  it('gives a group nothing of an exercise it does not belong to: a share under 20 (question 17)', () => {
    const weeks = workVolumeByWeek([bench('2026-11-02', [set(8, 80)])]);
    // 10 of shoulders: the one rule of belonging holds here as for the state.
    expect(weeks.shoulders).toEqual([]);
    const press = day('2026-11-02', 'ex_overhead_press', { shoulders: 65, triceps: 25, core: 10 }, [set(8, 40)]);
    const pressed = workVolumeByWeek([press]);
    expect(pressed.shoulders[0]!.volume).toBe((320_000 * 65) / 100);
    expect(pressed.triceps[0]!.volume).toBe((320_000 * 25) / 100);
    expect(pressed.core).toEqual([]);
  });

  it('gives an exercise of one group wholly to it', () => {
    const fly = day('2026-11-02', 'ex_cable_fly', { chest: 100 }, [set(12, 20)]);
    expect(workVolumeByWeek([fly]).chest[0]!.volume).toBe(240_000);
  });

  it('adds the exercises and the days of one week, and begins a week on its Monday', () => {
    const weeks = workVolumeByWeek([
      // Sunday 8 November is the last day of week 45, Monday 9 November the first of week 46.
      bench('2026-11-04', [set(8, 80)]),
      day('2026-11-08', 'ex_cable_fly', { chest: 100 }, [set(12, 20)]),
      bench('2026-11-09', [set(8, 82.5)]),
    ]);
    expect(weeks.chest).toEqual([
      { week: '2026-W45', volume: (640_000 * 70) / 100 + 240_000 },
      { week: '2026-W46', volume: (660_000 * 70) / 100 },
    ]);
  });

  it('leaves a week without a working set of the group out: a gap, not a nought', () => {
    const weeks = workVolumeByWeek([
      bench('2026-10-26', [set(8, 80)]),
      // Week 45: only warm-up sets, which are no work.
      bench('2026-11-03', [set(10, 40, { warmUp: true })]),
      bench('2026-11-10', [set(8, 80)]),
    ]);
    expect(weeks.chest.map((entry) => entry.week)).toEqual(['2026-W44', '2026-W46']);
  });

  it('keeps a week with the year it belongs to across New Year', () => {
    // Thursday 31 December 2026 and Friday 1 January 2027 are both in week 53 of 2026.
    const weeks = workVolumeByWeek([bench('2026-12-31', [set(8, 80)]), bench('2027-01-01', [set(8, 80)])]);
    expect(weeks.chest).toEqual([{ week: '2026-W53', volume: (2 * 640_000 * 70) / 100 }]);
  });

  it('gives the same numbers whatever order the days are handed in', () => {
    const inputs = [
      bench('2026-11-02', [set(8, 80), set(7, 80)]),
      day('2026-11-02', 'ex_dip', { triceps: 50, chest: 35, shoulders: 15 }, [set(9, 88)]),
      bench('2026-11-05', [set(8, 82.5)]),
      day('2026-11-06', 'ex_pushdown', { triceps: 100 }, [set(12, 27.5)]),
    ];
    const forwards = workVolumeByWeek(inputs);
    const backwards = workVolumeByWeek([...inputs].reverse());
    // To the bit: the sums are formed in one order.
    expect(backwards).toEqual(forwards);
    expect(Object.is(backwards.triceps[0]!.volume, forwards.triceps[0]!.volume)).toBe(true);
  });

  it('by the distribution the day was logged under: a new one later moves no week already trained', () => {
    const before = day('2026-11-02', 'ex_row', { back: 70, biceps: 30 }, [set(10, 60)]);
    // From the next week the same exercise is logged with the forearms as well.
    const after = day('2026-11-09', 'ex_row', { back: 60, biceps: 20, forearms: 20 }, [set(10, 60)]);
    const weeks = workVolumeByWeek([before, after]);
    expect(weeks.biceps).toEqual([
      { week: '2026-W45', volume: (600_000 * 30) / 100 },
      { week: '2026-W46', volume: (600_000 * 20) / 100 },
    ]);
    expect(weeks.forearms.map((entry) => entry.week)).toEqual(['2026-W46']);
  });
});
