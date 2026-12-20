import 'fake-indexeddb/auto';
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { closeDatabase, deleteDatabase, runTransaction } from '../db';
import { entry, loadDiary, saveGoal, changeEntries, remember } from './foodService';
import { addSet, updateSet, removeSet, restoreSet, confirmRow, repeatLastSet } from './gymService';
import { subscribeSingles, loadSingles, saveAttempt } from './singles';
import { setUpDevice, freezeAt, logWorkout } from './fixtures/device';
import { sum } from '../../core/food/nutrition';
import { setClock } from '../../core/clock';
import { exportBackup, importBackup, deleteAllData } from './backupService';
const date = '2026-12-20';
beforeEach(async () => {
  await deleteDatabase();
  freezeAt(date);
  await setUpDevice(3);
});
afterEach(async () => {
  await closeDatabase();
  setClock(null);
});
it('F3: recipe, corrected amounts, copies, undo and snapshots', async () => {
  const food = {
    id: 'p',
    source: 'own' as const,
    name: 'Yoghurt',
    version: '1',
    base: 100,
    unit: 'g' as const,
    values: { kcal: 120, protein: 9 },
  };
  const meal = {
    id: 'm',
    source: 'meal' as const,
    name: 'Morning',
    version: '1',
    yield: 4,
    unit: 'portion' as const,
    ingredients: [{ food, amount: 1000 }],
  };
  const row = entry({ date, slot: 'lunch', food: meal, amount: 1.5 });
  await remember(meal, true);
  await changeEntries([row], [], true);
  await remember({ ...meal, yield: 2 });
  const tomorrow = '2026-12-21';
  await saveGoal({ id: date, targets: { kcal: 2400 } });
  await saveGoal({ id: tomorrow, targets: { kcal: 1900 } });
  expect((await loadDiary(date)).goal?.targets.kcal).toBe(2400);
  const next = await loadDiary(tomorrow);
  expect(next.library[0]).toMatchObject({ favorite: true, last: 1.5, food: { yield: 2 } });
  expect(sum(next.yesterday, 'kcal').value).toBe(450);
  const copy = entry({ ...row, date: tomorrow });
  await changeEntries([copy]);
  await changeEntries([{ ...copy, slot: 'snacks', amount: 2 }], [copy]);
  expect(sum((await loadDiary(tomorrow)).rows, 'kcal').value).toBe(600);
  await changeEntries([copy]);
  expect((await loadDiary(tomorrow)).rows).toEqual([copy]);
  await expect(changeEntries([{ ...copy, amount: -5 }], [copy])).rejects.toThrow();
  expect((await loadDiary(tomorrow)).rows).toEqual([copy]);
  await deleteAllData();
  expect((await loadDiary(tomorrow)).library).toHaveLength(0);
});
it('D3: an explicit abort never empties the device', async () => {
  const before = await exportBackup();
  await expect(
    runTransaction(['settings'], 'readwrite', (tx) => {
      tx.objectStore('settings').clear();
      tx.abort();
    }),
  ).rejects.toThrow();
  expect(await exportBackup()).toEqual(before);
});
it('one event per committed PR, none from a repeat, correction, restore or import', async () => {
  const exerciseId = 'ex_bench_press';
  await logWorkout(date, [[exerciseId, 110, 1]]);
  const id = (await exportBackup()).data.gymSessions[0]!.id;
  const spy = vi.fn(),
    off = subscribeSingles(spy);
  try {
    const set = { sessionId: id, exerciseId, reps: 1, weightGrams: 112500 };
    await addSet({ ...set, reps: 2, weightGrams: 115000 });
    await confirmRow({ ...set, place: 2 });
    await confirmRow({ ...set, place: 2 });
    await repeatLastSet(id, exerciseId);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ previous: 110000 }));
    const saved = spy.mock.calls[0]![0].set;
    await updateSet(saved.id, { weightGrams: 114000 });
    await removeSet(saved.id);
    await restoreSet(saved);
    await saveAttempt({
      id: 'test',
      date,
      weightGrams: 115000,
      exerciseId,
      success: false,
      createdAt: new Date().toISOString(),
    });
    const file = await exportBackup();
    expect((await importBackup(JSON.stringify(file))).ok).toBe(true);
    expect((await loadSingles()).rows[0]?.best?.weightGrams).toBe(112500);
    expect(spy).toHaveBeenCalledTimes(1);
  } finally {
    off();
  }
});
