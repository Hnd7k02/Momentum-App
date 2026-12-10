import { nowIso, today } from '../../core/clock';
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  backupFileName,
  parseBackup,
  type BackupData,
  type BackupFile,
  type BackupProblem,
  type BackupSummary,
  type ValidationResult,
} from '../../core/backup/format';
import { SCHEMA_VERSION } from '../../core/model';
import { APP_VERSION } from '../../core/config/app';
import { STORES, replaceAllStores, type StoreName } from '../db';
import { createRepository } from '../repositories/base';
import { dayOneSettings } from '../repositories/settings';
import type {
  ConfigSnapshotRecord,
  ExerciseRecord,
  GymSessionRecord,
  GymSetRecord,
  PausePeriodRecord,
  SettingsRecord,
  TrainingPlanRecord,
  WeightEntryRecord,
} from '../../core/model';

/**
 * Backup and restore.
 *
 * Export writes stored facts only; everything the app shows about states,
 * trends and streaks is derived from them. Import validates the whole file
 * first and then replaces the profile in a single transaction, so a rejected
 * or failing restore leaves the existing profile exactly as it was.
 *
 * A file of the app before WP4 is refused by the validation and never
 * reaches the transaction (D214).
 */

const settingsStore = createRepository<SettingsRecord>(STORES.settings);
const snapshotStore = createRepository<ConfigSnapshotRecord>(STORES.configSnapshots);
const exerciseStore = createRepository<ExerciseRecord>(STORES.exercises);
const gymPlanStore = createRepository<TrainingPlanRecord>(STORES.gymPlans);
const gymSessionStore = createRepository<GymSessionRecord>(STORES.gymSessions);
const gymSetStore = createRepository<GymSetRecord>(STORES.gymSets);
const weightStore = createRepository<WeightEntryRecord>(STORES.weightEntries);
const pauseStore = createRepository<PausePeriodRecord>(STORES.pausePeriods);

/**
 * Orders records by id, by code unit — never by `localeCompare`, whose
 * order belongs to the device's language: two exports of one profile are
 * the same bytes on every device.
 */
const byId = <T extends { id: string }>(records: T[]): T[] =>
  [...records].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export async function collectBackupData(): Promise<BackupData> {
  const [settings, configSnapshots, exercises, gymPlans, gymSessions, gymSets, weightEntries, pausePeriods] =
    await Promise.all([
      settingsStore.getAll(),
      snapshotStore.getAll(),
      exerciseStore.getAll(),
      gymPlanStore.getAll(),
      gymSessionStore.getAll(),
      gymSetStore.getAll(),
      weightStore.getAll(),
      pauseStore.getAll(),
    ]);

  // Sorted so two exports of the same profile are byte-identical, which makes
  // "export, import, export again" comparable rather than merely equivalent.
  return {
    settings: settings[0] ?? null,
    configSnapshots: byId(configSnapshots),
    exercises: byId(exercises),
    gymPlans: byId(gymPlans),
    gymSessions: byId(gymSessions),
    gymSets: byId(gymSets),
    weightEntries: byId(weightEntries),
    pausePeriods: byId(pausePeriods),
  };
}

/** The settings as they stand once a backup made at `at` exists (D246). */
const savedAt = (settings: SettingsRecord, at: string): SettingsRecord => ({ ...settings, lastBackupAt: at, updatedAt: at });

/**
 * The backup as a file. **It says when it was made, in its settings too**
 * (`lastBackupAt`, D246): the one fact of the file that is not read from
 * storage — it becomes stored when the file has been handed over
 * (`recordBackup`), and then the device holds exactly what the file holds.
 */
export async function exportBackup(): Promise<BackupFile> {
  const exportedAt = nowIso();
  const data = await collectBackupData();
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    app: { name: 'Momentum', version: APP_VERSION },
    data: { ...data, settings: data.settings ? savedAt(data.settings, exportedAt) : null },
  };
}

export interface ExportedFile {
  fileName: string;
  contents: string;
  summary: { sessions: number; sets: number };
  /** The moment the file states for itself — what `recordBackup` takes. */
  exportedAt: string;
}

export async function exportBackupFile(): Promise<ExportedFile> {
  const backup = await exportBackup();
  return {
    fileName: backupFileName(today()),
    contents: `${JSON.stringify(backup, null, 2)}\n`,
    summary: { sessions: backup.data.gymSessions.length, sets: backup.data.gymSets.length },
    exportedAt: backup.exportedAt,
  };
}

/**
 * Records that a backup made at `exportedAt` was handed to the browser
 * («Zuletzt gesichert am …», question 37, D246) — the settings as the file
 * holds them. Called after the hand-over, so a file that could not be made
 * or handed over records nothing. A device without settings has nothing to
 * say, and an older moment never replaces a later one.
 */
export async function recordBackup(exportedAt: string): Promise<void> {
  const current = (await settingsStore.getAll())[0];
  if (!current) return;
  if (current.lastBackupAt !== undefined && Date.parse(current.lastBackupAt) >= Date.parse(exportedAt)) return;
  await settingsStore.put(savedAt(current, exportedAt));
}

/** Checks a file without touching storage, so the user can be asked first. */
export function inspectBackup(text: string): ValidationResult {
  return parseBackup(text);
}

/**
 * Replaces the whole profile with the backup's contents.
 *
 * Replacement, not merge: merging two histories would produce a profile
 * that never existed. The caller confirms with the user first.
 */
export async function importBackup(
  text: string,
): Promise<{ ok: true; summary: BackupSummary } | { ok: false; problem: BackupProblem; details: string[] }> {
  const result = inspectBackup(text);
  if (!result.ok) return { ok: false, problem: result.problem, details: result.details };

  const { data } = result.backup;
  const contents: Record<StoreName, unknown[]> = {
    [STORES.settings]: data.settings ? [{ ...data.settings, id: 'settings' }] : [],
    [STORES.configSnapshots]: data.configSnapshots,
    [STORES.exercises]: data.exercises,
    [STORES.gymPlans]: data.gymPlans,
    [STORES.gymSessions]: data.gymSessions,
    [STORES.gymSets]: data.gymSets,
    [STORES.weightEntries]: data.weightEntries,
    [STORES.pausePeriods]: data.pausePeriods,
  };

  // One transaction: either the profile is fully replaced or nothing changed.
  await replaceAllStores(contents);
  return { ok: true, summary: result.summary };
}

/**
 * Deletes everything this app holds on the device (block 5, contract §15):
 * every store emptied in one transaction, so the device is either as it was
 * or as it is before the introduction — the app then starts with it again.
 *
 * It empties the stores of this app's own database and nothing else: the
 * database of the app before WP4 is never touched (D214), and the switch of
 * the measuring display is no data (D181).
 *
 * **The language stays**: the introduction that follows has no place to
 * choose one, and it must be readable to whoever just deleted. What is left
 * is the record of a device before its introduction, in that language —
 * nothing chosen, nothing set up.
 */
export async function deleteAllData(): Promise<void> {
  const language = (await settingsStore.get('settings'))?.language;
  await replaceAllStores(language ? { [STORES.settings]: [dayOneSettings({ language })] } : {});
}
