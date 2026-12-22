import 'fake-indexeddb/auto';
import { forceCloseDatabase } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../core/clock';
import {
  DB_NAME,
  DB_VERSION,
  StorageError,
  closeDatabase,
  deleteDatabase,
  isStorageAvailable,
  openDatabase,
  runTransaction,
  STORES,
  toPromise,
} from './db';
import { gymSetsRepository, settingsRepository } from './repositories';
import { logWorkout, setUpDevice } from './services/fixtures/device';

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2025-01-06');
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('when storage is not available at all', () => {
  it('reports it as such rather than throwing something opaque', async () => {
    const real = globalThis.indexedDB;
    // Some browsers refuse IndexedDB entirely in private mode.
    (globalThis as { indexedDB?: unknown }).indexedDB = undefined;
    try {
      expect(isStorageAvailable()).toBe(false);
      await expect(openDatabase()).rejects.toBeInstanceOf(StorageError);
      await expect(openDatabase()).rejects.toMatchObject({ reason: 'unavailable' });
    } finally {
      (globalThis as { indexedDB?: unknown }).indexedDB = real;
      await closeDatabase();
    }
  });

  it('surfaces the same failure through a repository', async () => {
    const real = globalThis.indexedDB;
    (globalThis as { indexedDB?: unknown }).indexedDB = undefined;
    try {
      await expect(settingsRepository.getOrCreate()).rejects.toMatchObject({
        reason: 'unavailable',
      });
    } finally {
      (globalThis as { indexedDB?: unknown }).indexedDB = real;
      await closeDatabase();
    }
  });
});

describe('when the stored data is newer than the app', () => {
  it('says so instead of failing blankly', async () => {
    // An older tab left open after an update sees exactly this.
    await closeDatabase();
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION + 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('future', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });

    await expect(openDatabase()).rejects.toMatchObject({ reason: 'newerData' });
    await closeDatabase();
  });
});

describe('reopening an existing database', () => {
  it('keeps every record across a close and reopen', async () => {
    await setUpDevice(3);
    await logWorkout('2025-01-06', [['ex_bench_press', 60, 8]]);

    await closeDatabase();

    // The path a shipped build takes on every launch: same version,
    // existing data, nothing to create.
    const db = await openDatabase();
    expect(db.version).toBe(DB_VERSION);
    expect(await gymSetsRepository.getAll()).toHaveLength(1);
    expect((await settingsRepository.get())?.firstUseDate).toBe('2025-01-06');
    expect((await settingsRepository.get())?.weeklyTarget).toBe(3);
  });
});

/*
 * An iPhone takes the connection away from an app that lies in the
 * background: the database is closed underneath the page, and every
 * transaction on that handle is refused from then on. An installed app has
 * no reload button, so a set typed after the break was refused until the app
 * was thrown out and opened again.
 */
describe('when the browser drops the connection', () => {
  // The library's own type asks for the class where it takes a connection.
  const drop = (db: IDBDatabase) => forceCloseDatabase(db as never);

  it('opens the database again and stores the next set', async () => {
    await setUpDevice(3);
    const lost = await openDatabase();
    drop(lost);
    await logWorkout('2025-01-06', [['ex_bench_press', 60, 8]]);
    expect(await gymSetsRepository.getAll()).toHaveLength(1);
    expect(await openDatabase()).not.toBe(lost);
  });

  it('does so too where nobody said that the connection is gone', async () => {
    await setUpDevice(3);
    const lost = await openDatabase();
    lost.close(); // no event reaches the page
    expect((await settingsRepository.get())?.weeklyTarget).toBe(3);
    await logWorkout('2025-01-06', [['ex_bench_press', 60, 8]]);
    expect(await gymSetsRepository.getAll()).toHaveLength(1);
  });

  it('reports a write that broke halfway, keeps nothing of it, and stores the next one', async () => {
    await setUpDevice(3);
    const write = (id: string, broken: boolean) =>
      runTransaction([STORES.gymPlans], 'readwrite', async (tx) => {
        await toPromise(tx.objectStore(STORES.gymPlans).put({ id }));
        if (!broken) return;
        drop(tx.db);
        tx.abort();
      });
    await expect(write('halfway', true)).rejects.toBeTruthy();
    await write('next', false);
    const plans = await runTransaction([STORES.gymPlans], 'readonly', (tx) =>
      toPromise(tx.objectStore(STORES.gymPlans).getAll()),
    );
    expect(plans).toEqual([{ id: 'next' }]);
  });
});

describe('when a write fails', () => {
  const stored = () =>
    runTransaction([STORES.gymPlans], 'readonly', (tx) =>
      new Promise<unknown[]>((resolve) => {
        const request = tx.objectStore(STORES.gymPlans).getAll();
        request.onsuccess = () => resolve(request.result);
      }),
    );

  it('rejects rather than reporting a success that did not happen', async () => {
    await setUpDevice(3);

    // A value that cannot be stored: the write fails inside the transaction.
    const unstorable = { id: 'broken', cycle: () => undefined } as unknown as never;
    await expect(
      runTransaction([STORES.gymPlans], 'readwrite', (tx) => {
        tx.objectStore(STORES.gymPlans).put(unstorable);
      }),
    ).rejects.toBeTruthy();

    // And nothing was left behind by the failed attempt.
    expect(await stored()).toEqual([]);
  });

  it('rolls the whole transaction back, not only the failing write', async () => {
    await setUpDevice(3);
    const good = { id: 'plan-good', name: 'Push' };

    await expect(
      runTransaction([STORES.gymPlans], 'readwrite', (tx) => {
        const store = tx.objectStore(STORES.gymPlans);
        store.put(good);
        store.put({ id: 'plan-bad', boom: () => undefined } as unknown as never);
      }),
    ).rejects.toBeTruthy();

    // The good write in the same transaction is gone too — which is what
    // makes an import all-or-nothing.
    expect(await stored()).toEqual([]);
  });
});
