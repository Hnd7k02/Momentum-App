import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays, type DateKey } from '../../core/dates';
import { MILESTONE_COUNT } from '../../core/gym/milestones';
import { closeDatabase, deleteDatabase } from '../db';
import {
  configSnapshotsRepository,
  gymSessionsRepository,
  gymSetsRepository,
  settingsRepository,
  weightEntriesRepository,
} from '../repositories';
import { loadAchievements, loadMilestonesReachedBy } from './achievementsService';
import { deleteAllData } from './backupService';
import { loadConfiguration } from './configurationService';
import {
  addSet,
  createSession,
  draftFromPlan,
  finishSession,
  listBodyweight,
  loadLastDays,
  recordBodyweight,
  removeSet,
  startSessionFromDraft,
} from './gymService';
import { createTrainingPlan, deleteTrainingPlan } from './trainingPlanService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';

/**
 * What «Erfolge», «Letzte 7 Tage» and the settings read (WP4 block 5, D240):
 * the milestones and the records as they come out of the stored sets, the
 * seven days before today as the write rule sees them, and the device after
 * everything was deleted.
 *
 * Through the services the screens call, on a device set up as the
 * introduction sets one up.
 */

/** A Monday. */
const START: DateKey = '2026-03-02';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
  await setUpDevice(3);
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

const reachedIds = async (reference: DateKey): Promise<string[]> =>
  (await loadAchievements(reference)).milestones.series.flatMap((row) =>
    row.marks.filter((mark) => mark.reachedOn !== null).map((mark) => mark.id),
  );

