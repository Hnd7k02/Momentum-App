import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../core/clock';
import { weekTargetOn } from '../core/config/closure';
import { SCHEMA_VERSION } from '../core/model';
import { ALL_STORES, DB_NAME, DB_VERSION, STORES, closeDatabase, deleteDatabase, openDatabase } from './db';
import { ensureCurrentSnapshot, NotSetUpError } from './configService';
import { LEGACY_DB_NAME } from './legacyData';
import { configSnapshotsRepository, gymSessionsRepository, settingsRepository } from './repositories';
import { applyOnboarding, setWeeklyTarget } from './services/configurationService';
import { freezeAt } from './services/fixtures/device';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-12-09');
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the database (WP4 block 1b, D214)', () => {
  it('is momentum-gym, at schema 8, opened from nothing', async () => {
    expect(DB_NAME).toBe(import.meta.env.VITE_MOMENTUM_DB ?? 'momentum-gym');
    expect(SCHEMA_VERSION).toBe(8);
    const db = await openDatabase();
    expect(db.name).toBe(import.meta.env.VITE_MOMENTUM_DB ?? 'momentum-gym');
    expect(db.version).toBe(DB_VERSION);
    expect(DB_VERSION).toBe(8);
  });

  it('has the thirteen stores and no other', async () => {
    const db = await openDatabase();
    expect([...db.objectStoreNames].sort()).toEqual(
      ['configSnapshots', 'exercises', 'foodEntries','foodGoals','foods','gymPlans', 'gymSessions', 'gymSets', 'pausePeriods','prAttempts','prPin', 'reviews', 'settings', 'weightEntries'],
    );
    expect([...ALL_STORES].sort()).toEqual([...db.objectStoreNames].sort());
  });

  it('gives each store the indexes its repository reads', async () => {
    const db = await openDatabase();
    const tx = db.transaction(ALL_STORES, 'readonly');
    const indexes = (store: string) => [...tx.objectStore(store).indexNames].sort();
    expect(indexes(STORES.settings)).toEqual([]);
    expect(indexes(STORES.configSnapshots)).toEqual(['by_effective_from']);
    expect(indexes(STORES.exercises)).toEqual([]);
    expect(indexes(STORES.gymPlans)).toEqual([]);
    expect(indexes(STORES.gymSessions)).toEqual(['by_date', 'by_week']);
    expect(indexes(STORES.gymSets)).toEqual(['by_date', 'by_exercise', 'by_session']);
    expect(indexes(STORES.weightEntries)).toEqual(['by_date']);
    expect(indexes(STORES.pausePeriods)).toEqual(['by_from']);
    for (const store of ALL_STORES) expect(tx.objectStore(store).keyPath).toBe('id');
  });

  it('starts empty', async () => {
    expect(await settingsRepository.get()).toBeUndefined();
    expect(await configSnapshotsRepository.list()).toEqual([]);
    expect(await gymSessionsRepository.getAll()).toEqual([]);
  });

  it('never opens or creates the database of the app before WP4', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    const names = (await indexedDB.databases()).map((database) => database.name);
    expect(names).toContain(DB_NAME);
    expect(names).not.toContain(LEGACY_DB_NAME);
  });
});

describe('settings', () => {
  it('creates the day-one record once and reuses it', async () => {
    const first = await settingsRepository.getOrCreate();
    expect(first.firstUseDate).toBe('2026-12-09');
    expect(first.language).toBe('de');
    expect(first.onboardingCompletedAt).toBeNull();
    // Nothing is chosen for the user (D197): no target, no unit.
    expect(first.weeklyTarget).toBeNull();
    expect(first.weightUnit).toBeUndefined();

    freezeAt('2026-12-20');
    const again = await settingsRepository.getOrCreate();
    expect(again.firstUseDate).toBe('2026-12-09');
    expect(again.createdAt).toBe(first.createdAt);
  });

  it('persists a language change', async () => {
    await settingsRepository.setLanguage('en');
    expect((await settingsRepository.get())?.language).toBe('en');
  });
});

describe('config snapshots', () => {
  it('has none before the introduction is finished, and says so to whoever asks for one', async () => {
    await settingsRepository.getOrCreate();
    expect(await configSnapshotsRepository.list()).toEqual([]);
    await expect(ensureCurrentSnapshot()).rejects.toBeInstanceOf(NotSetUpError);
    expect(await configSnapshotsRepository.list()).toEqual([]);
  });

  it('writes the first one with the introduction: the target, the window, the metric', async () => {
    await applyOnboarding({ weeklyTarget: 4, weightUnit: 'lb' });
    const all = await configSnapshotsRepository.list();
    expect(all).toHaveLength(1);
    expect(all[0]!.effectiveFrom).toBe('2026-12-09');
    expect(all[0]!.config).toEqual({
      weeklyTarget: 4,
      // K11: seven days back, from the first day (D240).
      sessionWindowDays: 7,
      // K1 by its name, from the first day (D219).
      gymMetric: { id: 'meanTopSets', repsDivisor: 30, topSets: 3 },
    });
  });

  it('appends one only when something in it changed', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    const first = await ensureCurrentSnapshot();
    freezeAt('2026-12-11');
    expect((await ensureCurrentSnapshot()).id).toBe(first.id);
    // The language and the unit are display preferences: no snapshot.
    await settingsRepository.setLanguage('en');
    await settingsRepository.setWeightUnit('lb');
    expect((await ensureCurrentSnapshot()).id).toBe(first.id);
    expect(await configSnapshotsRepository.list()).toHaveLength(1);

    await setWeeklyTarget(5);
    const all = await configSnapshotsRepository.list();
    expect(all.map((snapshot) => [snapshot.effectiveFrom, snapshot.config.weeklyTarget])).toEqual([
      ['2026-12-09', 3],
      ['2026-12-11', 5],
    ]);
  });

  it('collapses several changes on the same day into one snapshot', async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    await setWeeklyTarget(4);
    await setWeeklyTarget(6);
    const all = await configSnapshotsRepository.list();
    expect(all).toHaveLength(1);
    expect(all[0]!.config.weeklyTarget).toBe(6);
  });

  it('reads a past week against the target that was in force on its Monday (D127)', async () => {
    // Set up on Wednesday 9 December with three.
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    // Raised on Wednesday 16 December.
    freezeAt('2026-12-16');
    await setWeeklyTarget(5);
    const all = await configSnapshotsRepository.list();
    expect(weekTargetOn(all, '2026-12-10')).toBe(3);
    // The week the change was made in keeps the target it began with.
    expect(weekTargetOn(all, '2026-12-18')).toBe(3);
    expect(weekTargetOn(all, '2026-12-21')).toBe(5);
    // The settings hold the value in force today, and nothing about the past.
    expect((await settingsRepository.get())?.weeklyTarget).toBe(5);
  });

  it('gives a snapshot dated ahead — a clock that was once ahead — the change too', async () => {
    freezeAt('2026-12-20');
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    // The clock is put right.
    freezeAt('2026-12-12');
    await setWeeklyTarget(6);
    const all = await configSnapshotsRepository.list();
    expect(all.map((snapshot) => [snapshot.effectiveFrom, snapshot.config.weeklyTarget])).toEqual([
      ['2026-12-12', 6],
      ['2026-12-20', 6],
    ]);
  });
});
