import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FIRST_GYM_FORMAT_VERSION } from '../../core/backup/format';
import { setClock } from '../../core/clock';
import { canonicalJson } from '../../testing/canonical';
import { de } from '../../i18n/de';
import { closeDatabase, deleteDatabase } from '../db';
import { LEGACY_DB_NAME } from '../legacyData';
import { collectBackupData, importBackup, inspectBackup } from './backupService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';

/**
 * A backup of the app before WP4 is refused, and nothing changes (D214).
 *
 * The Gym app starts fresh. A file in format 1, 2 or 3 holds Mind, Laufen
 * and the rank, and Gym days of two older metrics; none of it is taken
 * over, not even the part that looks like Gym. The file stays valid for the
 * build that wrote it. Until WP4 the rule was the opposite — "an older file
 * always imports" — and the three files below are the ones that rule was
 * held with.
 */

const fixture = (path: string): string =>
  readFileSync(new URL(`../../../.github/fixtures/${path}`, import.meta.url), 'utf8');

const OLD_FILES = [
  ['format 1, the first release (synthetic)', 'rc2-synthetic.json', 1],
  ['format 1, the first release (a real export)', 'rc2-export.json', 1],
  ['format 3, a full device of the app as it was live before WP4', 'wp3-update/live-profile.json', 3],
] as const;

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-12-09');
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('a backup of the app before WP4', () => {
  it.each(OLD_FILES)('%s is refused as what it is', (_name, path, formatVersion) => {
    const text = fixture(path);
    expect((JSON.parse(text) as { formatVersion: number }).formatVersion).toBe(formatVersion);
    const result = inspectBackup(text);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problem).toBe('olderFormat');
  });

  it.each(OLD_FILES)('%s changes nothing on a device with workouts', async (_name, path) => {
    await setUpDevice(3);
    await logWorkout('2026-12-09', [['ex_bench_press', 60, 8]]);
    const before = canonicalJson(await collectBackupData());
    const result = await importBackup(fixture(path));
    expect(result).toMatchObject({ ok: false, problem: 'olderFormat' });
    expect(canonicalJson(await collectBackupData())).toBe(before);
  });

  it('changes nothing on a fresh device either, and creates no old database', async () => {
    const before = canonicalJson(await collectBackupData());
    await importBackup(fixture('wp3-update/live-profile.json'));
    expect(canonicalJson(await collectBackupData())).toBe(before);
    expect((await indexedDB.databases()).map((database) => database.name)).not.toContain(LEGACY_DB_NAME);
  });

  it('is refused whatever it holds: an empty old file, and one that only looks like Gym', () => {
    for (const formatVersion of [1, 2, 3]) {
      expect(FIRST_GYM_FORMAT_VERSION).toBeGreaterThan(formatVersion);
      const result = inspectBackup(
        JSON.stringify({ format: 'momentum-backup', formatVersion, schemaVersion: 5, data: { gymSessions: [], gymSets: [] } }),
      );
      expect(result).toMatchObject({ ok: false, problem: 'olderFormat' });
    }
  });

  it('is told to the user in the one sentence of the decision', () => {
    expect(de['backup.failedOlder']).toBe(
      'Dieses Backup stammt aus der früheren Version von Momentum. Die neue App kann es nicht übernehmen.',
    );
  });
});
