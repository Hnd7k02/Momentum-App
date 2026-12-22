import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays, type DateKey } from '../../core/dates';
import { workVolumeByWeek } from '../../core/gym/volume';
import { workoutPlaces } from '../../core/gym/workoutOrder';
import type { GymSessionRecord } from '../../core/model';
import { canonicalJson } from '../../testing/canonical';
import { closeDatabase, deleteDatabase } from '../db';
import { gymSessionsRepository, gymSetsRepository, weightEntriesRepository } from '../repositories';
import { loadAchievements } from './achievementsService';
import {
  addSet,
  createExercise,
  createSession,
  draftFromPlan,
  exerciseDayInputs,
  finishSession,
  lastRecordedFor,
  loadAchievementFacts,
  loadDraftView,
  loadGymOverview,
  loadRunningWorkout,
  loadSession,
  loadWorkoutSummary,
  overviewOf,
  remapExercise,
  runningSessionOn,
  sessionsOn,
  startSessionFromDraft,
  updateSet,
} from './gymService';
import { createTrainingPlan } from './trainingPlanService';
import { loadWeekStreak } from './trainingWeekService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';

/**
 * A day with more than one workout (D250): the owner's own case — «Pull»,
 * «Beenden», then a free workout the same evening.
 *
 * Each workout is a session of its own, and the day still counts once: one
 * day of the week, one day of the streak, one exercise-day for the metric,
 * the trend and the record. What a workout reads of the day — last time,
 * a record, what its closing names — is read in the order of the day's
 * workouts, and never from a later one.
 */

/** A Monday. */
const START: DateKey = '2026-03-02';
const DAY: DateKey = addDays(START, 9); // the Wednesday of the second week
const BENCH = 'ex_bench_press';
const PULLDOWN = 'ex_lat_pulldown';
const RAISE = 'ex_lateral_raise';
const kg = (value: number) => Math.round(value * 1000);

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
  await setUpDevice(3);
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

/** A workout on `day` at `hour` with these sets, left running. */
async function running(day: DateKey, hour: number, sets: readonly [string, number, number][]): Promise<GymSessionRecord> {
  freezeAt(day, hour);
  const session = await createSession(day, day);
  for (const [exerciseId, load, reps] of sets) {
    await addSet({ sessionId: session.id, exerciseId, reps, weightGrams: kg(load) }, day);
  }
  return session;
}

describe('which workout of a day runs', () => {
  it('is none before a set, the one with a set and no end, and none once it is ended', async () => {
    freezeAt(DAY, 9);
    const empty = await createSession(DAY, DAY);
    expect(await runningSessionOn(DAY)).toBeNull();
    await addSet({ sessionId: empty.id, exerciseId: BENCH, reps: 8, weightGrams: kg(60) }, DAY);
    expect((await runningSessionOn(DAY))?.id).toBe(empty.id);
    await finishSession(empty.id, DAY);
    expect(await runningSessionOn(DAY)).toBeNull();
    expect(await loadRunningWorkout(DAY)).toBeNull();
  });

  it('is the second where the first was ended, and the first again once a new set reopened it (D137)', async () => {
    const pull = await running(DAY, 9, [[PULLDOWN, 50, 10]]);
    await finishSession(pull.id, DAY);
    const free = await running(DAY, 18, [[RAISE, 10, 12]]);
    expect((await runningSessionOn(DAY))?.id).toBe(free.id);
    expect(await loadRunningWorkout(DAY)).toMatchObject({ sessionId: free.id, kind: 'free', sets: 1 });

    await finishSession(free.id, DAY);
    // A set added to the morning's workout reopens it: it runs, and it is the one the dock continues.
    await addSet({ sessionId: pull.id, exerciseId: PULLDOWN, reps: 9, weightGrams: kg(50) }, DAY);
    expect((await runningSessionOn(DAY))?.id).toBe(pull.id);
    expect(await loadRunningWorkout(DAY)).toMatchObject({ sessionId: pull.id, sets: 2 });
  });

  it('is the later one where two run', async () => {
    await running(DAY, 9, [[PULLDOWN, 50, 10]]);
    const later = await running(DAY, 18, [[RAISE, 10, 12]]);
    expect((await runningSessionOn(DAY))?.id).toBe(later.id);
  });
});

