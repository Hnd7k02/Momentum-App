import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { closeDatabase, deleteDatabase } from '../db';
import { settingsRepository } from '../repositories';
import { exportBackup, importBackup, inspectBackup } from './backupService';
import { applyOnboarding } from './configurationService';
import { loadGymOverview, loadLastDays, startSessionFromDraft, addSet, ensureExerciseCatalogue } from './gymService';
import { rateSixPack } from './sixPackService';
import { loadWeekStreak } from './trainingWeekService';
import type { GymStatus } from '../../core/gym/state';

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

/** Every figure of the status, and all that is said of the groups but the core. */
const strength = ({ muscles, ...rest }: GymStatus) => ({
  ...rest,
  figures: muscles.map((entry) => [entry.muscle, entry.tenths]),
  others: muscles.filter((entry) => entry.muscle !== 'core'),
});
const coreOf = (status: GymStatus) => status.muscles.find((entry) => entry.muscle === 'core')!;

it('distinguishes no rating from 0, counts a day once, and leaves strength metrics alone', async () => {
  const before = await loadGymOverview();
  expect(before.sixPackRating).toBeUndefined();
  for (let i = 0; i <= 10; i++) {
    await settingsRepository.rateSixPack(day, i);
    const overview = await loadGymOverview();
    expect(overview.sixPackRating).toBe(i);
    expect(strength(overview.status)).toEqual(strength(before.status));
    // A day of training for the core, whatever the rating — and no figure.
    expect(coreOf(overview.status)).toMatchObject({ state: 'new', lastTrained: day, trainingDays: 1, tenths: null });
    expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
  }
  expect((await loadGymOverview('2026-03-03')).sixPackRating).toBeUndefined();
  await settingsRepository.rateSixPack(day, null);
  expect((await loadGymOverview()).sixPackRating).toBeUndefined();
  expect(coreOf((await loadGymOverview()).status)).toEqual(coreOf(before.status));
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
  expect(strength((await loadGymOverview()).status)).toEqual(strength(before.status));
  expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
  await settingsRepository.rateSixPack(day, null);
  expect((await loadWeekStreak()).thisWeek?.trainings).toBe(1);
});

it('may be entered for a day that may still be written, and for no other', async () => {
  const now = '2026-03-12';
  setClock({ now: () => new Date(2026, 2, 12, 12) });
  await rateSixPack('2026-03-05', 6);
  expect((await settingsRepository.getOrCreate()).sixPackRatings).toEqual({ '2026-03-05': 6 });
  // As the week and the days read it: a training day of that day.
  expect((await loadWeekStreak('2026-03-05')).thisWeek?.trainings).toBe(1);
  expect((await loadLastDays(now)).map((entry) => entry.sixPack)).toEqual([6, ...Array<undefined>(6).fill(undefined)]);
  expect(coreOf((await loadGymOverview()).status)).toMatchObject({ lastTrained: '2026-03-05', trainingDays: 1 });
  // Eight days back, tomorrow, and a day before the app was set up.
  for (const day of ['2026-03-04', '2026-03-13', '2026-03-01']) await expect(rateSixPack(day, 6)).rejects.toThrow();
  await rateSixPack('2026-03-05', null);
  expect((await loadLastDays(now)).every((entry) => entry.sixPack === undefined)).toBe(true);
});
