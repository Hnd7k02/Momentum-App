import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import type { BodyProfile } from '../../core/model/body';
import { canonicalJson } from '../../testing/canonical';
import { closeDatabase, deleteDatabase } from '../db';
import { settingsRepository } from '../repositories';
import { weightEntriesRepository } from '../repositories/weight';
import { collectBackupData, deleteAllData, exportBackup, importBackup, inspectBackup } from './backupService';
import { loadBodyweight, removeBodyweight, restoreBodyweight } from './bodyweightService';
import { loadDiary, saveGoal } from './foodService';
import { loadOwnData, setGoals } from './goalsService';
import { recordBodyweight } from './gymService';
import { freezeAt, setUpDevice } from './fixtures/device';
import { EditWindowError } from './writeRule';

const body: BodyProfile = { aim: 'lose', birthYear: 1996, heightCm: 183, sex: 'm', day: 0, sport: 1, goalKg: 75, pace: 200 };
const targets = { kcal: 2660, protein: 133, carbs: 332, fat: 89 };

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-12-01');
  await setUpDevice(3);
});
afterEach(async () => {
  await closeDatabase();
  setClock(null);
});

describe('a goal and the answers behind it', () => {
  it('are stored together, and an undo puts back what stood on that day', async () => {
    await saveGoal({ id: '2026-12-01', targets: { kcal: 2400 }, profile: 'f' });
    const before = canonicalJson((await collectBackupData()).foodGoals);
    const undo = await setGoals({ id: '2026-12-01', targets, profile: 'm' }, body);
    expect((await loadDiary('2026-12-01')).goal).toEqual({ id: '2026-12-01', targets, profile: 'm' });
    expect((await loadOwnData()).body).toEqual(body);
    await undo();
    expect(canonicalJson((await collectBackupData()).foodGoals)).toBe(before);
    expect(await settingsRepository.get()).not.toHaveProperty('body');
  });

  it('puts back the earlier answers, and leaves a day without a row without one', async () => {
    await setGoals({ id: '2026-12-01', targets }, body);
    freezeAt('2026-12-05');
    const undo = await setGoals({ id: '2026-12-05', targets: { ...targets, kcal: 2460 } }, { ...body, pace: 400 });
    await undo();
    expect((await loadDiary('2026-12-05')).goal).toEqual({ id: '2026-12-01', targets });
    expect((await loadOwnData()).body).toEqual(body);
  });

  it('leaves the answers alone where a goal is typed by hand, and an undo does too', async () => {
    await setGoals({ id: '2026-12-01', targets }, body);
    const undo = await setGoals({ id: '2026-12-01', targets: { kcal: 2000 } });
    expect((await loadOwnData()).body).toEqual(body);
    await undo();
    expect((await loadDiary('2026-12-01')).goal?.targets).toEqual(targets);
    expect((await loadOwnData()).body).toEqual(body);
  });

  it('an undo never takes a later goal away', async () => {
    const undo = await setGoals({ id: '2026-12-01', targets });
    await setGoals({ id: '2026-12-01', targets: { kcal: 1900 } });
    await expect(undo()).rejects.toThrow();
    expect((await loadDiary('2026-12-01')).goal?.targets).toEqual({ kcal: 1900 });
  });

  it('writes neither of the two when one is not valid', async () => {
    const before = canonicalJson(await collectBackupData());
    await expect(setGoals({ id: '2026-12-01', targets }, { ...body, heightCm: 18 })).rejects.toThrow();
    await expect(setGoals({ id: '2026-12-01', targets: { kcal: -1 } }, body)).rejects.toThrow();
    expect(canonicalJson(await collectBackupData())).toBe(before);
  });

  it('reads the weight in force today and the one on the day of the goal', async () => {
    expect(await loadOwnData()).toEqual({ body: undefined, weight: null, then: null });
    await recordBodyweight(78.8, '2026-12-01', '2026-12-01');
    await setGoals({ id: '2026-12-01', targets });
    freezeAt('2026-12-20');
    await recordBodyweight(76.4, '2026-12-19', '2026-12-20');
    const known = { body: undefined, weight: { date: '2026-12-19', kg: 76.4 } };
    expect(await loadOwnData('2026-12-20')).toEqual({ ...known, then: 78.8 });
    // Another comparison for the vitamins is no new goal.
    await setGoals({ id: '2026-12-20', targets, profile: 'm' });
    expect(await loadOwnData('2026-12-20')).toEqual({ ...known, then: 78.8 });
    await setGoals({ id: '2026-12-20', targets: { ...targets, kcal: 2500 } });
    expect(await loadOwnData('2026-12-20')).toEqual({ ...known, then: 76.4 });
  });

  it('two weights sent at once for one day are one entry, and the next one corrects it', async () => {
    await Promise.all([recordBodyweight(81), recordBodyweight(81)]);
    await recordBodyweight(83);
    expect((await loadBodyweight()).map(({ kg }) => kg)).toEqual([83]);
  });
});