describe('the workouts of a day, as a list names them', () => {
  it('are the ones with a set, in the order they began, each with its name, its sets and whether it was ended', async () => {
    const plan = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: PULLDOWN }] });
    freezeAt(DAY, 9);
    const pull = await startSessionFromDraft(draftFromPlan(plan), DAY, DAY);
    await addSet({ sessionId: pull.id, exerciseId: PULLDOWN, reps: 10, weightGrams: kg(50) }, DAY);
    await addSet({ sessionId: pull.id, exerciseId: PULLDOWN, reps: 9, weightGrams: kg(50) }, DAY);
    await finishSession(pull.id, DAY);
    const free = await running(DAY, 18, [[RAISE, 10, 12]]);
    // A session without a set is no workout (D128), and no row.
    freezeAt(DAY, 20);
    await createSession(DAY, DAY);

    expect(await sessionsOn(DAY)).toEqual([
      { sessionId: pull.id, date: DAY, planId: plan.id, planName: 'Pull', sets: 2, performedAt: pull.performedAt, finishedAt: expect.any(String) },
      { sessionId: free.id, date: DAY, planId: null, planName: null, sets: 1, performedAt: free.performedAt, finishedAt: null },
    ]);
    expect(await sessionsOn(addDays(DAY, 1))).toEqual([]);
  });
});

describe('last time, in a second workout of the day', () => {
  it('is the first workout of the day where it holds the exercise — never the workout itself, never a later one', async () => {
    await logWorkout(addDays(DAY, -2), [
      [BENCH, 60, 8],
      [BENCH, 60, 7],
    ]);
    const morning = await logWorkout(DAY, [[BENCH, 62.5, 8]], 9);
    const evening = await running(DAY, 18, [[BENCH, 65, 5]]);

    // The evening reads the morning.
    const view = (await loadSession(evening.id, DAY))!;
    expect(view.exercises[0]!.lastRecorded).toEqual({ date: DAY, sets: [{ reps: 8, weightGrams: kg(62.5), weightUnit: 'kg' }] });
    expect(await lastRecordedFor(BENCH, evening.id, DAY)).toEqual(view.exercises[0]!.lastRecorded);

    // The morning, opened again, reads the day before it — never the evening.
    const first = (await loadSession(morning.id, DAY))!;
    expect(first.exercises[0]!.lastRecorded).toEqual({
      date: addDays(DAY, -2),
      sets: [
        { reps: 8, weightGrams: kg(60), weightUnit: 'kg' },
        { reps: 7, weightGrams: kg(60), weightUnit: 'kg' },
      ],
    });

    // A new workout of the day, still a draft, comes after both.
    const draft = await loadDraftView({ planId: null, exercises: [{ exerciseId: BENCH, name: 'Bench', order: 0, source: 'extra' }] }, DAY, DAY);
    expect(draft.exercises[0]!.lastRecorded?.sets).toEqual([{ reps: 5, weightGrams: kg(65), weightUnit: 'kg' }]);
    expect(await lastRecordedFor(BENCH, null, DAY)).toEqual(draft.exercises[0]!.lastRecorded);
    // A draft of the morning — a workout emptied and come back as itself — reads the day before.
    const again = await loadDraftView({ planId: null, exercises: [{ exerciseId: BENCH, name: 'Bench', order: 0, source: 'extra' }] }, DAY, DAY, morning);
    expect(again.exercises[0]!.lastRecorded?.date).toBe(addDays(DAY, -2));
  });

  it('is the later workout of an earlier day that held it twice — its sets alone, in their order', async () => {
    const past = addDays(DAY, -2);
    await logWorkout(past, [
      [BENCH, 60, 8],
      [BENCH, 60, 8],
      [BENCH, 60, 8],
    ], 9);
    await logWorkout(past, [
      [BENCH, 70, 3],
      [BENCH, 72.5, 2],
    ], 18);
    const today = await running(DAY, 9, [[PULLDOWN, 50, 10]]);
    expect(await lastRecordedFor(BENCH, today.id, DAY)).toEqual({
      date: past,
      sets: [
        { reps: 3, weightGrams: kg(70), weightUnit: 'kg' },
        { reps: 2, weightGrams: kg(72.5), weightUnit: 'kg' },
      ],
    });
  });

  it('passes over a workout of the day that held the exercise only as a warm-up', async () => {
    await logWorkout(addDays(DAY, -2), [[BENCH, 60, 8]]);
    freezeAt(DAY, 9);
    const morning = await createSession(DAY, DAY);
    const warm = await addSet({ sessionId: morning.id, exerciseId: BENCH, reps: 10, weightGrams: kg(40) }, DAY);
    await updateSet(warm.id, { warmUp: true }, DAY);
    const evening = await running(DAY, 18, [[PULLDOWN, 50, 10]]);
    expect((await lastRecordedFor(BENCH, evening.id, DAY))?.date).toBe(addDays(DAY, -2));
  });
});

