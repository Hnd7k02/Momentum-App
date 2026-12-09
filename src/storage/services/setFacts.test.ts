import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays } from '../../core/dates';
import { formatWeight, parseWeight } from '../../core/gym/weight';
import { workVolumeByWeek } from '../../core/gym/volume';
import { closeDatabase, deleteDatabase } from '../db';
import { exercisesRepository, gymSetsRepository, settingsRepository } from '../repositories';
import { exportBackupFile, importBackup } from './backupService';
import { applyOnboarding } from './configurationService';
import {
  addSet,
  createExercise,
  ensureExerciseCatalogue,
  lastRecordedFor,
  listExercises,
  loadDraftView,
  loadGymOverview,
  loadSession,
  MissingSecondsError,
  openSessionForDay,
  repeatLastSet,
  startSessionFromDraft,
  unitOfSets,
  updateSet,
} from './gymService';

/**
 * What a set carries since block 3a (K7, K8; questions 15 and 16):
 *
 * - the unit its load was typed in — a fact of the set, so the number on
 *   the screen is the number that was typed, and the unit of an exercise
 *   is the unit of its latest set, with no second field;
 * - the seconds it was held for, on a set of an exercise held for time,
 *   and then nothing else.
 */

const MONDAY = '2026-11-02';
const BENCH = 'ex_bench_press';
const ROW = 'ex_seated_row_machine';
const PLANK = 'ex_plank';
const kg = (value: number) => Math.round(value * 1000);
const lb = (text: string) => parseWeight(text, 'lb')!;

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(MONDAY);
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the unit a load was typed in (K7)', () => {
  it('is on every set with a load, and is the setting where the exercise has no set yet', async () => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80) });
    expect(set.weightUnit).toBe('kg');
    expect((await gymSetsRepository.get(set.id))?.weightUnit).toBe('kg');
  });

  it('is the one the caller names: a machine marked in pounds', async () => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    expect(set.weightUnit).toBe('lb');
    // Whole grams are what is stored, and the typed number is what comes back.
    expect(Number.isInteger(set.weightGrams)).toBe(true);
    expect(formatWeight(set.weightGrams, 'lb')).toBe('100');
  });

  it.each(['2.25', '46.25', '100', '137.5', '212.75', '0.5'])('gives %s lb back exactly as typed', async (typed) => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb(typed), weightUnit: 'lb' });
    const stored = await gymSetsRepository.get(set.id);
    expect(formatWeight(stored!.weightGrams, stored!.weightUnit!)).toBe(typed);
  });

  it('stays with the exercise: the next set takes the unit of the latest one, whatever the setting says', async () => {
    const session = await openSessionForDay(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    const next = await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('110') });
    expect(next.weightUnit).toBe('lb');
    // Another exercise is not touched by it: it has no set, so the setting speaks.
    const bench = await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80) });
    expect(bench.weightUnit).toBe('kg');
  });

  it('follows the setting for an exercise without a set, and only for that', async () => {
    const session = await openSessionForDay(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80) });
    await settingsRepository.setWeightUnit('lb');
    // The bench press has a set in kilograms: it stays in kilograms.
    expect((await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80) })).weightUnit).toBe('kg');
    // The row has none: it begins in the setting's unit.
    expect((await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('100') })).weightUnit).toBe('lb');
  });

  it('is copied by «+ Satz» and kept by a correction', async () => {
    const session = await openSessionForDay(MONDAY);
    const first = await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('46.25'), weightUnit: 'lb' });
    const again = await repeatLastSet(session.id, ROW);
    expect(again?.weightUnit).toBe('lb');
    expect(again?.weightGrams).toBe(first.weightGrams);
    const corrected = await updateSet(first.id, { reps: 12 });
    expect(corrected?.weightUnit).toBe('lb');
    expect(corrected?.weightGrams).toBe(first.weightGrams);
  });

  it('of an exercise is the unit of its latest set: by day, then by its place in the workout', async () => {
    const monday = await openSessionForDay(MONDAY);
    await addSet({ sessionId: monday.id, exerciseId: ROW, reps: 10, weightGrams: kg(45), weightUnit: 'kg' });
    await addSet({ sessionId: monday.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    expect(unitOfSets(await gymSetsRepository.listByExercise(ROW))).toBe('lb');

    freezeAt(addDays(MONDAY, 2));
    const wednesday = await openSessionForDay(addDays(MONDAY, 2));
    await addSet({ sessionId: wednesday.id, exerciseId: ROW, reps: 10, weightGrams: kg(47.5), weightUnit: 'kg' });
    const sets = await gymSetsRepository.listByExercise(ROW);
    expect(unitOfSets(sets)).toBe('kg');
    // Whatever order they are handed in.
    expect(unitOfSets([...sets].reverse())).toBe('kg');
    expect(unitOfSets([])).toBeNull();
  });

  it('reaches the workout and the overview as the exercise’s unit, read from the sets', async () => {
    const session = await openSessionForDay(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80) });
    const view = await loadSession(session.id);
    expect(view?.exercises.map((entry) => [entry.exercise.id, entry.unit])).toEqual([[ROW, 'lb'], [BENCH, 'kg']]);
    const overview = await loadGymOverview();
    expect(overview.units.get(ROW)).toBe('lb');
    expect(overview.units.get(BENCH)).toBe('kg');
    expect(overview.units.has('ex_squat')).toBe(false);
  });

  it('says for last time’s sets which unit each was typed in', async () => {
    const monday = await openSessionForDay(MONDAY);
    await addSet({ sessionId: monday.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    freezeAt(addDays(MONDAY, 1));
    expect(await lastRecordedFor(ROW, null, addDays(MONDAY, 1))).toEqual({
      date: MONDAY,
      sets: [{ reps: 10, weightGrams: lb('100'), weightUnit: 'lb' }],
    });
  });

  it('changes nothing that is scored: the same load in either unit is the same session', async () => {
    const session = await openSessionForDay(MONDAY);
    // 45.359 kg is 100 lb to the gram.
    await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('100'), weightUnit: 'lb' });
    await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 10, weightGrams: lb('100'), weightUnit: 'kg' });
    const overview = await loadGymOverview();
    const [bench, row] = [BENCH, ROW].map((id) => overview.days.find((day) => day.exerciseId === id));
    expect(row?.value).toBe(bench?.value);
  });
});

