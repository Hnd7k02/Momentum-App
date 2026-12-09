import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setClock } from '../core/clock';
import { closeDatabase, deleteDatabase, runTransaction } from './db';
import { changeVersion, committedWrites, flushChanges, holdChanges, subscribeToChanges } from './changes';
import { loadConfiguration } from './services/configurationService';
import {
  ensureExerciseCatalogue,
  existingSessionForDay,
  lastTrainedBefore,
  latestGymSession,
  loadGymHistory,
  loadGymRange,
  loadRunningWorkout,
  loadSession,
} from './services/gymService';
import { loadPauses } from './services/pauseService';
import { listTrainingPlans, planSlots } from './services/trainingPlanService';
import { loadTrainingWeek } from './services/trainingWeekService';
import { addDays, type DateKey } from '../core/dates';
import { freezeAt, logWorkout, setUpDevice } from './services/fixtures/device';

/**
 * The store's change signal (WP3, B2).
 *
 * Screens that read the whole store reload when it moves, so two things must
 * hold: it moves after a committed write and only then, once per burst; and
 * the loads those screens run do not keep it moving. The second is what
 * keeps a reload from causing the next one.
 */

afterEach(async () => {
  setClock(null);
  flushChanges();
  await closeDatabase();
});

describe('the change signal', () => {
  it('moves once per burst of committed writes, and not for reads', async () => {
    await deleteDatabase();
    flushChanges();
    const heard: number[] = [];
    const stop = subscribeToChanges(() => heard.push(changeVersion()));
    const before = changeVersion();

    await runTransaction(['settings'], 'readonly', (tx) => tx.objectStore('settings').count());
    flushChanges();
    expect(heard).toHaveLength(0);

    for (const id of ['a', 'b', 'c']) {
      await runTransaction(['gymSets'], 'readwrite', (tx) =>
        tx.objectStore('gymSets').put({ id, date: '2026-10-14', sessionId: 's', exerciseId: 'e' }),
      );
    }
    flushChanges();
    // One notification for the three writes; the version is the committed
    // count, so it has moved past every one of them.
    expect(heard).toHaveLength(1);
    expect(heard[0]).toBeGreaterThanOrEqual(before + 3);
    stop();
  });

  it('does not move for a write that was rolled back', async () => {
    await deleteDatabase();
    const writes = committedWrites();
    await expect(
      runTransaction(['gymSets'], 'readwrite', () => {
        throw new Error('refused');
      }),
    ).rejects.toThrow('refused');
    expect(committedWrites()).toBe(writes);
  });

  it('waits for the burst to settle before telling anyone', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      await deleteDatabase();
      const heard: number[] = [];
      const stop = subscribeToChanges(() => heard.push(changeVersion()));
      await runTransaction(['gymSets'], 'readwrite', (tx) =>
        tx.objectStore('gymSets').put({ id: 'x', date: '2026-10-14', sessionId: 's', exerciseId: 'e' }),
      );
      expect(heard).toHaveLength(0);
      vi.advanceTimersByTime(100);
      expect(heard).toHaveLength(1);
      stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('is held while a workout is open and published once, at once, on release', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      await deleteDatabase();
      flushChanges();
      const heard: number[] = [];
      const stop = subscribeToChanges(() => heard.push(changeVersion()));
      const release = holdChanges();
      const nested = holdChanges();
      for (const id of ['s1', 's2', 's3']) {
        await runTransaction(['gymSets'], 'readwrite', (tx) =>
          tx.objectStore('gymSets').put({ id, date: '2026-10-14', sessionId: 's', exerciseId: 'e' }),
        );
        vi.advanceTimersByTime(1000);
      }
      flushChanges();
      expect(heard).toHaveLength(0);
      nested();
      expect(heard).toHaveLength(0);
      release();
      // Synchronous: the screen the workout closes onto already reads it.
      expect(heard).toEqual([committedWrites()]);
      release();
      vi.advanceTimersByTime(1000);
      expect(heard).toHaveLength(1);
      stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('releases with nothing written without telling anyone', () => {
    flushChanges();
    const heard: number[] = [];
    const stop = subscribeToChanges(() => heard.push(changeVersion()));
    holdChanges()();
    expect(heard).toHaveLength(0);
    stop();
  });
});

describe('loadsDoNotWrite', () => {
  /*
   * Every loader a screen runs — Home, Muskelgruppen and a group's sheet,
   * Pläne, Erfolge, the settings, the workout. The first round may write —
   * the settings record, the seeded catalogue — the second must not, or a
   * reload would publish a change and start the next one.
   */
  async function everySubscribedLoad(date: DateKey) {
    await loadConfiguration();
    await ensureExerciseCatalogue();
    // Home, and Muskelgruppen at both of its ranges.
    await loadTrainingWeek(date);
    await existingSessionForDay(date);
    await loadRunningWorkout(date);
    await latestGymSession();
    for (const days of [30, 90]) {
      await loadGymHistory(addDays(date, -(days - 1)), date);
      await loadGymRange(addDays(date, -(days - 1)), date);
      await lastTrainedBefore(addDays(date, -(days - 1)));
    }
    // Pläne and the settings.
    await listTrainingPlans();
    await planSlots();
    await loadPauses(date);
    // The workout of the day, read as its screen reads it.
    const session = await existingSessionForDay(date);
    if (session) await loadSession(session.id, date);
  }

  const FIRST = '2026-11-02';
  const LAST = '2026-11-20';

  async function trainedDevice() {
    await deleteDatabase();
    freezeAt(FIRST);
    await setUpDevice(3);
    for (const [offset, kg] of [[0, 60], [2, 62.5], [7, 62.5], [9, 65], [14, 65], [18, 67.5]] as const) {
      await logWorkout(addDays(FIRST, offset), [
        ['ex_bench_press', kg, 8],
        ['ex_bench_press', kg, 7],
        ['ex_squat', kg + 20, 5],
      ]);
    }
    freezeAt(LAST);
  }

  it('settles after one round on a device with workouts', async () => {
    await trainedDevice();
    await everySubscribedLoad(LAST);
    const settled = committedWrites();
    await everySubscribedLoad(LAST);
    expect(committedWrites()).toBe(settled);
  });

  it('writes nothing at all once the device is set up: not even in the first round', async () => {
    await trainedDevice();
    const before = committedWrites();
    await everySubscribedLoad(LAST);
    expect(committedWrites()).toBe(before);
  });

  it('settles when the day has turned', async () => {
    await trainedDevice();
    await everySubscribedLoad(LAST);
    const next = addDays(LAST, 1);
    freezeAt(next);
    const settled = committedWrites();
    await everySubscribedLoad(next);
    expect(committedWrites()).toBe(settled);
  });
});
