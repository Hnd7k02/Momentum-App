import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_COLLECTIONS, BACKUP_FORMAT_VERSION, validateBackup, type BackupFile } from '../../core/backup/format';
import { setClock } from '../../core/clock';
import { addDays } from '../../core/dates';
import { SCHEMA_VERSION } from '../../core/model';
import { canonicalJson } from '../../testing/canonical';
import { ALL_STORES, closeDatabase, deleteDatabase } from '../db';
import { configSnapshotsRepository, gymSessionsRepository, gymSetsRepository, pausePeriodsRepository, settingsRepository } from '../repositories';
import { collectBackupData, deleteAllData, exportBackup, exportBackupFile, importBackup, inspectBackup, recordBackup } from './backupService';
import { setWeeklyTarget } from './configurationService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';
import { createExercise, loadGymOverview, orderSessionExercises, recordBodyweight, toggleWarmUp } from './gymService';
import { createTrainingPlan } from './trainingPlanService';

/**
 * Backup and restore in format 4 (WP4 block 1b, D214): the eight
 * collections of the Gym app, every record checked, and a file that fails
 * the check changes nothing.
 */

const START = '2026-11-02';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

/** A device with something in every store. */
async function fullDevice(): Promise<void> {
  await setUpDevice(3, 'lb');
  await recordBodyweight(82.4, START, START);
  const own = await createExercise({ name: 'Kabelzug schräg', muscles: ['chest', 'shoulders'], primaryMuscles: ['chest'] });
  await createTrainingPlan({
    name: 'Push',
    exercises: [
      { exerciseId: 'ex_bench_press', name: 'Bankdrücken' },
      { exerciseId: own.id, name: own.name },
    ],
  });
  const first = await logWorkout(START, [
    ['ex_bench_press', 40, 10],
    ['ex_bench_press', 60, 8],
    ['ex_pull_up', 0, 6],
    [own.id, 20, 12],
  ]);
  const warmUp = (await gymSetsRepository.listBySession(first.id)).find((set) => set.weightGrams === 40_000)!;
  await toggleWarmUp(warmUp.id, START);
  await logWorkout(addDays(START, 2), [['ex_bench_press', 62.5, 8]]);
  freezeAt(addDays(START, 7));
  await setWeeklyTarget(4);
  await logWorkout(addDays(START, 7), [['ex_bench_press', 65, 7]]);
  freezeAt(addDays(START, 8));
  await pausePeriodsRepository.put({
    id: 'pause-ferien',
    from: addDays(START, 10),
    to: addDays(START, 16),
    reason: 'Ferien',
    createdAt: `${addDays(START, 8)}T08:00:00.000Z`,
    updatedAt: `${addDays(START, 8)}T08:00:00.000Z`,
  });
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('the exported file', () => {
  it('is named for the day and is readable JSON with a final line break', async () => {
    await fullDevice();
    const file = await exportBackupFile();
    expect(file.fileName).toBe('momentum-backup-2026-11-10.json');
    expect(file.contents.endsWith('}\n')).toBe(true);
    expect(JSON.parse(file.contents)).toMatchObject({ format: 'momentum-backup' });
    expect(file.summary).toEqual({ sessions: 3, sets: 6, food: 0, attempts: 0 });
  });

  it('states format 6 and schema 8', async () => {
    await fullDevice();
    const backup = await exportBackup();
    expect(BACKUP_FORMAT_VERSION).toBe(6);
    expect(backup.formatVersion).toBe(6);
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    expect(backup.schemaVersion).toBe(8);
    expect(backup.app).toEqual({ name: 'Momentum', version: '0.1.0' });
  });

  it('carries the fourteen collections, in one order, and nothing derived', async () => {
    await fullDevice();
    const { data } = await exportBackup();
    expect(Object.keys(data)).toEqual([...BACKUP_COLLECTIONS]);
    // One collection per store, and no store without one.
    expect([...BACKUP_COLLECTIONS].sort()).toEqual([...ALL_STORES].sort());
    const text = JSON.stringify(data);
    for (const derived of ['streak', 'record', 'milestone', 'trend', 'state', 'rating', 'rank', 'score']) {
      expect(text.toLowerCase()).not.toContain(`"${derived}`);
    }
    expect(data.settings?.weeklyTarget).toBe(4);
    expect(data.configSnapshots).toHaveLength(2);
    expect(data.gymPlans).toHaveLength(1);
    expect(data.gymSessions).toHaveLength(3);
    expect(data.gymSets).toHaveLength(6);
    expect(data.weightEntries).toHaveLength(1);
    expect(data.pausePeriods).toHaveLength(1);
    expect(data.exercises.filter((exercise) => !exercise.builtIn)).toHaveLength(1);
  });

  it('keeps capture days optional for older backups and rejects impossible days', async () => {
    await fullDevice();
    const backup = await exportBackup();
    const row = backup.data.gymSets[0]!;
    expect(row.capturedDayV1).toBeDefined();
    row.capturedDayV1 = '2026-02-30';
    expect(inspectBackup(JSON.stringify(backup)).ok).toBe(false);
    delete row.capturedDayV1;
    expect(inspectBackup(JSON.stringify(backup)).ok).toBe(true);
  });

  it('is accepted by its own check', async () => {
    await fullDevice();
    const result = inspectBackup((await exportBackupFile()).contents);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary).toMatchObject({ sessions: 3, sets: 6, plans: 1, firstDay: START, lastDay: addDays(START, 7) });
  });

  it('of a device before the introduction is a file too, and comes back as one', async () => {
    await settingsRepository.getOrCreate();
    const file = await exportBackupFile();
    expect(inspectBackup(file.contents).ok).toBe(true);
    await deleteDatabase();
    expect((await importBackup(file.contents)).ok).toBe(true);
    expect((await settingsRepository.get())?.onboardingCompletedAt).toBeNull();
  });
});