describe('a record in a second workout of the day', () => {
  it('is held against the morning’s sets too, and the evening’s closing does not name the morning’s record again', async () => {
    await logWorkout(addDays(DAY, -2), [[BENCH, 80, 8]]);
    const morning = await logWorkout(DAY, [[BENCH, 82.5, 8]], 9);
    // The morning beat what stood before the day.
    const first = (await loadSession(morning.id, DAY))!;
    const morningSet = first.exercises[0]!.sets[0]!;
    expect(first.exercises[0]!.marks[morningSet.id]).toEqual({ kind: 'record', by: { what: 'load', grams: 2500 } });
    expect((await loadWorkoutSummary(morning.id, DAY))!.exercises.map(({ best, says }) => [best?.set.id, says])).toEqual([
      [morningSet.id, { kind: 'record', by: { what: 'load', grams: 2500 } }],
    ]);

    // The evening: the same set again is nothing new; one more repetition is.
    const evening = await running(DAY, 18, [
      [BENCH, 82.5, 8],
      [BENCH, 82.5, 9],
    ]);
    const view = (await loadSession(evening.id, DAY))!;
    const [same, more] = view.exercises[0]!.sets;
    expect(view.exercises[0]!.marks[same!.id]).toBeUndefined();
    expect(view.exercises[0]!.marks[more!.id]).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
    const summary = (await loadWorkoutSummary(evening.id, DAY))!;
    expect(summary.exercises.map(({ best, says }) => [best?.set.id, says])).toEqual([[more!.id, { kind: 'record', by: { what: 'reps', reps: 1 } }]]);

    // Erfolge lists the day once, with its best set against what stood before the day.
    const facts = await loadAchievementFacts(DAY);
    expect(facts.records.map((record) => [record.date, record.set.id, record.by])).toEqual([[DAY, more!.id, { what: 'load', grams: 2500 }]]);
  });

  it('is none on the exercise’s first day, in whichever of its workouts (A7)', async () => {
    await logWorkout(DAY, [[BENCH, 60, 8]], 9);
    const evening = await running(DAY, 18, [[BENCH, 100, 8]]);
    const view = (await loadSession(evening.id, DAY))!;
    const set = view.exercises[0]!.sets[0]!;
    // Last time is the morning: the quiet note against its set, and no «Rekord».
    expect(view.exercises[0]!.marks).toEqual({ [set.id]: { kind: 'better', by: { what: 'load', grams: kg(40) } } });
    // The closing says how the evening went against the morning, and counts it.
    const summary = (await loadWorkoutSummary(evening.id, DAY))!;
    expect(summary.exercises.map(({ says }) => says)).toEqual([{ kind: 'better', by: { what: 'load', grams: kg(40) } }]);
    expect(summary.against).toEqual({ better: 1, of: 1 });
    expect((await loadAchievementFacts(DAY)).records).toEqual([]);
  });
});

