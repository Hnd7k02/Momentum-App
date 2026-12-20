import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { closeDatabase, deleteDatabase } from '../db';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';
import { addSet, createSession, finishSession } from './gymService';
import { saveGoal, changeEntries, entry } from './foodService';
import { loadWidgetSummary } from './widgetSummary';

const day = '2026-12-20';
beforeEach(async () => { await deleteDatabase(); freezeAt('2026-12-14'); });
afterEach(async () => { await closeDatabase(); setClock(null); });

it('counts training days, offers resume only with a saved set and resets Monday', async () => {
  expect(await loadWidgetSummary(day)).toEqual({ day, days: 0, active: false, kcal: 0 });
  await setUpDevice(4);
  await logWorkout('2026-12-14', [['ex_bench_press', 60, 3]]);
  await logWorkout('2026-12-14', [['ex_bench_press', 70, 3]], 20);
  freezeAt(day);
  const session = await createSession(day, day);
  expect((await loadWidgetSummary(day)).active).toBe(false);
  await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 5, weightGrams: 80000 }, day);
  expect(await loadWidgetSummary(day)).toEqual({ day, target: 4, days: 2, active: true, kcal: 0 });
  await finishSession(session.id, day);
  expect((await loadWidgetSummary(day)).active).toBe(false);
  expect(await loadWidgetSummary('2026-12-21')).toMatchObject({ days: 0, target: 4, active: false });
});

it('shares only totals, applies the dated goal and rejects an incomplete diary entry', async () => {
  await setUpDevice(3);
  await saveGoal({ id: '2026-12-14', targets: { kcal: 2400, protein: 120 } });
  await saveGoal({ id: '2026-12-21', targets: { kcal: 1900 } });
  const food = { id: 'own', version: '1', source: 'own' as const, name: 'Private meal',
    base: 100, unit: 'g' as const, values: { kcal: 410 } };
  const row = entry({ date: day, slot: 'lunch', amount: 400, food });
  await changeEntries([row]);
  expect(await loadWidgetSummary(day)).toEqual({ day, target: 3, days: 0, active: false, kcal: 1640, goal: 2400 });
  await expect(changeEntries([entry({ ...row, food: { ...food, values: { protein: 40 } } })])).rejects.toThrow();
  await changeEntries([entry({ ...row, amount: 200 })]);
  expect((await loadWidgetSummary(day)).kcal).toBe(2460);
  expect(await loadWidgetSummary('2026-12-21')).toMatchObject({ goal: 1900, kcal: 0 });
});
