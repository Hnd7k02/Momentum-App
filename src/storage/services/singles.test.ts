import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { closeDatabase, deleteDatabase } from '../db';
import { gymSetsRepository } from '../repositories/gym';
import { weightEntriesRepository } from '../repositories/weight';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';
import { loadSingles, saveAttempt } from './singles';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-10-01');
  await setUpDevice();
});
afterEach(async () => {
  await closeDatabase();
  setClock(null);
});

it('says of every exercise its latest and its heaviest set, and which were used last', async () => {
  await logWorkout('2026-10-05', [['ex_bench_press', 67.5, 8], ['ex_bench_press', 67.5, 10], ['ex_bench_press', 60, 12], ['ex_squat', 85, 6]]);
  await logWorkout('2026-10-07', [['ex_bench_press', 65, 5], ['ex_bench_press', 100, 3], ['ex_pull_up', 10, 5]]);
  // A warm-up is no set to begin from, however heavy it was marked.
  const warmUp = (await gymSetsRepository.getAll()).find((set) => set.weightGrams === 100_000)!;
  await gymSetsRepository.put({ ...warmUp, warmUp: true });

  const { rows, latest, heaviest, recent } = await loadSingles();
  expect(rows).toEqual([]);
  expect(heaviest.get('ex_bench_press')).toMatchObject({ weightGrams: 67_500, reps: 10 });
  expect(latest.get('ex_bench_press')).toMatchObject({ weightGrams: 65_000, date: '2026-10-07' });
  expect(recent).toEqual(['ex_bench_press', 'ex_squat']);
});

it('reads the bodyweight that was in force on the day of a lift', async () => {
  for (const [date, kg] of [['2026-10-02', 78.4], ['2026-10-10', 80]] as const)
    await weightEntriesRepository.put({ id: date, date, kg, createdAt: date, updatedAt: date });
  const { bodyOn } = await loadSingles();
  expect(['2026-10-01', '2026-10-02', '2026-10-09', '2026-10-10'].map(bodyOn)).toEqual([null, 78_400, 78_400, 80_000]);
});

it('takes no attempt of a day that has not come', async () => {
  const attempt = { id: 'a', exerciseId: 'ex_bench_press', weightGrams: 100_000, success: true, createdAt: '2026-10-01T09:00:00.000Z' };
  await expect(saveAttempt({ ...attempt, date: '2026-10-02' })).rejects.toThrow();
  await saveAttempt({ ...attempt, date: '2026-10-01' });
  expect((await loadSingles()).rows[0]?.best?.id).toBe('a');
});