describe('the answers in a backup', () => {
  it('come back as they were, and go with «Daten dieser App löschen»', async () => {
    await setGoals({ id: '2026-12-01', targets }, body);
    const file = JSON.stringify(await exportBackup());
    await deleteAllData();
    expect((await loadOwnData()).body).toBeUndefined();
    expect((await importBackup(file)).ok).toBe(true);
    expect((await loadOwnData()).body).toEqual(body);
  });

  it('an older backup, which has none, still imports and none is filled in', async () => {
    const file = JSON.stringify(await exportBackup());
    expect(file).not.toContain('"body"');
    await setGoals({ id: '2026-12-01', targets }, body);
    expect((await importBackup(file)).ok).toBe(true);
    expect(await settingsRepository.get()).not.toHaveProperty('body');
  });

  it('are refused with the whole file when one of them is not an answer', async () => {
    await setGoals({ id: '2026-12-01', targets }, body);
    const file = await exportBackup();
    for (const bad of [
      { ...body, birthYear: 96 },
      { ...body, heightCm: 183.5 },
      { ...body, goalKg: '75' },
      { ...body, pace: 300 },
      { ...body, sex: 'x' },
      { ...body, weight: 78.8 },
      { ...body, toString: 1 },
      [],
      null,
      'body',
    ]) {
      const changed = { ...file, data: { ...file.data, settings: { ...file.data.settings, body: bad } } };
      expect(inspectBackup(JSON.stringify(changed)).ok, JSON.stringify(bad)).toBe(false);
    }
    const partly = { ...file, data: { ...file.data, settings: { ...file.data.settings, body: { heightCm: 183 } } } };
    expect(inspectBackup(JSON.stringify(partly)).ok).toBe(true);
  });
});

describe('a weight entry', () => {
  it('can be taken away and put back as the same row, within the days that are open', async () => {
    await recordBodyweight(79, '2026-12-01', '2026-12-01');
    freezeAt('2026-12-12');
    await recordBodyweight(78.4, '2026-12-06', '2026-12-12');
    expect((await loadBodyweight()).map(({ date, kg, open }) => [date, kg, open])).toEqual([
      ['2026-12-01', 79, false],
      ['2026-12-06', 78.4, true],
    ]);
    const before = canonicalJson(await weightEntriesRepository.getAll());
    const [old, recent] = await loadBodyweight();
    await expect(removeBodyweight(old!.id)).rejects.toBeInstanceOf(EditWindowError);
    const removed = await removeBodyweight(recent!.id);
    expect(await loadBodyweight()).toHaveLength(1);
    await restoreBodyweight(removed);
    expect(canonicalJson(await weightEntriesRepository.getAll())).toBe(before);
  });

  it('does not put an entry back over a newer one of the same day', async () => {
    await recordBodyweight(79, '2026-12-01', '2026-12-01');
    const removed = await removeBodyweight((await loadBodyweight())[0]!.id);
    await recordBodyweight(80, '2026-12-01', '2026-12-01');
    await expect(restoreBodyweight(removed)).rejects.toThrow();
    expect((await loadBodyweight()).map((entry) => entry.kg)).toEqual([80]);
  });
});