describe('round trips', () => {
  it('export, wipe, import gives back the same profile', async () => {
    await fullDevice();
    const before = await collectBackupData();
    const file = await exportBackupFile();
    // The file says when it was made (D246); everything else is what was stored.
    const settings = { ...before.settings!, lastBackupAt: file.exportedAt, updatedAt: file.exportedAt };
    expect(canonicalJson((JSON.parse(file.contents) as BackupFile).data)).toBe(canonicalJson({ ...before, settings }));
    // Handed over and recorded, the device holds exactly what the file holds …
    await recordBackup(file.exportedAt);
    const recorded = await collectBackupData();
    expect(canonicalJson(recorded)).toBe(canonicalJson((JSON.parse(file.contents) as BackupFile).data));
    // … and so does an empty device that takes the file in.
    await deleteDatabase();
    const result = await importBackup(file.contents);
    expect(result.ok).toBe(true);
    expect(canonicalJson(await collectBackupData())).toBe(canonicalJson(recorded));
  });

  it('carries the order of a free workout, and a workout without one stays without (D245)', async () => {
    await fullDevice();
    const [first, second] = (await gymSessionsRepository.getAll()).sort((a, b) => a.date.localeCompare(b.date));
    const order = [...new Set((await gymSetsRepository.listBySession(first!.id)).map((set) => set.exerciseId))].reverse();
    freezeAt(START, 19);
    await orderSessionExercises(first!.id, order, START);
    freezeAt(addDays(START, 8));
    const file = await exportBackup();
    expect(file.data.gymSessions.find((session) => session.id === first!.id)!.exerciseOrder).toEqual(order);
    // Absent is an era, never backfilled: the file says nothing for it.
    expect('exerciseOrder' in file.data.gymSessions.find((session) => session.id === second!.id)!).toBe(false);
    const text = JSON.stringify(file);
    await deleteDatabase();
    expect((await importBackup(text)).ok).toBe(true);
    expect((await gymSessionsRepository.get(first!.id))!.exerciseOrder).toEqual(order);
    expect('exerciseOrder' in (await gymSessionsRepository.get(second!.id))!).toBe(false);
    expect(canonicalJson((await exportBackup()).data)).toBe(canonicalJson(file.data));
  });

  it('carries a day with two workouts, and gives it back byte for byte (D250)', async () => {
    await setUpDevice(3);
    const pull = await logWorkout(START, [['ex_lat_pulldown', 50, 10], ['ex_barbell_row', 60, 8]], 17);
    const free = await logWorkout(START, [['ex_lateral_raise', 10, 12]], 19);
    freezeAt(addDays(START, 1));
    const file = await exportBackupFile();
    expect((JSON.parse(file.contents) as BackupFile).data.gymSessions.map((session) => [session.id, session.date])).toEqual(
      [pull, free].map((session) => [session.id, START]).sort((a, b) => a[0]!.localeCompare(b[0]!)),
    );
    // Two workouts of one day are two in the file, on one day.
    const inspected = inspectBackup(file.contents);
    expect(inspected.ok).toBe(true);
    if (!inspected.ok) return;
    expect(inspected.summary).toMatchObject({ sessions: 2, sets: 3, firstDay: START, lastDay: START });
    const before = await loadGymOverview(addDays(START, 1));
    await deleteDatabase();
    expect((await importBackup(file.contents)).ok).toBe(true);
    expect((await gymSessionsRepository.listByDate(START)).map((session) => session.id)).toEqual([pull.id, free.id]);
    expect((await exportBackupFile()).contents).toBe(file.contents);
    expect(canonicalJson(await loadGymOverview(addDays(START, 1)))).toBe(canonicalJson(before));
  });

  it('two exports of the same profile are the same bytes', async () => {
    await fullDevice();
    const first = await exportBackupFile();
    const second = await exportBackupFile();
    expect(second.contents).toBe(first.contents);
    await deleteDatabase();
    await importBackup(first.contents);
    expect((await exportBackupFile()).contents).toBe(first.contents);
  });

  it('shows the same history after the restore: nothing derived was lost with the wipe', async () => {
    await fullDevice();
    const to = addDays(START, 8);
    const before = await loadGymOverview(to);
    const file = await exportBackupFile();
    await deleteDatabase();
    await importBackup(file.contents);
    expect(canonicalJson(await loadGymOverview(to))).toBe(canonicalJson(before));
  });

  it('replaces rather than merges', async () => {
    await fullDevice();
    const file = await exportBackupFile();
    await deleteDatabase();
    freezeAt('2027-01-04');
    await setUpDevice(6, 'kg');
    await logWorkout('2027-01-04', [['ex_squat', 100, 5]]);
    expect((await importBackup(file.contents)).ok).toBe(true);
    expect((await settingsRepository.get())?.weeklyTarget).toBe(4);
    expect((await settingsRepository.get())?.weightUnit).toBe('lb');
    expect((await gymSessionsRepository.getAll()).map((session) => session.date)).toEqual([START, addDays(START, 2), addDays(START, 7)]);
  });

  it('is idempotent when the same backup is imported twice', async () => {
    await fullDevice();
    const file = await exportBackupFile();
    await importBackup(file.contents);
    await importBackup(file.contents);
    expect((await exportBackupFile()).contents).toBe(file.contents);
  });
});

