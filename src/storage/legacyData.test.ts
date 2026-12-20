import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../core/clock';
import { closeDatabase, deleteDatabase } from './db';
import {
  LEGACY_DB_NAME,
  LEGACY_PREVIEW_DB_NAME,
  LegacyDataError,
  exportLegacyData,
  findLegacyData,
} from './legacyData';
import { exportBackupFile } from './services/backupService';
import { logWorkout, setUpDevice, freezeAt } from './services/fixtures/device';

/**
 * «Daten der früheren Version sichern» (WP4 block 1b, D214).
 *
 * The database of the app before WP4 is found without being opened, read
 * without being changed, and written out as the file the old build wrote:
 * its envelope, its nineteen collections in its order, every row as it is
 * stored. And on a device without old data nothing of the kind is created.
 *
 * The old device here is a real one: `live-profile.json` is an export of
 * the app as it was live before WP4, with every store in it. Its rows are
 * put into a database built the way that app built it — the stores of its
 * schema 5 — so what is read back is what that app would have exported.
 */

const LIVE = JSON.parse(
  readFileSync(new URL('../../.github/fixtures/wp3-update/live-profile.json', import.meta.url), 'utf8'),
) as { exportedAt: string; data: Record<string, unknown> };

const OLD_STORES = [
  'settings', 'domains', 'questions', 'answers', 'sportsSessions', 'configSnapshots', 'rankEvents', 'profile',
  'exercises', 'gymPlans', 'gymSessions', 'gymSets', 'runs', 'foodEntries', 'foodDays', 'weightEntries', 'restDays',
  'pausePeriods', 'tombstones',
];

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** An old database: the given stores at the given version, filled from the live profile. */
async function oldDevice(name: string, version = 5, stores = OLD_STORES): Promise<void> {
  const open = indexedDB.open(name, version);
  open.onupgradeneeded = () => {
    for (const store of stores) open.result.createObjectStore(store, { keyPath: 'id' });
  };
  const db = await request(open);
  const tx = db.transaction(stores, 'readwrite');
  for (const store of stores) {
    const rows = LIVE.data[store];
    const records = Array.isArray(rows) ? rows : rows ? [rows] : [];
    // Written in reverse, so the export has to do the sorting itself.
    for (const record of [...records].reverse()) tx.objectStore(store).put(record);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

/** Every row of every store, and the version: what "unchanged" is measured by. */
async function dump(name: string): Promise<string> {
  const db = await request(indexedDB.open(name));
  const stores = [...db.objectStoreNames].sort();
  const out: Record<string, unknown> = { version: db.version };
  if (stores.length > 0) {
    const tx = db.transaction(stores, 'readonly');
    for (const store of stores) out[store] = await request(tx.objectStore(store).getAll());
  }
  db.close();
  return JSON.stringify(out);
}

const names = async () => (await indexedDB.databases()).map((database) => database.name);

async function forget(name: string): Promise<void> {
  await request(indexedDB.deleteDatabase(name) as unknown as IDBRequest<undefined>);
}

beforeEach(async () => {
  await deleteDatabase();
  await forget(LEGACY_DB_NAME);
  await forget(LEGACY_PREVIEW_DB_NAME);
  setClock({ now: () => new Date(LIVE.exportedAt) });
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
  await forget(LEGACY_DB_NAME);
  await forget(LEGACY_PREVIEW_DB_NAME);
});

describe('a device without data of the app before WP4', () => {
  it('has nothing to offer, and finding that out creates nothing', async () => {
    expect(await findLegacyData(LEGACY_DB_NAME)).toBe('none');
    expect(await names()).not.toContain(LEGACY_DB_NAME);
  });

  it('refuses the export without creating the old database', async () => {
    await expect(exportLegacyData(LEGACY_DB_NAME)).rejects.toBeInstanceOf(LegacyDataError);
    await expect(exportLegacyData(LEGACY_DB_NAME)).rejects.toMatchObject({ state: 'none' });
    expect(await names()).not.toContain(LEGACY_DB_NAME);
  });

  it('stays so through the whole life of the new app: setup, a workout, a backup', async () => {
    freezeAt('2026-12-09');
    await setUpDevice(3);
    await logWorkout('2026-12-09', [['ex_bench_press', 60, 8]]);
    await exportBackupFile();
    expect(await findLegacyData(LEGACY_DB_NAME)).toBe('none');
    expect(await names()).toEqual([import.meta.env.VITE_MOMENTUM_DB ?? 'momentum-gym']);
  });
});

describe('a device that still holds the data of the app before WP4', () => {
  beforeEach(async () => {
    await oldDevice(LEGACY_DB_NAME);
  });

  it('is found without being opened', async () => {
    expect(await findLegacyData(LEGACY_DB_NAME)).toBe('readable');
    // The preview's old database is another one, and is not there.
    expect(await findLegacyData(LEGACY_PREVIEW_DB_NAME)).toBe('none');
  });

  it('writes the file the old build wrote: format 3, schema 5, its version, its collections in its order', async () => {
    const file = await exportLegacyData(LEGACY_DB_NAME);
    const parsed = JSON.parse(file.contents) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual(['format', 'formatVersion', 'schemaVersion', 'exportedAt', 'app', 'data']);
    expect(parsed).toMatchObject({
      format: 'momentum-backup',
      formatVersion: 3,
      schemaVersion: 5,
      exportedAt: LIVE.exportedAt,
      app: { name: 'Momentum', version: '0.1.0' },
    });
    expect(Object.keys(parsed.data as object)).toEqual(OLD_STORES);
    expect(file.fileName).toBe('momentum-backup-fruehere-version-2026-11-18.json');
  });

  it('is byte for byte the old build\'s own export of that device, at the same clock', async () => {
    const file = await exportLegacyData(LEGACY_DB_NAME);
    // The old build wrote `JSON.stringify(backup, null, 2)` and a line break.
    expect(file.contents).toBe(`${JSON.stringify(LIVE, null, 2)}\n`);
  });

  it('leaves the old database exactly as it was: every row, and its version', async () => {
    const before = await dump(LEGACY_DB_NAME);
    await exportLegacyData(LEGACY_DB_NAME);
    await exportLegacyData(LEGACY_DB_NAME);
    expect(await dump(LEGACY_DB_NAME)).toBe(before);
    expect((await indexedDB.databases()).find((database) => database.name === LEGACY_DB_NAME)?.version).toBe(5);
  });

  it('is not touched by the new app living beside it', async () => {
    const before = await dump(LEGACY_DB_NAME);
    freezeAt('2026-12-09');
    await setUpDevice(4, 'lb');
    await logWorkout('2026-12-09', [['ex_bench_press', 60, 8]]);
    await deleteDatabase();
    expect(await dump(LEGACY_DB_NAME)).toBe(before);
  });

  it('gives the new app nothing: its own backup holds none of the old rows', async () => {
    freezeAt('2026-12-09');
    await setUpDevice(3);
    const backup = JSON.parse((await exportBackupFile()).contents) as { data: Record<string, unknown[]> };
    expect(backup.data.gymSessions).toEqual([]);
    expect(backup.data.gymSets).toEqual([]);
    expect(Object.keys(backup.data)).not.toContain('answers');
  });
});

describe('an old database this build cannot read', () => {
  it('at an older schema is said to be unreadable, and is left as it is', async () => {
    await oldDevice(LEGACY_DB_NAME, 3, OLD_STORES.slice(0, 7));
    const before = await dump(LEGACY_DB_NAME);
    expect(await findLegacyData(LEGACY_DB_NAME)).toBe('unreadable');
    await expect(exportLegacyData(LEGACY_DB_NAME)).rejects.toMatchObject({ state: 'unreadable' });
    expect(await dump(LEGACY_DB_NAME)).toBe(before);
  });

  it('in a browser that cannot list its databases is not looked for at all', async () => {
    await oldDevice(LEGACY_DB_NAME);
    const real = indexedDB.databases;
    (indexedDB as unknown as { databases?: unknown }).databases = undefined;
    try {
      expect(await findLegacyData(LEGACY_DB_NAME)).toBe('unknown');
      await expect(exportLegacyData(LEGACY_DB_NAME)).rejects.toMatchObject({ state: 'unknown' });
    } finally {
      (indexedDB as unknown as { databases: unknown }).databases = real;
    }
  });
});

describe('the preview', () => {
  it('reads the preview of before WP4 and never the live app\'s database', async () => {
    await oldDevice(LEGACY_PREVIEW_DB_NAME);
    expect(await findLegacyData(LEGACY_PREVIEW_DB_NAME)).toBe('readable');
    expect(await findLegacyData(LEGACY_DB_NAME)).toBe('none');
    const file = await exportLegacyData(LEGACY_PREVIEW_DB_NAME);
    expect(file.contents).toBe(`${JSON.stringify(LIVE, null, 2)}\n`);
    expect(await names()).not.toContain(LEGACY_DB_NAME);
  });
});
