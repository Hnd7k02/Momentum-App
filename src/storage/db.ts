import { noteCommittedWrite } from './changes';
import { SCHEMA_VERSION } from '../core/model';

/**
 * The only module in Momentum that talks to the app's IndexedDB database.
 *
 * Everything above it — repositories, services, React — sees typed
 * functions and never an `IDBRequest`. (`legacyData.ts` reads the database
 * of the app before WP4, and only reads it.)
 */

/**
 * The database a build opens: `momentum-gym`, unless the build names
 * another (WP4 block 1b, D214).
 *
 * **Never `momentum`.** That is the database of the app before WP4, with
 * Mind, Laufen and the rank in it. The Gym app starts fresh in a database
 * of its own and leaves the old one exactly as it was — so it must never
 * open it with a version, which would upgrade it, and never create it on a
 * device that has none. The fallback for a missing or malformed name is
 * therefore `momentum-gym` too, and a requested `momentum` is refused like
 * any other name that is not this app's.
 *
 * Pages served from one origin share their databases in a browser, and the
 * preview (`…/Momentum-preview/`) is published under the same origin as the
 * live app. A preview build is therefore given a name of its own at build
 * time (`VITE_MOMENTUM_DB=momentum-gym-preview-1b`), one per block that
 * changes what the database carries from its first day (`docs/wp4/plan.md`,
 * «Die Datenbanken der Vorschau»). Nothing is copied between two databases:
 * each starts empty, and data reaches it through a backup, as onto any new
 * device.
 */
export const DEFAULT_DB_NAME = 'momentum-gym';

export function databaseName(requested: unknown): string {
  return typeof requested === 'string' && /^momentum-gym(-[a-z0-9]+)*$/.test(requested) ? requested : DEFAULT_DB_NAME;
}

export const DB_NAME = databaseName(import.meta.env.VITE_MOMENTUM_DB);
export const DB_VERSION = SCHEMA_VERSION;

export const STORES = {
  settings: 'settings',
  configSnapshots: 'configSnapshots',
  exercises: 'exercises',
  gymPlans: 'gymPlans',
  gymSessions: 'gymSessions',
  gymSets: 'gymSets',
  weightEntries: 'weightEntries',
  pausePeriods: 'pausePeriods',

  foods:'foods', foodEntries:'foodEntries',foodGoals:'foodGoals',prAttempts:'prAttempts',prPin:'prPin',
  reviews: 'reviews',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

export const ALL_STORES: StoreName[] = Object.values(STORES);

/**
 * The schema as it began: version 6 is the first version of this database.
 * Versions 7 and 8 only add stores to it (`openDatabase`).
 *
 * A later change goes in as a numbered migration after them. Two rules for
 * the first that rewrites a record, learned on the database before this one: a migration never
 * deletes a record, and two migrations that rewrite the same store declare
 * their per-record rewrites and let one pass apply them in version order —
 * two cursors over one store in one upgrade transaction would both read
 * the record as it was before either wrote, and the later write would win
 * with a stale value.
 */
function createSchema(db: IDBDatabase): void {
  db.createObjectStore(STORES.settings, { keyPath: 'id' });

  const snapshots = db.createObjectStore(STORES.configSnapshots, { keyPath: 'id' });
  snapshots.createIndex('by_effective_from', 'effectiveFrom', { unique: false });

  db.createObjectStore(STORES.exercises, { keyPath: 'id' });
  db.createObjectStore(STORES.gymPlans, { keyPath: 'id' });

  const gymSessions = db.createObjectStore(STORES.gymSessions, { keyPath: 'id' });
  gymSessions.createIndex('by_date', 'date', { unique: false });
  gymSessions.createIndex('by_week', 'weekKey', { unique: false });

  const gymSets = db.createObjectStore(STORES.gymSets, { keyPath: 'id' });
  gymSets.createIndex('by_session', 'sessionId', { unique: false });
  gymSets.createIndex('by_exercise', 'exerciseId', { unique: false });
  gymSets.createIndex('by_date', 'date', { unique: false });

  const weights = db.createObjectStore(STORES.weightEntries, { keyPath: 'id' });
  weights.createIndex('by_date', 'date', { unique: false });

  const pauses = db.createObjectStore(STORES.pausePeriods, { keyPath: 'id' });
  pauses.createIndex('by_from', 'from', { unique: false });
}

/**
 * Why storage failed, in terms the interface can act on.
 *
 * - `unavailable` — no IndexedDB at all (private mode in some browsers).
 * - `blocked`     — another tab holds an older version open.
 * - `newerData`   — the database on disk is newer than this build understands,
 *                   which happens when an older tab is opened after an update.
 * - `failed`      — everything else, including a migration that threw.
 */
export type StorageFailure = 'unavailable' | 'blocked' | 'newerData' | 'failed';

export class StorageError extends Error {
  constructor(
    readonly reason: StorageFailure,
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

export function isStorageAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    // Accessing the global itself can throw where site data is blocked.
    return false;
  }
}

export function toPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;
/** What `dbPromise` resolved to: the connection in use. */
let connection: IDBDatabase | null = null;

/** The next access opens the database again. A newer connection stays. */
function forget(db: IDBDatabase): void {
  if (connection !== db) return;
  connection = null;
  dbPromise = null;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  if (!isStorageAvailable()) {
    dbPromise = null;
    return Promise.reject(
      new StorageError('unavailable', 'This browser will not let Momentum store data'),
    );
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    let blocked=false;
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction;
      if (!tx) throw new Error('Upgrade transaction missing');
      try {
        // The database begins at this version: anything else is not ours.
        if (event.oldVersion === 0) createSchema(db);
        else if (event.oldVersion !== 6 && event.oldVersion !== 7) throw new Error('Unexpected version');
        if (event.oldVersion < 7) {
          db.createObjectStore(STORES.foods,{keyPath:'id'});
        db.createObjectStore(STORES.foodGoals,{keyPath:'id'});
        db.createObjectStore(STORES.foodEntries,{keyPath:'id'}).createIndex('by_date','date');
        db.createObjectStore(STORES.prAttempts,{keyPath:'id'}).createIndex('by_exercise','exerciseId');
          db.createObjectStore(STORES.prPin,{keyPath:'id'});
        }
        db.createObjectStore(STORES.reviews, { keyPath: 'id' });
      } catch (error) {
        // Abort rather than leave a half-migrated database behind; the open
        // then fails and the interface can offer a way out.
        tx.abort();
        reject(new StorageError('failed', 'Momentum could not update its stored data', error));
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      if(blocked) return db.close();
      // Another tab upgraded the schema: drop this handle rather than serve
      // stale structure.
      db.onversionchange = () => {
        db.close();
        forget(db);
      };
      // The browser took the connection away: see `runTransaction`.
      db.onclose = () => forget(db);
      connection = db;
      resolve(db);
    };

    request.onerror = () => {
      const error = request.error;
      // A database newer than this build is the update case: an old tab is
      // still open after a new version has run.
      const reason: StorageFailure = error?.name === 'VersionError' ? 'newerData' : 'failed';
      reject(
        new StorageError(
          reason,
          reason === 'newerData'
            ? 'This page is running an older version of Momentum than the stored data'
            : 'Momentum could not open its stored data',
          error,
        ),
      );
    };
    request.onblocked = () => { blocked=true;
      reject(
        new StorageError('blocked', 'Another open Momentum tab is holding the data'),
      ); };
  }).catch((error) => {
    dbPromise = null;
    throw error instanceof StorageError
      ? error
      : new StorageError('failed', 'Momentum could not open its stored data', error);
  });

  return dbPromise;
}

