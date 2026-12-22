import 'fake-indexeddb/auto';
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { closeDatabase, deleteDatabase, runTransaction } from '../db';
import { entry, loadDiary, saveGoal, changeEntries, remember } from './foodService';
import { addSet, updateSet, removeSet, restoreSet, confirmRow, repeatLastSet } from './gymService';
import { pins, subscribeSingles, loadSingles, saveAttempt } from './singles';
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
  expect(sum(next.before, 'kcal').value).toBe(450);
  // Seven days back and no further.
  expect((await loadDiary('2026-12-27')).before).toEqual([row]);
  expect((await loadDiary('2026-12-28')).before).toEqual([]);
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
it('D2 and D3: a mixed V5 export restores identically and malformed nested data changes nothing', async () => {
  const product = {
    id: 'food',
    unit: 'g' as const,
    values: { kcal: 90 },
    name: 'Test',
    base: 100,
    version: 'v1',
    source: 'own' as const,
  };
  const meal = {
    id: 'recipe',
    unit: 'portion' as const,
    ingredients: [{ amount: 125, food: product }],
    name: 'Recipe',
    yield: 2,
    source: 'meal' as const,
    version: 'v1',
  };
  await remember(meal, true);
  await changeEntries([entry({ date, food: meal, slot: 'breakfast', amount: 1 })], [], true);
  await saveGoal({ id: date, targets: { kcal: 2400 }, profile: 'm' });
  await logWorkout(date, [['ex_bench_press', 110, 1]]);
  await saveAttempt({
    exerciseId: 'ex_bench_press',
    date,
    weightGrams: 112750,
    id: 'single',
    success: true,
    createdAt: new Date().toISOString(),
    weightUnit: 'lb',
  });
  await pins.put({ id: 'pin', exerciseId: 'ex_bench_press' });
  const file = await exportBackup();
  await deleteAllData();
  expect((await importBackup(JSON.stringify(file))).ok).toBe(true);
  expect(await exportBackup()).toEqual(file);
  for (const change of [
    (d: typeof file.data) => {
      d.settings!.id = 'invalid' as 'settings';
    },
    (d: typeof file.data) => {
      d.prAttempts[0]!.weightGrams = 5.5;
    },
    (d: typeof file.data) => {
      Object.assign(d.prAttempts[0]!, { sessionId: 'not-a-set' });
    },
    (d: typeof file.data) => {
      Object.assign(d.prAttempts[0]!, { weightUnit: 'stone' });
    },
    (d: typeof file.data) => {
      Object.assign(d.foodEntries[0]!.food, { ingredients: [{ amount: 10, food: meal }] });
    },
    (d: typeof file.data) => {
      d.foodGoals[0]!.targets.kcal = -1;
    },
  ]) {
    const copy = structuredClone(file);
    change(copy.data);
    expect((await importBackup(JSON.stringify(copy))).ok).toBe(false);
    expect(await exportBackup()).toEqual(file);
  }
});
