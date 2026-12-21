import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { closeDatabase, deleteDatabase } from '../db';
import { settingsRepository } from '../repositories';
import { exportBackup, importBackup, inspectBackup } from './backupService';
import { applyOnboarding } from './configurationService';
import { loadGymOverview, startSessionFromDraft, addSet, ensureExerciseCatalogue } from './gymService';
import { loadWeekStreak } from './trainingWeekService';

const day = '2026-03-02';
beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 2, 2, 12) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
});
afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

it('distinguishes no rating from 0, counts a day once, and leaves strength metrics alone', async () => {
  const before = await loadGymOverview();
  expect(before.sixPackRating).toBeUndefined();
  for (let i = 0; i <= 10; i++) {
    await settingsRepository.rateSixPack(day, i);
    const overview = await loadGymOverview();
    expect(overview.sixPackRating).toBe(i);
    expect(overview.status).toEqual(before.status);
    expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
  }
  expect((await loadGymOverview('2026-03-03')).sixPackRating).toBeUndefined();
  await settingsRepository.rateSixPack(day, null);
  expect((await loadGymOverview()).sixPackRating).toBeUndefined();
  expect((await loadWeekStreak()).thisWeek?.trainings).toBe(0);
});

it('round-trips zero in a backup and rejects scores outside the scale', async () => {
  await settingsRepository.rateSixPack(day, 0);
  const backup = await exportBackup();
  await deleteDatabase();
  expect((await importBackup(JSON.stringify(backup))).ok).toBe(true);
  expect((await loadGymOverview()).sixPackRating).toBe(0);
  for (const score of [-1, 11, 4.5, NaN]) {
    await expect(settingsRepository.rateSixPack(day, score)).rejects.toThrow();
    backup.data.settings!.sixPackRatings![day] = score;
    expect(inspectBackup(JSON.stringify(backup)).ok).toBe(false);
  }
});

it('shares a day with ordinary exercise without duplicating training or changing performance', async () => {
  await ensureExerciseCatalogue();
  const session = await startSessionFromDraft({planId: null, exercises: []}, day);
  await addSet({sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000});
  const before = await loadGymOverview();
  await settingsRepository.rateSixPack(day, 0);
  expect((await loadGymOverview()).status).toEqual(before.status);
  expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
  await settingsRepository.rateSixPack(day, null);
  expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
});
