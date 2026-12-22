import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { workVolumeByWeek } from '../../core/gym/volume';
import { closeDatabase, deleteDatabase } from '../db';
import { gymSetsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import {
  addSet,
  ensureExerciseCatalogue,
  loadGymOverview,
  createSession,
  recordBodyweight,
  updateSet,
} from './gymService';

/**
 * What one read of the Gym data hands on beside the trend (block 2a).
 *
 * `loadGymOverview` reads the whole history once and derives everything
 * from it: the sessions, the trends, the ten states, the records — and it
 * hands on the sets themselves, for the work volume, which is shown and
 * never scored (D152). It stores nothing. The trend has no time window
 * (K3), so there is no range to read and no question left about what lay
 * before one: when a group was last trained stands on its status.
 */

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

const kg = (value: number) => value * 1000;
const BENCH = 'ex_bench_press';
const PULL_UP = 'ex_pull_up';
const SQUAT = 'ex_squat';

/** Logs one day: the clock stands on it, so the day is writable (D133). */
async function logDay(
  day: string,
  sets: { exerciseId: string; reps: number; weight: number; warmUp?: boolean }[],
): Promise<void> {
  freezeAt(day);
  const session = await createSession(day);
  for (const entry of sets) {
    const set = await addSet({ sessionId: session.id, exerciseId: entry.exerciseId, reps: entry.reps, weightGrams: kg(entry.weight) });
    if (entry.warmUp) await updateSet(set.id, { warmUp: true });
  }
}

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-09-01');
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the sets an overview hands on', () => {
  beforeEach(async () => {
    await logDay('2026-09-02', [{ exerciseId: SQUAT, reps: 5, weight: 100 }]);
    await logDay('2026-11-02', [
      { exerciseId: BENCH, reps: 12, weight: 40, warmUp: true },
      { exerciseId: BENCH, reps: 8, weight: 80 },
      { exerciseId: BENCH, reps: 8, weight: 80 },
    ]);
    await logDay('2026-11-09', [{ exerciseId: BENCH, reps: 9, weight: 80 }]);
    freezeAt('2026-11-15');
  });

  it('holds every exercise of every day, by day and exercise', async () => {
    const overview = await loadGymOverview();
    expect(overview.today).toBe('2026-11-15');
    expect(overview.sets.map((day) => [day.date, day.exerciseId, day.sets.length])).toEqual([
      ['2026-09-02', SQUAT, 1],
      ['2026-11-02', BENCH, 3],
      ['2026-11-09', BENCH, 1],
    ]);
    // One session for each of them: the warm-up is a set and no fourth day.
    expect(overview.days.map((day) => [day.date, day.exerciseId, day.counted])).toEqual([
      ['2026-09-02', SQUAT, 1],
      ['2026-11-02', BENCH, 2],
      ['2026-11-09', BENCH, 1],
    ]);
  });

  it('hands on every set, the warm-ups among them and marked', async () => {
    const { sets } = await loadGymOverview();
    const bench = sets.find((day) => day.date === '2026-11-02')!;
    expect(bench.sets.map((set) => [set.reps, set.weightGrams, set.warmUp === true])).toEqual([
      [12, 40_000, true],
      [8, 80_000, false],
      [8, 80_000, false],
    ]);
    // The distribution is the one the sets were logged under (K2).
    expect(bench.shares).toEqual([
      { muscle: 'chest', share: 70 },
      { muscle: 'triceps', share: 20 },
      { muscle: 'shoulders', share: 10 },
    ]);
  });

  it('gives the work volume: working sets only, by the group\'s share, and none below the threshold', async () => {
    const { sets } = await loadGymOverview();
    const volume = workVolumeByWeek(sets);
    // Two working sets of 8 × 80 kg; the warm-up of 12 × 40 kg is out. The
    // chest takes 70 % of the bench press, the triceps 20 %.
    expect(volume.chest.map((week) => week.week)).toEqual(['2026-W45', '2026-W46']);
    expect(volume.chest[0]!.volume).toBeCloseTo(16 * 80_000 * 0.7, 6);
    expect(volume.chest[1]!.volume).toBeCloseTo(9 * 80_000 * 0.7, 6);
    expect(volume.triceps[0]!.volume).toBeCloseTo(16 * 80_000 * 0.2, 6);
    // The shoulders hold 10 %: under 20 % a group takes nothing of an
    // exercise, its volume included (K2, Q17).
    expect(volume.shoulders).toEqual([]);
    expect(volume.core).toEqual([]);
  });

  it('resolves a bodyweight set with the weight in force on its day, as the metric does', async () => {
    freezeAt('2026-11-10');
    await recordBodyweight(78, '2026-11-10');
    await logDay('2026-11-10', [{ exerciseId: PULL_UP, reps: 6, weight: 10 }]);
    freezeAt('2026-11-15');
    // A measurement taken later never enters a session already logged.
    await recordBodyweight(90, '2026-11-15');
    const overview = await loadGymOverview();
    const pullUp = overview.sets.find((day) => day.exerciseId === PULL_UP)!;
    expect(pullUp.sets[0]!.weightGrams).toBe(88_000);
    expect(overview.days.find((day) => day.exerciseId === PULL_UP)!.best.set.weightGrams).toBe(88_000);
    expect(overview.awaitingBodyweight).toEqual([]);
  });

  it('names a bodyweight exercise that cannot be scored yet, and makes no session of it', async () => {
    await logDay('2026-11-12', [{ exerciseId: PULL_UP, reps: 6, weight: 0 }]);
    freezeAt('2026-11-15');
    const overview = await loadGymOverview();
    expect(overview.awaitingBodyweight).toEqual([PULL_UP]);
    expect(overview.days.some((day) => day.exerciseId === PULL_UP)).toBe(false);
    // Its sets are still handed on: they are what happened, and the back was trained by them.
    expect(overview.sets.some((day) => day.exerciseId === PULL_UP)).toBe(true);
    expect(overview.otherTraining.map((day) => day.date)).toEqual(['2026-11-12']);
    expect(overview.status.muscles.find((entry) => entry.muscle === 'back')).toMatchObject({ lastTrained: '2026-11-12', state: 'new' });
  });

  it('takes a day of nothing but an empty row for no training', async () => {
    await logDay('2026-11-12', [{ exerciseId: 'ex_leg_press', reps: 8, weight: 0 }]);
    expect((await loadGymOverview('2026-11-12')).otherTraining).toEqual([]);
  });

  it('writes nothing', async () => {
    const before = JSON.stringify(await gymSetsRepository.getAll());
    await loadGymOverview();
    await loadGymOverview('2026-11-02');
    expect(JSON.stringify(await gymSetsRepository.getAll())).toBe(before);
  });
});