describe('a day with two workouts counts once', () => {
  async function twoWorkouts(): Promise<{ morning: GymSessionRecord; evening: GymSessionRecord }> {
    // Three earlier days of the bench press, so the exercise has a trend from the day on.
    await logWorkout(addDays(START, 0), [[BENCH, 60, 8]]);
    await logWorkout(addDays(START, 2), [[BENCH, 60, 8]]);
    await logWorkout(addDays(START, 4), [[BENCH, 62.5, 8]]);
    const morning = await logWorkout(
      DAY,
      [
        [BENCH, 65, 8],
        [BENCH, 65, 6],
        [PULLDOWN, 50, 10],
      ],
      9,
    );
    const evening = await logWorkout(
      DAY,
      [
        [BENCH, 65, 7],
        [BENCH, 60, 10],
        [RAISE, 10, 12],
      ],
      18,
    );
    return { morning, evening };
  }

  it('for the week and the streak: one day', async () => {
    await twoWorkouts();
    const streak = await loadWeekStreak(DAY);
    expect(streak.thisWeek?.trainings).toBe(1);
    const achievements = await loadAchievements(DAY);
    expect(achievements.streak.thisWeek?.trainings).toBe(1);
    expect(achievements.streak.weeks.map((week) => week.trainings)).toEqual([3, 1]);
  });

  it('for the metric, the trend and the record: one exercise-day, the sets of both workouts together', async () => {
    await twoWorkouts();
    const overview = await loadGymOverview(DAY);
    const benchDays = overview.days.filter((day) => day.exerciseId === BENCH);
    expect(benchDays.map((day) => day.date)).toEqual([addDays(START, 0), addDays(START, 2), addDays(START, 4), DAY]);
    const day = benchDays[3]!;
    // The best three of the four working sets of the day: two of them the evening's.
    expect(day.counted).toBe(3);
    expect(day.value).toBe((kg(65) * 38 + kg(65) * 37 + kg(60) * 40) / 3);
    const trend = overview.trends.find((entry) => entry.exerciseId === BENCH)!;
    expect(trend.sessions).toBe(4);
    expect(overview.records.get(BENCH)?.date).toBe(DAY);
    // The work volume adds the day's sets of both workouts, in one week.
    const bench = overview.sets.filter((input) => input.exerciseId === BENCH && input.date === DAY);
    expect(bench).toHaveLength(1);
    expect(bench[0]!.sets).toHaveLength(4);
    const chest = bench[0]!.shares.find((share) => share.muscle === 'chest')!.share;
    const weeks = workVolumeByWeek(overview.sets).chest;
    const week = weeks[weeks.length - 1]!;
    expect(week.volume).toBe(((kg(65) * 8 + kg(65) * 6 + kg(65) * 7 + kg(60) * 10) * chest) / 100);
  });

  it('gives the same bits whatever order the rows come in (D150)', async () => {
    const { morning, evening } = await twoWorkouts();
    const sessions = await gymSessionsRepository.getAll();
    const sets = await gymSetsRepository.getAll();
    const places = workoutPlaces(sessions);
    const weights = await weightEntriesRepository.getAll();
    expect(weights).toEqual([]);
    const read = (order: typeof sets) => exerciseDayInputs(order, places, () => null);
    const metric = (await loadGymOverview(DAY)).metric;
    expect(metric).not.toBeNull();
    const reference = read(sets);
    // The sets of the day in the order they were done: the morning's, then the evening's.
    const ofDay = reference.ordered.filter((set) => set.date === DAY && set.exerciseId === BENCH);
    expect(ofDay.map((set) => [set.sessionId, set.order])).toEqual([
      [morning.id, 0],
      [morning.id, 1],
      [evening.id, 0],
      [evening.id, 1],
    ]);
    // Each set's place in the exercise-day is its place in the day, not in its workout.
    expect(reference.inputs.find((input) => input.date === DAY && input.exerciseId === BENCH)!.sets.map((set) => set.order)).toEqual([0, 1, 2, 3]);
    const derive = (order: typeof sets) =>
      canonicalJson(
        overviewOf({
          today: DAY,
          metric,
          sets: read(order).inputs,
          pauses: [],
          names: new Map(),
          awaitingBodyweight: [],
        }),
      );
    const expected = derive(sets);
    let seed = 7;
    for (let round = 0; round < 12; round += 1) {
      const shuffled = [...sets];
      for (let index = shuffled.length - 1; index > 0; index -= 1) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        const other = seed % (index + 1);
        [shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!];
      }
      expect(canonicalJson(read(shuffled))).toBe(canonicalJson(reference));
      expect(derive(shuffled)).toBe(expected);
    }
  });

  it('names of two sets at one score the earlier in the day, though the evening’s counts from 0 too', async () => {
    await logWorkout(addDays(DAY, -2), [[BENCH, 50, 8]]);
    // 70 × 20 and 100 × 5 score the same under the divisor 30: 70 × 50 = 100 × 35.
    await logWorkout(DAY, [[PULLDOWN, 50, 10], [PULLDOWN, 50, 10], [BENCH, 70, 20]], 9);
    await logWorkout(DAY, [[BENCH, 100, 5]], 18);
    const overview = await loadGymOverview(DAY);
    const record = overview.records.get(BENCH)!;
    expect([record.best.set.weightGrams, record.best.set.reps]).toEqual([kg(70), 20]);
  });

  it('takes the unit of the exercise from the latest workout’s latest set', async () => {
    freezeAt(DAY, 9);
    const morning = await createSession(DAY, DAY);
    for (let index = 0; index < 4; index += 1) {
      await addSet({ sessionId: morning.id, exerciseId: PULLDOWN, reps: 10, weightGrams: kg(50) }, DAY);
    }
    await addSet({ sessionId: morning.id, exerciseId: BENCH, reps: 5, weightGrams: kg(60), weightUnit: 'lb' }, DAY);
    freezeAt(DAY, 18);
    const evening = await createSession(DAY, DAY);
    await addSet({ sessionId: evening.id, exerciseId: BENCH, reps: 5, weightGrams: kg(60), weightUnit: 'kg' }, DAY);
    // The morning's set stands at place 4, the evening's at 0: the evening is the later.
    expect((await loadSession(evening.id, DAY))!.exercises.find((entry) => entry.exercise.id === BENCH)!.unit).toBe('kg');
    expect((await loadGymOverview(DAY)).units.get(BENCH)).toBe('kg');
  });

  it('takes the distribution of the day from its first set, in the order of its workouts', async () => {
    const own = await createExercise({ name: 'Eigene', muscles: ['back'] });
    freezeAt(DAY, 18);
    const evening = await createSession(DAY, DAY);
    // With the clock at nine, every set below is stored at one moment, each at place 0 of its workout.
    freezeAt(DAY, 9);
    // Stored in the evening's workout first, under one group …
    await addSet({ sessionId: evening.id, exerciseId: own.id, reps: 10, weightGrams: kg(40) }, DAY);
    await remapExercise(own.id, ['back', 'biceps'], ['back']);
    // … and in the morning's after it, under two: the morning is the day's first workout.
    const morning = await createSession(DAY, DAY);
    await addSet({ sessionId: morning.id, exerciseId: own.id, reps: 10, weightGrams: kg(40) }, DAY);
    for (let round = 0; round < 3; round += 1) {
      const day = (await loadGymOverview(DAY)).days.find((entry) => entry.exerciseId === own.id)!;
      expect(day.shares.map((share) => share.muscle).sort()).toEqual(['back', 'biceps']);
    }
  });
});
