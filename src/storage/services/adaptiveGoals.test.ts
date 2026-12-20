import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays } from '../../core/dates';
import { confirmation } from '../../core/food/weekly';
import { closeDatabase, deleteDatabase } from '../db';
import { weightEntriesRepository } from '../repositories/weight';
import { freezeAt, setUpDevice } from './fixtures/device';
import { saveGoal, changeEntries, entry, loadDiary, setComplete, setWeekly } from './foodService';
import { exportBackup, importBackup } from './backupService';
import { configureAdaptive, decideGoals, reviewGoals, undoGoals } from './adaptiveGoals';

const start = '2026-11-23',
  day = addDays(start, 28);
const targets = { kcal: 2400, protein: 180, fat: 72, carbs: 258 };
const input = { cm: 180, pace: 0 as const, age: 30, eligible: true };
beforeEach(async () => {
  await deleteDatabase();
  freezeAt(start);
  await setUpDevice(4);
  await saveGoal({ id: start, targets, profile: 'm' });
  freezeAt(day);
  const food = {
    id: 'test',
    version: '1',
    source: 'own' as const,
    name: 'Test',
    base: 1,
    unit: 'portion' as const,
    values: { kcal: 2400 },
  };
  const rows = Array.from({ length: 28 }, (_, i) =>
    entry({ date: addDays(start, i), slot: 'lunch', amount: 1, food }),
  );
  await changeEntries(rows);
  await Promise.all(rows.map((row) => setComplete(row.date, confirmation(row.date, [row]))));
  await weightEntriesRepository.putMany(
    rows.map(({ date, id, createdAt }, i) => ({
      date,
      id,
      createdAt,
      updatedAt: createdAt,
      kg: 80 + Math.floor(i / 7) * 0.2,
    })),
  );
});
afterEach(async () => {
  await closeDatabase();
  setClock(null);
});

it('keeps targets manual by default and after opting out, rejects ineligible profiles', async () => {
  expect(await reviewGoals(day)).toBeNull();
  for (const bad of [{ age: 17 }, { age: 65 }, { eligible: false }, { cm: 0 }, { cm: Infinity }])
    await expect(configureAdaptive({ ...input, ...bad })).rejects.toThrow();
  await configureAdaptive(input);
  await configureAdaptive(null);
  expect(await reviewGoals(day)).toBeNull();
  expect((await loadDiary(day)).goal?.targets).toEqual(targets);
});

it('rechecks weekly evidence before accepting and never resets earlier days', async () => {
  await configureAdaptive(input);
  const shown = (await reviewGoals(day))!;
  expect(shown.result).toMatchObject({ kind: 'change', kcal: 2300, carbs: 233, difference: -100 });
  await expect(decideGoals(shown, 'apply')).rejects.toThrow('macro');
  const responses = await Promise.allSettled([
    decideGoals(shown, 'adjustCarbs'),
    decideGoals(shown, 'adjustCarbs'),
  ]);
  expect(responses.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const applied = (await loadDiary(day)).goal!;
  expect(applied).toEqual({ id: day, targets: { ...targets, kcal: 2300, carbs: 233 }, profile: 'm' });
  expect((await loadDiary(addDays(day, -1))).goal!.targets).toEqual(targets);
  expect((await reviewGoals(day))!.result.kind).toBe('coverage');
  await undoGoals(applied);
  expect((await loadDiary(day)).goal!.targets).toEqual(targets);
  await saveGoal({ id: day, targets: { kcal: 2600 } });
  await expect(undoGoals(applied)).rejects.toThrow();
  expect((await loadDiary(day)).goal!.targets.kcal).toBe(2600);
});

it('rejects an outdated view and keeps an explicit decision across export and reload', async () => {
  await configureAdaptive(input);
  const old = (await reviewGoals(day))!;
  await setComplete(addDays(day, -1), null);
  await expect(decideGoals(old, 'adjustCarbs')).rejects.toThrow();
  await decideGoals((await reviewGoals(day))!, 'keep');
  expect((await reviewGoals(day))!.result.kind).toBe('kept');
  const file = await exportBackup();
  expect(file.data.foodGoals).toHaveLength(1);
  expect((await importBackup(JSON.stringify(file))).ok).toBe(true);
  expect((await reviewGoals(day))!.result.kind).toBe('kept');
  Object.assign(
    file.data.reviews.find((r) => r.kind === 'adaptive')!,
    { version: 2 },
  );
  expect((await importBackup(JSON.stringify(file))).ok).toBe(false);
  await setWeekly(false);
  expect(await reviewGoals(day)).toBeNull();
  await setWeekly(true);
  expect(await reviewGoals(day)).toBeNull();
});
