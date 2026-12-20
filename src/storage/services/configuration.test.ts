import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { closeDatabase, deleteDatabase } from '../db';
import { configSnapshotsRepository, settingsRepository } from '../repositories';
import {
  InvalidSelectionError,
  applyOnboarding,
  clampWeeklyTarget,
  loadConfiguration,
  setWeeklyTarget,
} from './configurationService';
import { exportBackup, importBackup } from './backupService';
import { freezeAt } from './fixtures/device';
import { EditWindowError, assertSessionWritable, sessionWritableOn } from './writeRule';
import { createSession } from './gymService';
import { loadWeekStreak } from './trainingWeekService';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-12-09');
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('a device before the introduction', () => {
  it('has settings and nothing chosen', async () => {
    const { settings } = await loadConfiguration();
    expect(settings.onboardingCompletedAt).toBeNull();
    expect(settings.weeklyTarget).toBeNull();
    expect(settings.weightUnit).toBeUndefined();
  });

  it('cannot take a workout: there is no day with a configuration yet', async () => {
    await loadConfiguration();
    expect(await sessionWritableOn('2026-12-09', '2026-12-09')).toBe(false);
    await expect(createSession('2026-12-09', '2026-12-09')).rejects.toBeInstanceOf(EditWindowError);
    expect((await loadWeekStreak('2026-12-09')).thisWeek).toBeNull();
  });
});

describe('the introduction (D197: nothing is chosen for the user)', () => {
  it('keeps a local name optional and independent of scoring and other settings', async () => {
    await applyOnboarding({ weeklyTarget: 2, weightUnit: 'kg', firstName: '  Alex ' });
    expect((await loadConfiguration()).settings.firstName).toBe('Alex');
    await Promise.all([
      settingsRepository.update({ firstName: 'Ada' }),
      settingsRepository.setLanguage('en'),
    ]);
    expect((await loadConfiguration()).settings).toMatchObject({ firstName: 'Ada', language: 'en' });
    const backup = await exportBackup();
    await settingsRepository.update({ firstName: '   ' });
    expect((await loadConfiguration()).settings).not.toHaveProperty('firstName');
    expect((await importBackup(JSON.stringify(backup))).ok).toBe(true);
    expect((await loadConfiguration()).settings.firstName).toBe('Ada');
    backup.data.settings!.firstName = 'x'.repeat(33);
    expect((await importBackup(JSON.stringify(backup))).ok).toBe(false);
    expect((await loadConfiguration()).settings.firstName).toBe('Ada');
    expect(await configSnapshotsRepository.list()).toHaveLength(1);
  });

  it('stores the two choices and marks the device set up', async () => {
    const { settings } = await applyOnboarding({ weeklyTarget: 4, weightUnit: 'lb' });
    expect(settings.weeklyTarget).toBe(4);
    expect(settings.weightUnit).toBe('lb');
    expect(settings.onboardingCompletedAt).not.toBeNull();
    expect((await settingsRepository.get())?.weeklyTarget).toBe(4);
    expect(await configSnapshotsRepository.list()).toHaveLength(1);
  });

  it.each([
    ['no target', { weeklyTarget: null as unknown as number, weightUnit: 'kg' as const }],
    ['a target of zero', { weeklyTarget: 0, weightUnit: 'kg' as const }],
    ['a target of eight', { weeklyTarget: 8, weightUnit: 'kg' as const }],
    ['half a workout', { weeklyTarget: 2.5, weightUnit: 'kg' as const }],
    ['no unit', { weeklyTarget: 3, weightUnit: undefined as unknown as 'kg' }],
    ['a unit the app does not know', { weeklyTarget: 3, weightUnit: 'stone' as unknown as 'kg' }],
  ])('refuses %s instead of choosing for the user, and writes nothing', async (_name, selection) => {
    await expect(applyOnboarding(selection)).rejects.toBeInstanceOf(InvalidSelectionError);
    const settings = await settingsRepository.get();
    expect(settings?.onboardingCompletedAt ?? null).toBeNull();
    expect(settings?.weeklyTarget ?? null).toBeNull();
    expect(await configSnapshotsRepository.list()).toEqual([]);
  });

  it('ends in the same state when it is sent twice', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    const first = await configSnapshotsRepository.list();
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    expect(await configSnapshotsRepository.list()).toEqual(first);
  });

  it('makes its day the first a workout can be written for, and no day before it', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    expect(await sessionWritableOn('2026-12-09', '2026-12-09')).toBe(true);
    // Yesterday is inside the window, but the app did not exist on it.
    expect(await sessionWritableOn('2026-12-08', '2026-12-09')).toBe(false);
    await expect(assertSessionWritable('2026-12-08', '2026-12-09')).rejects.toMatchObject({ state: 'closed' });
    await expect(assertSessionWritable('2026-12-10', '2026-12-09')).rejects.toMatchObject({ state: 'future' });
    // A day later, both today and yesterday are open — and the first day
    // stays so for seven days (K11), and no longer.
    expect(await sessionWritableOn('2026-12-09', '2026-12-10')).toBe(true);
    expect(await sessionWritableOn('2026-12-10', '2026-12-10')).toBe(true);
    expect(await sessionWritableOn('2026-12-09', '2026-12-16')).toBe(true);
    expect(await sessionWritableOn('2026-12-09', '2026-12-17')).toBe(false);
  });
});

describe('the weekly target', () => {
  it('is a whole number from one to seven', () => {
    expect(clampWeeklyTarget(0)).toBe(1);
    expect(clampWeeklyTarget(9)).toBe(7);
    expect(clampWeeklyTarget(3.4)).toBe(3);
    expect(clampWeeklyTarget(Number.NaN)).toBe(3);
  });

  it('is what the week on Home counts against — the target of the week\'s own Monday (D127)', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    expect((await loadWeekStreak('2026-12-09')).thisWeek).toMatchObject({ trainings: 0, target: 3, standing: 'open' });
    await createSession('2026-12-09', '2026-12-09');
    expect((await loadWeekStreak('2026-12-09')).thisWeek).toMatchObject({ trainings: 1, target: 3, standing: 'open' });

    // A week later the target is lowered: the running week keeps the
    // target its Monday had, and the next week takes the new one.
    freezeAt('2026-12-16');
    await createSession('2026-12-16', '2026-12-16');
    await setWeeklyTarget(1);
    expect((await loadWeekStreak('2026-12-16')).thisWeek).toMatchObject({ trainings: 1, target: 3, standing: 'open' });
    expect((await loadWeekStreak('2026-12-21')).thisWeek).toMatchObject({ trainings: 0, target: 1, standing: 'open' });
  });
});