describe('the milestones of a device (K5)', () => {
  it('are none on a device nobody has trained on, and all of them open', async () => {
    const view = await loadAchievements(START);
    expect(view.milestones.total).toBe(MILESTONE_COUNT);
    expect(view.milestones.reached).toBe(0);
    expect(view.milestones.nextUp).toBeNull();
    expect(view.records).toEqual([]);
  });

  it('are reached on the day the set was lifted, and say so', async () => {
    await logWorkout(START, [['ex_bench_press', 60, 5]]);
    const later = addDays(START, 2);
    await logWorkout(later, [['ex_bench_press', 82.5, 3]]);
    const view = await loadAchievements(later);
    const bench = view.milestones.series.find((row) => row.id === 'bench')!;
    expect(bench.marks.filter((mark) => mark.reachedOn !== null).map((mark) => [mark.mark, mark.reachedOn])).toEqual([
      [40, START],
      [60, START],
      [80, later],
    ]);
    expect(bench.highest?.id).toBe('bench:80');
    expect(bench.next?.id).toBe('bench:100');
    // The best lift, in grams, against the next mark.
    expect(bench.have).toBe(82_500);
    expect(view.milestones.reached).toBe(3);
  });

  it('names on the closing screen what the workout reached first, of each row the highest', async () => {
    const first = await logWorkout(START, [['ex_bench_press', 60, 5]]);
    expect((await loadMilestonesReachedBy(first.id)).reached.map((milestone) => milestone.id)).toEqual(['bench:60']);
    const later = addDays(START, 2);
    const second = await logWorkout(later, [
      ['ex_bench_press', 60, 8],
      ['ex_squat', 100, 5],
    ]);
    // The bench press reached nothing new on that day; the squat two marks, of which the higher is named.
    const named = await loadMilestonesReachedBy(second.id);
    expect(named.reached.map((milestone) => milestone.id)).toEqual(['squat:100']);
    // The name the device stores; the screen says it in the language (`useExerciseNamer`).
    expect(named.names.get('ex_squat')).toBe('Back Squat');
    // The first workout's closing, read again later, still names what it reached.
    expect((await loadMilestonesReachedBy(first.id, later)).reached.map((milestone) => milestone.id)).toEqual(['bench:60']);
  });

  it('names a mark a single workout reached', async () => {
    const only = await logWorkout(START, [['ex_squat', 100, 3]]);
    expect((await loadMilestonesReachedBy(only.id)).reached.map((milestone) => milestone.id)).toEqual(['squat:100']);
  });

  it('names a mark that the morning and the evening of a day both reached with neither closing (D250)', async () => {
    const morning = await logWorkout(START, [['ex_bench_press', 60, 5]], 8);
    // Closed in the morning, the workout reached the bench press's 60 kg.
    expect((await loadMilestonesReachedBy(morning.id)).reached.map((milestone) => milestone.id)).toEqual(['bench:60']);
    const evening = await logWorkout(
      START,
      [
        ['ex_bench_press', 62.5, 5],
        ['ex_squat', 60, 5],
      ],
      18,
    );
    // The evening reached the 60 kg of the bench press as well: neither closing names it —
    // not the evening's, and not the morning's read again.
    expect((await loadMilestonesReachedBy(evening.id)).reached.map((milestone) => milestone.id)).toEqual(['squat:60']);
    expect((await loadMilestonesReachedBy(morning.id)).reached).toEqual([]);
    // Erfolge counts the day once: every mark reached on it.
    const view = await loadAchievements(START);
    const reachedOn = view.milestones.series.flatMap((row) => row.marks.filter((mark) => mark.reachedOn !== null).map((mark) => [mark.id, mark.reachedOn]));
    expect(reachedOn).toEqual([
      ['bench:40', START],
      ['bench:60', START],
      ['squat:60', START],
    ]);
    // A workout that is not stored reached nothing.
    expect((await loadMilestonesReachedBy('gone')).reached).toEqual([]);
  });

  it('names a mark only the evening reached with the evening, and never with the morning (D250)', async () => {
    const morning = await logWorkout(START, [['ex_bench_press', 40, 8]], 8);
    const evening = await logWorkout(START, [['ex_bench_press', 60, 5]], 18);
    // The 40 kg both reached; the 60 kg only the evening, whichever closing is read first.
    expect((await loadMilestonesReachedBy(morning.id)).reached).toEqual([]);
    expect((await loadMilestonesReachedBy(evening.id)).reached.map((milestone) => milestone.id)).toEqual(['bench:60']);
  });

  it('names a week’s mark with the workout its day would not be a training day without — never where another of the day makes it one (D250)', async () => {
    // Target 3: a week is held from two days. Four held weeks, the fourth held on its Tuesday.
    const mondays: string[] = [];
    for (const week of [0, 1, 2]) {
      mondays.push((await logWorkout(addDays(START, 7 * week), [['ex_lat_pulldown', 50, 10]])).id);
      await logWorkout(addDays(START, 7 * week + 1), [['ex_lat_pulldown', 50, 10]]);
    }
    const monday = addDays(START, 21);
    const tuesday = addDays(START, 22);
    await logWorkout(monday, [['ex_lat_pulldown', 50, 10]]);
    const first = await logWorkout(tuesday, [['ex_lat_pulldown', 50, 10]], 8);
    // Alone on its day, the workout that held the fourth week reached the mark.
    expect((await loadMilestonesReachedBy(first.id, tuesday)).reached.map((milestone) => milestone.id)).toEqual(['streak:4']);
    const second = await logWorkout(tuesday, [['ex_lat_pulldown', 50, 10]], 18);
    // With a second workout on the day, the day is a training day without either: neither names it.
    expect((await loadMilestonesReachedBy(second.id, tuesday)).reached).toEqual([]);
    expect((await loadMilestonesReachedBy(first.id, tuesday)).reached).toEqual([]);
    // What later days reached is theirs: the first Monday's closing, read in the fourth week, names nothing.
    expect((await loadMilestonesReachedBy(mondays[0]!, tuesday)).reached).toEqual([]);
  });

  it('are open again when the set that reached them is deleted: nothing of them is stored', async () => {
    await logWorkout(START, [['ex_bench_press', 60, 5]]);
    freezeAt(addDays(START, 1));
    await logWorkout(addDays(START, 1), [['ex_bench_press', 80, 1]]);
    expect(await reachedIds(addDays(START, 1))).toEqual(['bench:40', 'bench:60', 'bench:80']);

    const heavy = (await gymSetsRepository.getAll()).find((set) => set.weightGrams === 80_000)!;
    await removeSet(heavy.id);
    expect(await reachedIds(addDays(START, 1))).toEqual(['bench:40', 'bench:60']);
  });

  it('need a bodyweight for a mark that is measured against it, and say that it is missing', async () => {
    await logWorkout(START, [['ex_bench_press', 80, 3]]);
    const before = (await loadAchievements(START)).milestones.series.find((row) => row.id === 'benchRelative')!;
    expect(before.highest).toBeNull();
    expect(before.missing).toBe('bodyweight');

    // An entry of today counts for a set of today, and for none before it.
    await recordBodyweight(78, START);
    const after = (await loadAchievements(START)).milestones.series.find((row) => row.id === 'benchRelative')!;
    expect(after.highest?.id).toBe('benchRelative:10');
    expect(after.missing).toBeNull();
  });
});

describe('the latest records', () => {
  it('are the days on which a best set beat everything before it, newest first — and never a first day (A7)', async () => {
    await logWorkout(START, [
      ['ex_bench_press', 60, 8],
      ['ex_squat', 80, 5],
    ]);
    // A first day sets the mark and is no record.
    expect((await loadAchievements(START)).records).toEqual([]);

    const second = addDays(START, 2);
    await logWorkout(second, [['ex_bench_press', 60, 9]]);
    const third = addDays(START, 4);
    await logWorkout(third, [
      ['ex_bench_press', 60, 8],
      ['ex_squat', 85, 5],
    ]);
    const records = (await loadAchievements(third)).records;
    expect(records.map((record) => [record.exerciseId, record.date])).toEqual([
      ['ex_squat', third],
      ['ex_bench_press', second],
    ]);
    // What it was more, where one thing changed.
    expect(records[0]!.by).toEqual({ what: 'load', grams: 5000 });
    expect(records[1]!.by).toEqual({ what: 'reps', reps: 1 });
  });
});