describe('when the data was last saved (question 37, D246)', () => {
  it('is nothing before the first backup, and making a file alone records nothing', async () => {
    await fullDevice();
    expect('lastBackupAt' in (await settingsRepository.get())!).toBe(false);
    const before = canonicalJson(await collectBackupData());
    await exportBackupFile();
    expect(canonicalJson(await collectBackupData())).toBe(before);
  });

  it('is the moment the file states for itself, recorded once the file was handed over', async () => {
    await fullDevice();
    freezeAt(addDays(START, 9), 21);
    const file = await exportBackupFile();
    expect(file.exportedAt).toBe((JSON.parse(file.contents) as BackupFile).exportedAt);
    expect((JSON.parse(file.contents) as BackupFile).data.settings!.lastBackupAt).toBe(file.exportedAt);
    await recordBackup(file.exportedAt);
    const settings = (await settingsRepository.get())!;
    expect(settings.lastBackupAt).toBe(file.exportedAt);
    // Nothing else of the settings moved.
    expect(settings).toMatchObject({ weeklyTarget: 4, weightUnit: 'lb', language: 'de' });
  });

  it('moves forward with a later backup and never back', async () => {
    await fullDevice();
    freezeAt(addDays(START, 9));
    const first = await exportBackupFile();
    await recordBackup(first.exportedAt);
    freezeAt(addDays(START, 11));
    const second = await exportBackupFile();
    await recordBackup(second.exportedAt);
    expect((await settingsRepository.get())!.lastBackupAt).toBe(second.exportedAt);
    await recordBackup(first.exportedAt);
    expect((await settingsRepository.get())!.lastBackupAt).toBe(second.exportedAt);
  });

  it('comes with the file: a device that takes a backup in says when that backup was made', async () => {
    await fullDevice();
    freezeAt(addDays(START, 9));
    const file = await exportBackupFile();
    await deleteDatabase();
    freezeAt('2027-01-04');
    await setUpDevice(6, 'kg');
    expect((await importBackup(file.contents)).ok).toBe(true);
    expect((await settingsRepository.get())!.lastBackupAt).toBe(file.exportedAt);
  });

  it('is gone with the data: a device emptied has no backup of what it holds', async () => {
    await fullDevice();
    const file = await exportBackupFile();
    await recordBackup(file.exportedAt);
    await deleteAllData();
    expect('lastBackupAt' in (await settingsRepository.get())!).toBe(false);
  });

  it('records nothing on a device without settings', async () => {
    await recordBackup('2026-11-10T08:00:00.000Z');
    expect(await settingsRepository.get()).toBeUndefined();
  });
});

