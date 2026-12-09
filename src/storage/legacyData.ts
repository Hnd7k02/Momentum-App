import { nowIso, today } from '../core/clock';

/**
 * The data of the app before WP4, kept and never taken over (D214).
 *
 * Until WP4 Momentum kept everything — Mind, Laufen, the rank, Gym — in one
 * database, `momentum`. The Gym app starts fresh in a database of its own
 * and **never changes the old one**: it does not upgrade it, does not write
 * to it, does not delete it, and does not create it on a device that never
 * had it. This module is the only code that touches it, and it does two
 * things:
 *
 * - `findLegacyData()` asks the browser which databases exist, without
 *   opening one. An `indexedDB.open('momentum')` on a device without old
 *   data would create an empty database at version 1, and a build from
 *   before WP4 brought back later would break on it.
 * - `exportLegacyData()` reads the old database once, when the user asks,
 *   and writes **the file the old build would have written**: its format 3,
 *   its schema 5, its app version, its nineteen collections in its order,
 *   every row as it is stored. Nothing is interpreted, so this file needs
 *   no model of Mind, Laufen or the rank — only their store names. The file
 *   is a keepsake for the build that understands it; no build of the Gym
 *   app reads it (`core/backup/format.ts` refuses it).
 *
 * What the old build would still have written on its next load — a
 * promotion, an era — is not in the file: the database is exported as it
 * lies.
 */

/** The database of the live app before WP4, and the one of its preview. */
export const LEGACY_DB_NAME = 'momentum';
export const LEGACY_PREVIEW_DB_NAME = 'momentum-preview';

/** The one schema version the exporter reads: the last one the old app had. */
const LEGACY_SCHEMA_VERSION = 5;
const LEGACY_FORMAT_VERSION = 3;
const LEGACY_APP_VERSION = '0.1.0';

/**
 * The collections of a format 3 backup, in the order the old build wrote
 * them (`collectBackupData` at D204). Each is a store of the same name;
 * `settings` and `profile` hold one record and are written as that record
 * or `null`.
 */
const LEGACY_COLLECTIONS = [
  'settings',
  'domains',
  'questions',
  'answers',
  'sportsSessions',
  'configSnapshots',
  'rankEvents',
  'profile',
  'exercises',
  'gymPlans',
  'gymSessions',
  'gymSets',
  'runs',
  'foodEntries',
  'foodDays',
  'weightEntries',
  'restDays',
  'pausePeriods',
  'tombstones',
] as const;

const SINGLETONS: readonly string[] = ['settings', 'profile'];

/**
 * What stands on this device from the app before WP4.
 *
 * - `none` — no old database: nothing to keep, and no row is shown.
 * - `readable` — the old database at its last schema.
 * - `unreadable` — an old database at another schema: a build older than
 *   the last one left it. It is kept as it is; this build cannot write its
 *   file, and says so.
 * - `unknown` — the browser cannot list its databases. Nothing is opened to
 *   find out, so nothing is offered.
 */
export type LegacyDataState = 'none' | 'readable' | 'unreadable' | 'unknown';

/** The name of the old database a build looks for: the preview never looks for the live app's, nor the live app for the preview's. */
export function legacyDatabaseName(preview: boolean): string {
  return preview ? LEGACY_PREVIEW_DB_NAME : LEGACY_DB_NAME;
}

export async function findLegacyData(name: string): Promise<LegacyDataState> {
  let listed: IDBDatabaseInfo[];
  try {
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return 'unknown';
    listed = await indexedDB.databases();
  } catch {
    return 'unknown';
  }
  const found = listed.find((database) => database.name === name);
  if (!found) return 'none';
  return found.version === LEGACY_SCHEMA_VERSION ? 'readable' : 'unreadable';
}

/** Thrown when the old database is not there, or not at the schema this build reads. */
export class LegacyDataError extends Error {
  constructor(readonly state: Exclude<LegacyDataState, 'readable'>) {
    super(`The earlier version's data cannot be exported: ${state}`);
    this.name = 'LegacyDataError';
  }
}

/**
 * Opens the old database as it is: no version is named, so nothing is
 * upgraded. Should it not exist after all — deleted since it was listed —
 * the open would create it; that upgrade is aborted, which leaves no
 * database behind.
 */
function openLegacy(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onupgradeneeded = () => {
      request.transaction?.abort();
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new LegacyDataError('none'));
    request.onblocked = () => reject(new LegacyDataError('unknown'));
  });
}

function readAll(db: IDBDatabase): Promise<Record<string, unknown[]>> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([...LEGACY_COLLECTIONS], 'readonly');
    const rows: Record<string, unknown[]> = {};
    for (const store of LEGACY_COLLECTIONS) {
      const request = tx.objectStore(store).getAll();
      request.onsuccess = () => {
        rows[store] = request.result as unknown[];
      };
    }
    tx.oncomplete = () => resolve(rows);
    tx.onerror = () => reject(tx.error ?? new Error('Reading the earlier data failed'));
    tx.onabort = () => reject(tx.error ?? new Error('Reading the earlier data was aborted'));
  });
}

export interface LegacyExport {
  fileName: string;
  contents: string;
}

/**
 * The old database as the file the old build wrote: the same envelope, the
 * same order of collections, each sorted by id as it sorted them, and the
 * same two-space JSON with a final line break. Read-only, and the
 * connection is closed before the file is returned.
 */
export async function exportLegacyData(name: string): Promise<LegacyExport> {
  const state = await findLegacyData(name);
  if (state !== 'readable') throw new LegacyDataError(state);
  const db = await openLegacy(name);
  try {
    if (db.version !== LEGACY_SCHEMA_VERSION || LEGACY_COLLECTIONS.some((store) => !db.objectStoreNames.contains(store))) {
      throw new LegacyDataError('unreadable');
    }
    const rows = await readAll(db);
    // The old build sorted with `localeCompare`; on the same device that is the same order.
    const byId = (records: unknown[]) =>
      [...(records as { id: string }[])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const data: Record<string, unknown> = {};
    for (const collection of LEGACY_COLLECTIONS) {
      const records = rows[collection] ?? [];
      data[collection] = SINGLETONS.includes(collection) ? (records[0] ?? null) : byId(records);
    }
    const file = {
      format: 'momentum-backup',
      formatVersion: LEGACY_FORMAT_VERSION,
      schemaVersion: LEGACY_SCHEMA_VERSION,
      exportedAt: nowIso(),
      app: { name: 'Momentum', version: LEGACY_APP_VERSION },
      data,
    };
    return {
      fileName: `momentum-backup-fruehere-version-${today()}.json`,
      contents: `${JSON.stringify(file, null, 2)}\n`,
    };
  } finally {
    db.close();
  }
}