describe('a set held for time (K8)', () => {
  it('is its seconds and nothing else: no load, no repetitions, no unit', async () => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 60 });
    expect(await gymSetsRepository.get(set.id)).toMatchObject({ loadType: 'timed', seconds: 60, weightGrams: 0, reps: 0 });
    expect(set).not.toHaveProperty('weightUnit');
    // Whatever a caller hands in beside the seconds is not read.
    const other = await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 12, weightGrams: kg(20), weightUnit: 'lb', seconds: 45.4 });
    expect(other).toMatchObject({ seconds: 45, weightGrams: 0, reps: 0 });
    expect(other).not.toHaveProperty('weightUnit');
  });

  it('is never stored without its seconds: nothing was done (D128)', async () => {
    const session = await openSessionForDay(MONDAY);
    await expect(addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0 })).rejects.toBeInstanceOf(MissingSecondsError);
    await expect(addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 0 })).rejects.toBeInstanceOf(MissingSecondsError);
    expect(await gymSetsRepository.listBySession(session.id)).toEqual([]);
  });

  it('a loaded set never carries seconds, whatever its caller hands in', async () => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: kg(80), seconds: 60 });
    expect(set).not.toHaveProperty('seconds');
  });

  it('is corrected in seconds, and an emptied field corrects nothing', async () => {
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 60 });
    expect((await updateSet(set.id, { seconds: 75 }))?.seconds).toBe(75);
    expect((await updateSet(set.id, { seconds: 0 }))?.seconds).toBe(75);
    // Reps and weight are not a hold's to take.
    expect(await updateSet(set.id, { reps: 5, weightGrams: kg(10) })).toMatchObject({ seconds: 75, reps: 0, weightGrams: 0 });
  });

  it('is copied by «+ Satz», and is what last time says', async () => {
    const session = await openSessionForDay(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 60 });
    expect((await repeatLastSet(session.id, PLANK))?.seconds).toBe(60);
    freezeAt(addDays(MONDAY, 1));
    expect(await lastRecordedFor(PLANK, null, addDays(MONDAY, 1))).toEqual({
      date: MONDAY,
      sets: [{ reps: 0, weightGrams: 0, seconds: 60 }, { reps: 0, weightGrams: 0, seconds: 60 }],
    });
  });

  it('scores its seconds: a session, a record, a trend — and needs no bodyweight', async () => {
    // Four sessions a trend needs, each a little longer.
    const holds = [[40, 45], [45, 50], [50, 60], [60, 70]] as const;
    for (const [index, seconds] of holds.entries()) {
      const day = addDays(MONDAY, index * 2);
      freezeAt(day);
      const session = await openSessionForDay(day);
      for (const held of seconds) await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: held });
    }
    const overview = await loadGymOverview();
    const days = overview.days.filter((day) => day.exerciseId === PLANK);
    expect(days.map((day) => day.value)).toEqual([42.5, 47.5, 55, 65]);
    expect(overview.records.get(PLANK)?.best.score).toBe(70);
    expect(overview.records.get(PLANK)?.best.set.seconds).toBe(70);
    expect(overview.awaitingBodyweight).not.toContain(PLANK);
    // Two against two: (55 + 65) ÷ (42.5 + 47.5).
    const trend = overview.trends.find((entry) => entry.exerciseId === PLANK);
    expect(trend?.ratio).toBeCloseTo(60 / 45, 12);
    // The core is trained and rising; it has no work volume from a hold.
    expect(overview.status.muscles.find((group) => group.muscle === 'core')?.state).toBe('rising');
    expect(workVolumeByWeek(overview.sets).core).toEqual([]);
    // The exercise has no unit: nothing of it was weighed.
    expect(overview.units.has(PLANK)).toBe(false);
  });

  it('is what an exercise of the user’s own can be', async () => {
    const own = await createExercise({ name: 'Wandsitzen', muscles: ['quadriceps'], loadType: 'timed' });
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: own.id, reps: 0, weightGrams: 0, seconds: 90 });
    expect(set).toMatchObject({ loadType: 'timed', seconds: 90, shares: [{ muscle: 'quadriceps', share: 100 }] });
    const view = await loadSession(session.id);
    expect(view?.exercises[0]).toMatchObject({ bestScore: 90, bestSetId: set.id, unit: null });
  });

  it('is what the catalogue says a built-in is, whatever the copy on the device says (D231)', async () => {
    // A device that stored the plank before it became a hold: its copy is
    // never rewritten, and it is not what says how the plank is loaded.
    const stored = (await exercisesRepository.get(PLANK))!;
    await exercisesRepository.put({ ...stored, loadType: 'bodyweight' });
    expect((await listExercises()).find((exercise) => exercise.id === PLANK)?.loadType).toBe('timed');
    expect((await ensureExerciseCatalogue()).find((exercise) => exercise.id === PLANK)?.loadType).toBe('timed');
    const session = await openSessionForDay(MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 60 });
    expect(set).toMatchObject({ loadType: 'timed', seconds: 60, weightGrams: 0, reps: 0 });
    expect((await loadSession(session.id))?.exercises[0]?.exercise.loadType).toBe('timed');
    expect((await exercisesRepository.get(PLANK))?.loadType).toBe('bodyweight');
    // An exercise of the user's own is loaded as its record says.
    const own = await createExercise({ name: 'Wandsitzen', muscles: ['quadriceps'], loadType: 'timed' });
    expect((await listExercises()).find((exercise) => exercise.id === own.id)?.loadType).toBe('timed');
  });

  it('is asked of a plan’s plank before the device has stored the catalogue', async () => {
    // The catalogue is written when the picker first opens; a plan from a
    // backup can name a built-in before that.
    await closeDatabase();
    await deleteDatabase();
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    expect(await exercisesRepository.getAll()).toEqual([]);
    const draft = {
      planId: null,
      exercises: [
        { exerciseId: BENCH, name: 'Bankdrücken', order: 0, source: 'plan' as const },
        { exerciseId: PLANK, name: 'Plank', order: 1, source: 'plan' as const },
      ],
    };
    const view = await loadDraftView(draft, MONDAY);
    expect(view.exercises.map((entry) => [entry.exercise.id, entry.exercise.loadType, entry.exercise.builtIn])).toEqual([
      [BENCH, 'external', true],
      [PLANK, 'timed', true],
    ]);
    expect(view.exercises[1]?.shares).toEqual([{ muscle: 'core', share: 100 }]);
    // Reading it stored nothing, and its first set is a hold.
    expect(await exercisesRepository.getAll()).toEqual([]);
    const session = await startSessionFromDraft(draft, MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 45 });
    expect(set).toMatchObject({ loadType: 'timed', seconds: 45 });
  });
});

describe('through a backup', () => {
  it('a set in pounds and a set held for time come back as they were', async () => {
    const session = await openSessionForDay(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: ROW, reps: 10, weightGrams: lb('46.25'), weightUnit: 'lb' });
    await addSet({ sessionId: session.id, exerciseId: PLANK, reps: 0, weightGrams: 0, seconds: 60 });
    const before = await gymSetsRepository.listBySession(session.id);
    const file = await exportBackupFile();
    await deleteDatabase();
    expect((await importBackup(file.contents)).ok).toBe(true);
    const after = await gymSetsRepository.listBySession(session.id);
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    expect([...after].sort(byId)).toEqual([...before].sort(byId));
  });
});