describe('a bad file changes nothing', () => {
  let good: BackupFile;
  let before: string;

  beforeEach(async () => {
    await fullDevice();
    good = await exportBackup();
    before = canonicalJson(await collectBackupData());
  });

  async function refused(input: unknown, problem: string, detail?: RegExp): Promise<void> {
    const text = typeof input === 'string' ? input : JSON.stringify(input);
    const result = await importBackup(text);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problem).toBe(problem);
    if (detail) expect(result.details.join('\n')).toMatch(detail);
    expect(canonicalJson(await collectBackupData())).toBe(before);
  }

  /** The good file with one change made to a copy of it. */
  const broken = (change: (file: BackupFile) => void): BackupFile => {
    const copy = clone(good);
    change(copy);
    return copy;
  };

  it('rejects text that is not JSON', async () => {
    await refused('{ not json', 'notJson');
  });

  it('rejects JSON that is not a Momentum backup', async () => {
    await refused({ hello: 'world' }, 'notABackup');
    await refused([1, 2, 3], 'notABackup');
    await refused(broken((file) => ((file as { format: string }).format = 'other-backup')), 'notABackup');
  });

  it('rejects a backup from a newer app, and data from a newer schema', async () => {
    await refused(broken((file) => (file.formatVersion = 7)), 'newerFormat');
    await refused(broken((file) => (file.schemaVersion = 9)), 'newerSchema');
  });

  it('rejects a file that names a schema this format never had', async () => {
    await refused(broken((file) => (file.schemaVersion = 5)), 'malformed', /data version/);
  });

  it('rejects a backup with a missing collection: absent is not empty', async () => {
    for (const collection of BACKUP_COLLECTIONS) {
      await refused(
        broken((file) => delete (file.data as unknown as Record<string, unknown>)[collection]),
        'malformed',
        new RegExp(collection),
      );
    }
  });

  it.each([
    ['a set without a weight in whole grams', (file: BackupFile) => (file.data.gymSets[0]!.weightGrams = 60.5), /whole grams/],
    ['a set without repetitions', (file: BackupFile) => ((file.data.gymSets[0] as unknown as { reps: unknown }).reps = '8'), /repetitions/],
    ['a set on no date', (file: BackupFile) => (file.data.gymSets[0]!.date = '2026-13-40'), /valid date/],
    ['a set without a distribution', (file: BackupFile) => delete (file.data.gymSets[0] as Partial<BackupFile['data']['gymSets'][number]>).shares, /distribution/],
    ['a set whose distribution does not add up to 100', (file: BackupFile) => (file.data.gymSets[0]!.shares = [{ muscle: 'chest', share: 90 }]), /adds up to 100/],
    ['a set of a muscle group the app does not know', (file: BackupFile) => ((file.data.gymSets[0]!.shares as unknown as { muscle: string; share: number }[]) = [{ muscle: 'neck', share: 100 }]), /distribution/],
    ['a set that names one group twice', (file: BackupFile) => (file.data.gymSets[0]!.shares = [{ muscle: 'chest', share: 60 }, { muscle: 'chest', share: 40 }]), /distribution/],
    ['a warm-up mark that is not a mark', (file: BackupFile) => ((file.data.gymSets[0] as unknown as { warmUp: unknown }).warmUp = false), /warm-up/],
    ['a set that does not say which unit its load was typed in', (file: BackupFile) => delete file.data.gymSets[0]!.weightUnit, /which unit/],
    ['a set in a unit the app does not know', (file: BackupFile) => ((file.data.gymSets[0] as unknown as { weightUnit: string }).weightUnit = 'st'), /which unit/],
    ['a set with seconds that is not held for time', (file: BackupFile) => (file.data.gymSets[0]!.seconds = 60), /not held for time/],
    ['a set held for time without its seconds', (file: BackupFile) => { const set = file.data.gymSets[0]!; set.loadType = 'timed'; set.weightGrams = 0; set.reps = 0; delete set.weightUnit; }, /whole number of seconds/],
    ['a set held for time for half a second', (file: BackupFile) => { const set = file.data.gymSets[0]!; set.loadType = 'timed'; set.weightGrams = 0; set.reps = 0; delete set.weightUnit; set.seconds = 0.5; }, /whole number of seconds/],
    ['a set held for time with a load', (file: BackupFile) => { const set = file.data.gymSets[0]!; set.loadType = 'timed'; set.weightGrams = 20000; set.reps = 0; delete set.weightUnit; set.seconds = 60; }, /load or repetitions/],
    ['a set held for time with repetitions', (file: BackupFile) => { const set = file.data.gymSets[0]!; set.loadType = 'timed'; set.weightGrams = 0; set.reps = 8; delete set.weightUnit; set.seconds = 60; }, /load or repetitions/],
    ['a set held for time with a unit of weight', (file: BackupFile) => { const set = file.data.gymSets[0]!; set.loadType = 'timed'; set.weightGrams = 0; set.reps = 0; set.seconds = 60; }, /unit of weight/],
    ['a workout in no week', (file: BackupFile) => (file.data.gymSessions[0]!.weekKey = 'W45'), /valid week/],
    ['a workout that does not say whether it is finished', (file: BackupFile) => delete (file.data.gymSessions[0] as Partial<BackupFile['data']['gymSessions'][number]>).finishedAt, /finished/],
    ['a plan without a name', (file: BackupFile) => (file.data.gymPlans[0]!.name = '  '), /no name/],
    ['a plan that is not a training plan', (file: BackupFile) => ((file.data.gymPlans[0] as unknown as { kind: string }).kind = 'generated'), /training plan/],
    ['an exercise without muscle groups', (file: BackupFile) => (file.data.exercises[0]!.muscles = []), /muscle groups/],
    ['a snapshot without a weekly target', (file: BackupFile) => ((file.data.configSnapshots[0]!.config as unknown as { weeklyTarget: unknown }).weeklyTarget = 0), /weekly target/],
    ['a snapshot without a write window', (file: BackupFile) => delete (file.data.configSnapshots[0]!.config as Partial<BackupFile['data']['configSnapshots'][number]['config']>).sessionWindowDays, /write window/],
    ['a snapshot without a metric', (file: BackupFile) => ((file.data.configSnapshots[0]!.config as unknown as { gymMetric: unknown }).gymMetric = null), /metric/],
    ['a snapshot under a metric this app does not know', (file: BackupFile) => ((file.data.configSnapshots[0]!.config.gymMetric as unknown as { id: string }).id = 'bestWorkingSet'), /metric this app does not know/],
    ['a snapshot whose metric does not say how many sets it rests on', (file: BackupFile) => delete (file.data.configSnapshots[0]!.config.gymMetric as Partial<BackupFile['data']['configSnapshots'][number]['config']['gymMetric']>).topSets, /metric/],
    ['an exercise of the user\u2019s own with two primary groups', (file: BackupFile) => { const own = file.data.exercises.find((exercise) => !exercise.builtIn)!; own.primaryMuscles = [...own.muscles]; }, /primary/],
    ['an exercise of the user\u2019s own with four groups', (file: BackupFile) => { const own = file.data.exercises.find((exercise) => !exercise.builtIn)!; own.muscles = ['chest', 'shoulders', 'triceps', 'core']; }, /primary/],
    ['a weight entry without a weight', (file: BackupFile) => (file.data.weightEntries[0]!.kg = 0), /no weight/],
    ['a pause that ends before it begins', (file: BackupFile) => (file.data.pausePeriods[0]!.to = '2026-01-01'), /ends before/],
    ['settings without a language', (file: BackupFile) => ((file.data.settings as unknown as { language: string }).language = 'fr'), /language/],
    ['settings with a weekly target of nine', (file: BackupFile) => (file.data.settings!.weeklyTarget = 9), /weekly target/],
  ])('rejects %s', async (_name, change, detail) => {
    await refused(broken(change), 'malformed', detail);
  });

  it('rejects duplicated records', async () => {
    await refused(broken((file) => file.data.gymSets.push(clone(file.data.gymSets[0]!))), 'malformed', /twice/);
  });

  it('rejects a set of a workout that is not in the file, or dated on another day than its workout', async () => {
    await refused(broken((file) => (file.data.gymSets[0]!.sessionId = 'gym_gone')), 'malformed', /workout that is not in the backup/);
    await refused(broken((file) => (file.data.gymSets[0]!.date = addDays(START, 30))), 'malformed', /another day/);
  });

  it('rejects a workout whose configuration is not in the file', async () => {
    await refused(broken((file) => (file.data.gymSessions[0]!.configSnapshotId = 'cfg_gone')), 'malformed', /configuration that is not in the backup/);
  });

  it('rejects a free workout whose order is no list of distinct exercises, and an order beside a workout\'s own lines (D245)', async () => {
    const free = (file: BackupFile) => file.data.gymSessions.find((session) => session.exercises === undefined)!;
    await refused(broken((file) => (free(file).exerciseOrder = ['ex_bench_press', 'ex_bench_press'])), 'malformed', /not a list of distinct exercises/);
    await refused(broken((file) => (free(file).exerciseOrder = ['ex_bench_press', ''])), 'malformed', /not a list of distinct exercises/);
    await refused(
      broken((file) => ((free(file) as unknown as { exerciseOrder: unknown }).exerciseOrder = 'ex_bench_press')),
      'malformed',
      /not a list of distinct exercises/,
    );
    await refused(
      broken((file) => ((free(file) as unknown as { exerciseOrder: unknown }).exerciseOrder = [3])),
      'malformed',
      /not a list of distinct exercises/,
    );
    await refused(
      broken((file) => {
        const session = free(file);
        session.exercises = [{ exerciseId: 'ex_bench_press', name: 'Bankdrücken', order: 0, source: 'extra' }];
        session.exerciseOrder = ['ex_bench_press'];
      }),
      'malformed',
      /order of its exercises twice/,
    );
  });

  it('rejects a file of the preview before block 2a: its sets name roles and carry no distribution', async () => {
    // The database of the preview changed with the block (`docs/wp4/plan.md`,
    // «Die Datenbanken der Vorschau»): until the go-live only preview data
    // exists, and a file of an earlier preview is not migrated.
    await refused(
      broken((file) => {
        for (const snapshot of file.data.configSnapshots) {
          (snapshot.config as unknown as { gymMetric: unknown }).gymMetric = { id: 'bestWorkingSet', repsDivisor: 30, comparison: 'median' };
        }
        for (const set of file.data.gymSets) {
          const old = set as unknown as Record<string, unknown>;
          old.muscles = set.shares.map((share) => share.muscle);
          old.primaryMuscles = [set.shares[0]!.muscle];
          delete old.shares;
        }
      }),
      'malformed',
      /metric this app does not know/,
    );
  });

  it('rejects settings whose last backup is not a moment (D246)', async () => {
    await refused(broken((file) => (file.data.settings!.lastBackupAt = 'gestern')), 'malformed', /last backup that is not a moment/);
    await refused(
      broken((file) => ((file.data.settings as unknown as { lastBackupAt: unknown }).lastBackupAt = 20261110)),
      'malformed',
      /last backup that is not a moment/,
    );
  });

  it('rejects a set-up device without a weekly target', async () => {
    await refused(broken((file) => (file.data.settings!.weeklyTarget = null)), 'malformed', /without a weekly target/);
  });

  it('reports every problem it found, not only the first', () => {
    const result = validateBackup(
      broken((file) => {
        file.data.gymSets[0]!.reps = -1;
        file.data.gymSets[1]!.weightGrams = -5;
        file.data.gymPlans[0]!.name = '';
        file.data.weightEntries[0]!.date = 'yesterday';
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.details).toHaveLength(4);
  });

  it('leaves the snapshots, the sets and the settings exactly as they were after every refusal above', async () => {
    await refused(broken((file) => (file.data.gymSets[0]!.reps = -1)), 'malformed');
    expect(await configSnapshotsRepository.list()).toHaveLength(2);
    expect(await gymSetsRepository.getAll()).toHaveLength(6);
  });
});

it('restores format 4, and round trips every new fact atomically',async()=>{
 await fullDevice()
 const old=await exportBackup()
 const modern=structuredClone(old)
 const data=modern.data
 const food={id:'a',source:'own' as const,name:'Test',unit:'g' as const,base:100,version:'1',values:{kcal:100,protein:0}}
 const recipe={id:'b',name:'Meal',source:'meal' as const,ingredients:[{food,amount:200}],yield:2,unit:'portion' as const,version:'1'}
 data.foods.push({id:'b',food:recipe,favorite:true,last:1,used:old.exportedAt})
 data.foodEntries.push({id:'c',date:START,slot:'lunch',amount:1,food:recipe,createdAt:old.exportedAt})
 data.foodGoals.push({id:START,targets:{protein:180}})
 data.prAttempts.push({id:'d',exerciseId:'ex_bench_press',date:START,weightGrams:112750,success:true,createdAt:old.exportedAt})
 data.prPin.push({id:'pin',exerciseId:'ex_bench_press'})
 expect((await importBackup(JSON.stringify(modern))).ok).toBe(true)
 expect(await exportBackup()).toEqual(modern)
 recipe.ingredients[0]!.amount=-1
 expect((await importBackup(JSON.stringify(modern))).ok).toBe(false)
 expect((await exportBackup()).data.foodEntries).toHaveLength(1)
 old.formatVersion=4;old.schemaVersion=6
 for(const k of ['foods','foodGoals','foodEntries','prPin','prAttempts','reviews'] as const)Reflect.deleteProperty(old.data,k)
 expect((await importBackup(JSON.stringify(old))).ok).toBe(true)
 expect((await exportBackup()).data).toMatchObject({...old.data,foods:[],foodEntries:[],prAttempts:[],prPin:[],foodGoals:[]})
})

it('keeps V5 profiles manual and round trips opt-in and order corrections through format 6', async () => {
  await fullDevice();
  const backup = await exportBackup();
  const v5 = structuredClone(backup);
  v5.schemaVersion = 7;
  v5.formatVersion = 5;
  Reflect.deleteProperty(v5.data,'reviews');
  expect((await importBackup(JSON.stringify(v5))).ok).toBe(true);
  expect(await exportBackup()).toEqual(backup);
  const {sessionId, exerciseId} = backup.data.gymSets[0]!;
  backup.data.reviews.push({id:JSON.stringify([sessionId,exerciseId]),kind:'prior',sessionId,exerciseId,choice:'no'},
    {id:'weekly',kind:'weekly'});
  expect((await importBackup(JSON.stringify(backup))).ok).toBe(true);
  expect(await exportBackup()).toEqual(backup);
  const invalid = structuredClone(backup);
  Object.assign(invalid.data.reviews[0]!,{choice:'maybe'});
  expect((await importBackup(JSON.stringify(invalid))).ok).toBe(false);
  expect(await exportBackup()).toEqual(backup);
});