describe('the seven days before today (K11)', () => {
  it('are seven, oldest first, without today — each with its workouts and with what the write rule says', async () => {
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    const wednesday = addDays(START, 2);
    await logWorkout(wednesday, [
      ['ex_squat', 80, 5],
      ['ex_squat', 80, 5],
    ]);
    const today = addDays(START, 4);
    freezeAt(today);
    const days = await loadLastDays(today);
    expect(days.map((day) => day.date)).toEqual([-3, -2, -1, 0, 1, 2, 3].map((offset) => addDays(START, offset)));
    // The three days before the app was set up cannot be written, and say why.
    expect(days.slice(0, 3).map((day) => [day.writable, day.configured, day.workouts])).toEqual([
      [false, false, []],
      [false, false, []],
      [false, false, []],
    ]);
    expect(days.slice(3).map((day) => [day.writable, day.configured, day.workouts.map((workout) => workout.sets)])).toEqual([
      [true, true, [1]],
      [true, true, []],
      [true, true, [2]],
      [true, true, []],
    ]);
    expect(days[3]!.workouts[0]!.sessionId).toBe((await gymSessionsRepository.listByDate(START))[0]!.id);
  });

  it('list every workout of a day, in the order they began, each with its name and whether it was ended (D250)', async () => {
    const pull = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    // The evening's free workout is stored first: the order is the one the workouts began in.
    freezeAt(START, 18);
    const evening = await createSession(START, START);
    await addSet({ sessionId: evening.id, exerciseId: 'ex_lateral_raise', reps: 12, weightGrams: 10_000 }, START);
    freezeAt(START, 9);
    const morning = await startSessionFromDraft(draftFromPlan(pull), START, START);
    await addSet({ sessionId: morning.id, exerciseId: 'ex_lat_pulldown', reps: 10, weightGrams: 50_000 }, START);
    await addSet({ sessionId: morning.id, exerciseId: 'ex_lat_pulldown', reps: 10, weightGrams: 50_000 }, START);
    await finishSession(morning.id, START);

    const today = addDays(START, 1);
    freezeAt(today);
    const day = (await loadLastDays(today)).find((entry) => entry.date === START)!;
    expect(day.workouts).toEqual([
      { sessionId: morning.id, date: START, planId: pull.id, planName: 'Pull', sets: 2, performedAt: morning.performedAt, finishedAt: expect.any(String) },
      { sessionId: evening.id, date: START, planId: null, planName: null, sets: 1, performedAt: evening.performedAt, finishedAt: null },
    ]);
    // A plan no longer stored has no name to say, and the workout keeps its plan's id.
    await deleteTrainingPlan(pull.id);
    expect((await loadLastDays(today)).find((entry) => entry.date === START)!.workouts[0]).toMatchObject({ planId: pull.id, planName: null });
  });

  it('end where the window ends: the eighth day back is not among them, and cannot be written', async () => {
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    const eighth = addDays(START, 8);
    freezeAt(eighth);
    const days = await loadLastDays(eighth);
    expect(days[0]!.date).toBe(addDays(START, 1));
    expect(days.every((day) => day.writable)).toBe(true);
    expect(days.some((day) => day.date === START)).toBe(false);
  });
});

describe('the bodyweight\'s history', () => {
  it('is every entry, oldest first, one a day', async () => {
    await recordBodyweight(80, START);
    await recordBodyweight(79.6, START);
    freezeAt(addDays(START, 3));
    await recordBodyweight(79.2, addDays(START, 3));
    expect(await listBodyweight()).toEqual([
      { date: START, kg: 79.6 },
      { date: addDays(START, 3), kg: 79.2 },
    ]);
  });
});

describe('deleting everything (contract §15)', () => {
  it('empties every store in one step, and the app stands before its introduction again', async () => {
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await recordBodyweight(80, START);
    await deleteAllData();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    expect(await gymSetsRepository.getAll()).toEqual([]);
    expect(await weightEntriesRepository.getAll()).toEqual([]);
    expect(await configSnapshotsRepository.list()).toEqual([]);
    // What is left is a device before its introduction: nothing chosen, nothing set up.
    const left = await settingsRepository.get();
    expect(left).toMatchObject({ language: 'de', weeklyTarget: null, onboardingCompletedAt: null });
    expect(left?.weightUnit).toBeUndefined();
    expect((await loadConfiguration()).settings.onboardingCompletedAt).toBeNull();
  });

  it('keeps the language: the introduction that follows has no place to choose one', async () => {
    await settingsRepository.setLanguage('en');
    await settingsRepository.setWeightUnit('lb');
    await deleteAllData();
    const left = await settingsRepository.get();
    expect(left?.language).toBe('en');
    expect(left?.weightUnit).toBeUndefined();
    expect(left?.onboardingCompletedAt).toBeNull();
  });
});