export async function closeDatabase(): Promise<void> {
  if (!dbPromise) return;
  const db = await dbPromise.catch(() => null);
  db?.close();
  dbPromise = connection = null;
}

/** Used by tests. Destroys this app's database — never the one before WP4. */
export async function deleteDatabase(): Promise<void> {
  await closeDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not delete database'));
    request.onblocked = () => resolve();
  });
}

/**
 * Replaces the contents of every store in **one** transaction.
 *
 * This is what makes an import atomic: IndexedDB rolls the whole transaction
 * back if any part of it fails, so a profile is either fully replaced or
 * left exactly as it was. Clearing and writing store by store would leave a
 * half-restored profile behind the moment one write failed.
 */
export async function replaceAllStores(
  contents: Partial<Record<StoreName, unknown[]>>,
): Promise<void> {
  await runTransaction(ALL_STORES, 'readwrite', (tx) => {
    for (const store of ALL_STORES) {
      const objectStore = tx.objectStore(store);
      objectStore.clear();
      for (const record of contents[store] ?? []) objectStore.put(record);
    }
  });
}

/**
 * Runs `body` inside one transaction and resolves only once that transaction
 * has actually committed — so a caller that awaits it knows the data is
 * durable, which matters for an import that must be atomic.
 *
 * A browser can close the connection underneath the page: an iPhone does so
 * with an app that lies in the background, and refuses every transaction on
 * the old handle from then on. An installed app has no reload button, so the
 * database is opened again here and the transaction begun once more — nothing
 * was read or written by then.
 */
export async function runTransaction<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  body: (tx: IDBTransaction) => Promise<T> | T,
): Promise<T> {
  const db = await openDatabase();
  let tx: IDBTransaction;
  try {
    tx = db.transaction(stores, mode);
  } catch {
    forget(db);
    tx = (await openDatabase()).transaction(stores, mode);
  }
  const done = transactionDone(tx);
  let result: T;
  try {
    result = await body(tx);
  } catch (error) {
    // `done` is about to reject too — aborting the transaction is what makes
    // it reject — and nothing is waiting on it any more, because the error
    // from `body` is the one worth reporting. Observe it, or it surfaces as
    // an unhandled rejection: noise in the browser, and a non-zero exit from
    // the test runner even when every test passes.
    done.catch(() => undefined);
    try {
      tx.abort();
    } catch {
      // Already finished; the original error is the interesting one.
    }
    throw error;
  }
  await done;
  // Committed: tell the screens that read the whole store (WP3, B2).
  if (mode === 'readwrite') noteCommittedWrite();
  return result;
}