describe('when a group was last trained', () => {
  const statusOf = async (reference: string) => {
    const { status } = await loadGymOverview(reference);
    return new Map(status.muscles.map((entry) => [entry.muscle, entry]));
  };

  it('is the latest day an exercise belonging to it had a working set, however long ago', async () => {
    await logDay('2026-09-02', [{ exerciseId: SQUAT, reps: 5, weight: 100 }]);
    await logDay('2026-09-09', [{ exerciseId: SQUAT, reps: 5, weight: 100 }]);
    await logDay('2026-10-01', [{ exerciseId: BENCH, reps: 8, weight: 80 }]);
    const status = await statusOf('2026-11-15');
    expect(status.get('quadriceps')).toMatchObject({ lastTrained: '2026-09-09', idleDays: 67, state: 'untrained' });
    expect(status.get('chest')).toMatchObject({ lastTrained: '2026-10-01', idleDays: 45, state: 'untrained' });
    // Never trained is its own answer, and no day.
    expect(status.get('calves')).toMatchObject({ lastTrained: null, idleDays: null, state: 'untrained' });
  });

  it('counts a group only from a fifth of an exercise (K2)', async () => {
    await logDay('2026-10-01', [{ exerciseId: BENCH, reps: 8, weight: 80 }]);
    const status = await statusOf('2026-10-02');
    // Bench press: chest 70, triceps 20, shoulders 10.
    expect(status.get('chest')?.lastTrained).toBe('2026-10-01');
    expect(status.get('triceps')?.lastTrained).toBe('2026-10-01');
    expect(status.get('shoulders')?.lastTrained).toBeNull();
  });

  it('does not count a day of warm-ups alone', async () => {
    await logDay('2026-10-01', [{ exerciseId: BENCH, reps: 8, weight: 80 }]);
    await logDay('2026-10-08', [{ exerciseId: BENCH, reps: 12, weight: 40, warmUp: true }]);
    const status = await statusOf('2026-10-09');
    expect(status.get('chest')?.lastTrained).toBe('2026-10-01');
  });

  it('is asked as of the day given, and knows no day after it', async () => {
    await logDay('2026-10-16', [{ exerciseId: BENCH, reps: 8, weight: 80 }]);
    await logDay('2026-11-02', [{ exerciseId: SQUAT, reps: 5, weight: 100 }]);
    const status = await statusOf('2026-10-17');
    expect(status.get('chest')).toMatchObject({ lastTrained: '2026-10-16', idleDays: 1 });
    expect(status.get('quadriceps')?.lastTrained).toBeNull();
  });
});
