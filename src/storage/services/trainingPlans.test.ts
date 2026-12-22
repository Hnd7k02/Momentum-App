import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { EXERCISE_CATALOGUE, catalogueRecords } from '../../core/gym/catalogue';
import { TRAINING_PLAN_KIND, TRAINING_PLAN_VERSION, type TrainingPlanRecord } from '../../core/model';
import { canonicalJson } from '../../testing/canonical';
import { closeDatabase, deleteDatabase } from '../db';
import { exercisesRepository, gymSessionsRepository, gymSetsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import { loadWeekStreak } from './trainingWeekService';
import {
  addSessionExercise,
  addSet,
  orderSessionExercises,
  recentExerciseIds,
  createExercise,
  draftFromPlan,
  ensureExerciseCatalogue,
  lastRecordedFor,
  loadDraftView,
  loadGymOverview,
  loadSession,
  loadWorkoutSummary,
  createSession,
  removeExerciseFromSession,
  runningSessionOn,
  restoreExercise,
  startSessionFromDraft,
  updateSet,
} from './gymService';
import {
  byLastStarted,
  createTrainingPlan,
  deleteTrainingPlan,
  duplicateTrainingPlan,
  getTrainingPlan,
  listTrainingPlans,
  planLastStarted,
  planLastWorkouts,
  restoreTrainingPlan,
  updateTrainingPlan,
} from './trainingPlanService';

/**
 * Training plans (WP2-1): the plan itself, the limit, the session that
 * comes from one, and the promise that the two never touch each other
 * again once the session exists.
 */

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

const MONDAY = '2026-03-02';
const kg = (value: number) => Math.round(value * 1000);

const PUSH = {
  name: 'Push A',
  exercises: [
    { exerciseId: 'ex_bench_press' },
    { exerciseId: 'ex_incline_press' },
    { exerciseId: 'ex_cable_lateral_raise' },
    { exerciseId: 'ex_triceps_pushdown' },
  ],
};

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

/* ── The catalogue on a device that already had one ─────────────────────── */

describe('the catalogue on an existing device', () => {
  it('adds the new ids and leaves the 29 existing records byte-identical', async () => {
    // A device seeded by iteration 2: the 29 old records, as they were.
    await deleteDatabase();
    freezeAt('2025-11-03');
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    const old = catalogueRecords('2025-11-03T08:00:00.000Z').filter((record) =>
      ['ex_bench_press', 'ex_squat', 'ex_dip', 'ex_pull_up', 'ex_wrist_curl'].includes(record.id),
    );
    await exercisesRepository.putMany(old);
    const before = canonicalJson(await exercisesRepository.getAll());

    freezeAt(MONDAY);
    await ensureExerciseCatalogue();
    const after = await exercisesRepository.getAll();
    expect(after).toHaveLength(EXERCISE_CATALOGUE.length);
    const untouched = after.filter((record) => old.some((entry) => entry.id === record.id));
    expect(canonicalJson(untouched)).toBe(before);
    // The new ones carry today's stamp, not the old device's.
    expect(after.find((record) => record.id === 'ex_lat_pulldown_wide')?.createdAt).toMatch(/^2026-03-02/);
  });
});

/* ── Plans ──────────────────────────────────────────────────────────────── */

describe('a training plan', () => {
  it('is created with the user’s name and a name snapshot per line', async () => {
    const plan = await createTrainingPlan(PUSH);
    expect(plan.kind).toBe(TRAINING_PLAN_KIND);
    expect(plan.version).toBe(TRAINING_PLAN_VERSION);
    expect(plan.name).toBe('Push A');
    expect(plan.exercises.map((line) => [line.exerciseId, line.name, line.order])).toEqual([
      ['ex_bench_press', 'Bench Press', 0],
      ['ex_incline_press', 'Incline Dumbbell Press', 1],
      ['ex_cable_lateral_raise', 'Cable Lateral Raise', 2],
      ['ex_triceps_pushdown', 'Triceps Pushdown', 3],
    ]);
    expect(await listTrainingPlans()).toHaveLength(1);
  });

  it('snapshots a custom exercise’s own name', async () => {
    const custom = await createExercise({ name: 'Zercher Squat', muscles: ['quadriceps', 'core'] });
    const plan = await createTrainingPlan({ name: 'Legs', exercises: [{ exerciseId: custom.id }] });
    expect(plan.exercises[0]?.name).toBe('Zercher Squat');
  });

  it('refuses an empty name or an empty list', async () => {
    await expect(createTrainingPlan({ name: '  ', exercises: PUSH.exercises })).rejects.toThrow();
    await expect(createTrainingPlan({ name: 'Push', exercises: [] })).rejects.toThrow();
    expect(await listTrainingPlans()).toHaveLength(0);
  });

  it('is renamed, reordered, extended and shortened by one write', async () => {
    const plan = await createTrainingPlan(PUSH);
    const next = await updateTrainingPlan(plan.id, {
      name: 'Push B',
      exercises: [
        { exerciseId: 'ex_triceps_pushdown' },
        { exerciseId: 'ex_bench_press' },
        { exerciseId: 'ex_dip' },
      ],
    });
    expect(next.name).toBe('Push B');
    expect(next.exercises.map((line) => line.exerciseId)).toEqual(['ex_triceps_pushdown', 'ex_bench_press', 'ex_dip']);
    expect(next.exercises.map((line) => line.order)).toEqual([0, 1, 2]);
    expect(next.createdAt).toBe(plan.createdAt);
  });

  it('is duplicated with its own id and deleted to free its slot', async () => {
    const plan = await createTrainingPlan(PUSH);
    const copy = await duplicateTrainingPlan(plan.id, 'Push A (Kopie)');
    expect(copy.id).not.toBe(plan.id);
    expect(copy.name).toBe('Push A (Kopie)');
    expect(copy.exercises).toEqual(plan.exercises);
    expect(await listTrainingPlans()).toHaveLength(2);
    await deleteTrainingPlan(plan.id);
    expect((await listTrainingPlans()).map((entry) => entry.id)).toEqual([copy.id]);
    expect(await getTrainingPlan(plan.id)).toBeUndefined();
  });
});

describe('a plan after WP4 block 4 (D239)', () => {
  it('may be emptied once it exists, and keeps its name — only a new one needs an exercise', async () => {
    const plan = await createTrainingPlan(PUSH);
    const emptied = await updateTrainingPlan(plan.id, { name: 'Push A', exercises: [] });
    expect(emptied.exercises).toEqual([]);
    expect((await getTrainingPlan(plan.id))?.name).toBe('Push A');
    // Its name is still needed.
    await expect(updateTrainingPlan(plan.id, { name: ' ', exercises: [] })).rejects.toThrow();
    await expect(createTrainingPlan({ name: 'Leer', exercises: [] })).rejects.toThrow();
  });

  it('comes back as itself after a deletion: the same record, never a re-add (D131)', async () => {
    const plan = await createTrainingPlan(PUSH);
    await deleteTrainingPlan(plan.id);
    expect(await listTrainingPlans()).toEqual([]);
    await restoreTrainingPlan(plan);
    expect(canonicalJson(await getTrainingPlan(plan.id))).toBe(canonicalJson(plan));
  });

  it('knows when a plan was last started from the sessions, and stores nothing of it', async () => {
    const push = await createTrainingPlan(PUSH);
    const pull = await createTrainingPlan({ name: 'Pull A', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    const never = await createTrainingPlan({ name: 'Beine', exercises: [{ exerciseId: 'ex_squat' }] });
    expect((await planLastStarted()).size).toBe(0);

    const first = await startSessionFromDraft(draftFromPlan(push), MONDAY);
    await addSet({ sessionId: first.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    freezeAt('2026-03-03');
    const second = await startSessionFromDraft(draftFromPlan(pull), '2026-03-03');
    await addSet({ sessionId: second.id, exerciseId: 'ex_lat_pulldown', reps: 8, weightGrams: kg(50) });

    const last = await planLastStarted();
    expect(last.get(push.id)).toBe(MONDAY);
    expect(last.get(pull.id)).toBe('2026-03-03');
    // Never started is no date — not an old one.
    expect(last.has(never.id)).toBe(false);
    expect(Object.keys((await getTrainingPlan(push.id))!)).not.toContain('lastStarted');

    // The chooser's order: the one started last first, a plan nobody started after them.
    expect(byLastStarted([never, push, pull], last).map((plan) => plan.name)).toEqual(['Pull A', 'Push A', 'Beine']);
  });

  it('lists the plans never started by the day they were made, those of one day in the order they were made', async () => {
    const made = async (name: string, day: string, hour: number) => {
      freezeAt(day, hour);
      return createTrainingPlan({ ...PUSH, name });
    };
    const push = await made('Push', MONDAY, 9);
    const pull = await made('Pull', MONDAY, 10);
    const legs = await made('Beine', MONDAY, 11);
    const later = await made('Ganzkörper', '2026-03-03', 9);
    expect(byLastStarted([pull, legs, later, push], new Map()).map((plan) => plan.name)).toEqual(['Ganzkörper', 'Push', 'Pull', 'Beine']);
  });

  it('puts the plan begun later first when two were started on one day (D250)', async () => {
    const push = await createTrainingPlan(PUSH);
    const pull = await createTrainingPlan({ name: 'Pull A', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    // Pull in the morning, Push in the evening: Push, made first, is the one begun last.
    freezeAt(MONDAY, 8);
    const morning = await startSessionFromDraft(draftFromPlan(pull), MONDAY);
    await addSet({ sessionId: morning.id, exerciseId: 'ex_lat_pulldown', reps: 8, weightGrams: kg(50) });
    freezeAt(MONDAY, 18);
    const evening = await startSessionFromDraft(draftFromPlan(push), MONDAY);
    await addSet({ sessionId: evening.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });

    const last = await planLastStarted();
    expect([last.get(push.id), last.get(pull.id)]).toEqual([MONDAY, MONDAY]);
    const workouts = await planLastWorkouts();
    expect([workouts.get(push.id)?.id, workouts.get(pull.id)?.id]).toEqual([evening.id, morning.id]);
    expect(byLastStarted([pull, push], last, workouts).map((plan) => plan.name)).toEqual(['Push A', 'Pull A']);
    expect(byLastStarted([push, pull], last, workouts).map((plan) => plan.name)).toEqual(['Push A', 'Pull A']);
    // Begun the other way round, the other way round.
    freezeAt(MONDAY, 20);
    const late = await startSessionFromDraft(draftFromPlan(pull), MONDAY);
    await addSet({ sessionId: late.id, exerciseId: 'ex_lat_pulldown', reps: 8, weightGrams: kg(50) });
    expect(byLastStarted([push, pull], await planLastStarted(), await planLastWorkouts()).map((plan) => plan.name)).toEqual(['Pull A', 'Push A']);
  });

  it('lists the exercises used last, latest first, each once', async () => {
    expect(await recentExerciseIds()).toEqual([]);
    const session = await createSession(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(80) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    freezeAt('2026-03-03');
    const next = await createSession('2026-03-03');
    await addSet({ sessionId: next.id, exerciseId: 'ex_lat_pulldown', reps: 8, weightGrams: kg(50) });
    const recent = await recentExerciseIds();
    expect(recent[0]).toBe('ex_lat_pulldown');
    expect([...recent].sort()).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_squat']);
    expect(await recentExerciseIds(1)).toEqual(['ex_lat_pulldown']);
  });
});

describe('the order of a planned workout (K9)', () => {
  it('is stored in the session’s own snapshot, and the plan keeps its order', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });

    await orderSessionExercises(session.id, ['ex_bench_press', 'ex_triceps_pushdown', 'ex_incline_press', 'ex_cable_lateral_raise']);
    const view = await loadSession(session.id);
    expect(view!.exercises.map((entry) => entry.exercise.id)).toEqual([
      'ex_bench_press',
      'ex_triceps_pushdown',
      'ex_incline_press',
      'ex_cable_lateral_raise',
    ]);
    expect(view!.session.exercises!.map((line) => line.order)).toEqual([0, 1, 2, 3]);
    // Every line is still there with its source.
    expect(view!.session.exercises!.every((line) => line.source === 'plan')).toBe(true);
    expect((await getTrainingPlan(plan.id))!.exercises.map((line) => line.exerciseId)).toEqual(PUSH.exercises.map((line) => line.exerciseId));
  });

  it('keeps a line the order does not name, after the named ones', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await orderSessionExercises(session.id, ['ex_triceps_pushdown', 'ex_bench_press']);
    expect((await loadSession(session.id))!.exercises.map((entry) => entry.exercise.id)).toEqual([
      'ex_triceps_pushdown',
      'ex_bench_press',
      'ex_incline_press',
      'ex_cable_lateral_raise',
    ]);
  });

  it('writes nothing for the order it already has, and gives a planned workout no second order', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    const before = canonicalJson(await gymSessionsRepository.get(session.id));
    await orderSessionExercises(session.id, PUSH.exercises.map((line) => line.exerciseId));
    expect(canonicalJson(await gymSessionsRepository.get(session.id))).toBe(before);

    // A planned workout says its order in its lines, and only there (D245).
    await orderSessionExercises(session.id, ['ex_triceps_pushdown', 'ex_bench_press']);
    expect((await gymSessionsRepository.get(session.id))!.exerciseOrder).toBeUndefined();
  });

  it('is refused on a day that can no longer be written, and changes nothing', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    const before = canonicalJson(await gymSessionsRepository.get(session.id));
    freezeAt('2026-03-20');
    await expect(orderSessionExercises(session.id, ['ex_triceps_pushdown', 'ex_bench_press'])).rejects.toThrow();
    expect(canonicalJson(await gymSessionsRepository.get(session.id))).toBe(before);
  });
});

describe('the order of a free workout (question 16, D245)', () => {
  const TUESDAY = '2026-03-03';
  const ids = async (sessionId: string) => (await loadSession(sessionId))!.exercises.map((entry) => entry.exercise.id);

  async function freeWorkout(): Promise<string> {
    freezeAt(TUESDAY);
    const free = await createSession(TUESDAY);
    await addSet({ sessionId: free.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(80) });
    await addSet({ sessionId: free.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSet({ sessionId: free.id, exerciseId: 'ex_pull_up', reps: 6, weightGrams: 0 });
    return free.id;
  }

  it('is the order the sets were added in until the day is given one, and the session says none', async () => {
    const id = await freeWorkout();
    expect(await ids(id)).toEqual(['ex_squat', 'ex_bench_press', 'ex_pull_up']);
    expect((await gymSessionsRepository.get(id))!.exerciseOrder).toBeUndefined();
  });

  it('is stored on the session and read back: the page, the closing and «Als Plan speichern» follow it', async () => {
    const id = await freeWorkout();
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    const stored = (await gymSessionsRepository.get(id))!;
    expect(stored.exerciseOrder).toEqual(['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    // A free workout gets no lines for it: it stays a session without a snapshot.
    expect(stored.exercises).toBeUndefined();
    expect(await ids(id)).toEqual(['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    expect((await loadWorkoutSummary(id))!.exercises.map((entry) => entry.exerciseId)).toEqual([
      'ex_pull_up',
      'ex_squat',
      'ex_bench_press',
    ]);
  });

  it('keeps nothing of an exercise without a set: a picked row is no fact (D128)', async () => {
    const id = await freeWorkout();
    await orderSessionExercises(id, ['ex_deadlift', 'ex_pull_up', 'ex_pull_up', 'ex_squat', 'ex_bench_press']);
    expect((await gymSessionsRepository.get(id))!.exerciseOrder).toEqual(['ex_pull_up', 'ex_squat', 'ex_bench_press']);
  });

  it('shows an exercise the order does not name after the named ones, as its sets were added', async () => {
    const id = await freeWorkout();
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    await addSet({ sessionId: id, exerciseId: 'ex_deadlift', reps: 5, weightGrams: kg(100) });
    await addSet({ sessionId: id, exerciseId: 'ex_barbell_row', reps: 8, weightGrams: kg(50) });
    expect(await ids(id)).toEqual(['ex_pull_up', 'ex_squat', 'ex_bench_press', 'ex_deadlift', 'ex_barbell_row']);
  });

  it('writes nothing for the order it already has', async () => {
    const id = await freeWorkout();
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    const before = canonicalJson(await gymSessionsRepository.get(id));
    freezeAt(TUESDAY, 11);
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    expect(canonicalJson(await gymSessionsRepository.get(id))).toBe(before);
  });

  it('forgets an exercise whose sets went, and takes it back where the page puts it', async () => {
    const id = await freeWorkout();
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    const removed = await removeExerciseFromSession(id, 'ex_squat');
    // What the page tells the session after the removal …
    await orderSessionExercises(id, ['ex_pull_up', 'ex_bench_press']);
    expect((await gymSessionsRepository.get(id))!.exerciseOrder).toEqual(['ex_pull_up', 'ex_bench_press']);
    // … and after «Rückgängig», with the row back in its place.
    await restoreExercise(id, removed.sets, removed.line, TUESDAY, removed.session);
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    expect(await ids(id)).toEqual(['ex_pull_up', 'ex_squat', 'ex_bench_press']);
  });

  it('comes back with a session that went with its last set (D137)', async () => {
    freezeAt(TUESDAY);
    const free = await createSession(TUESDAY);
    await addSet({ sessionId: free.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(80) });
    await orderSessionExercises(free.id, ['ex_squat']);
    const removed = await removeExerciseFromSession(free.id, 'ex_squat');
    expect(await gymSessionsRepository.get(free.id)).toBeUndefined();
    await restoreExercise(free.id, removed.sets, removed.line, TUESDAY, removed.session);
    expect((await gymSessionsRepository.get(free.id))!.exerciseOrder).toEqual(['ex_squat']);
  });

  it('is refused on a day that can no longer be written, and changes nothing', async () => {
    const id = await freeWorkout();
    const before = canonicalJson(await gymSessionsRepository.get(id));
    freezeAt('2026-03-20');
    await expect(orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press'])).rejects.toThrow();
    expect(canonicalJson(await gymSessionsRepository.get(id))).toBe(before);
  });

  it('enters nothing that is derived: the same sets rate the same in any order', async () => {
    const id = await freeWorkout();
    const before = canonicalJson(await loadGymOverview(TUESDAY));
    await orderSessionExercises(id, ['ex_pull_up', 'ex_squat', 'ex_bench_press']);
    expect(canonicalJson(await loadGymOverview(TUESDAY))).toBe(before);
  });
});

describe('how many plans there may be (O7)', () => {
  it('has no limit: a sixth is saved like the first, and so is a duplicate', async () => {
    for (let index = 0; index < 6; index += 1) {
      await createTrainingPlan({ name: `Plan ${index + 1}`, exercises: [{ exerciseId: 'ex_squat' }] });
    }
    await expect(createTrainingPlan(PUSH)).resolves.toBeDefined();
    const [first] = await listTrainingPlans();
    await expect(duplicateTrainingPlan(first!.id)).resolves.toBeDefined();
    expect(await listTrainingPlans()).toHaveLength(8);
  });
});

/* ── From a plan to a session ───────────────────────────────────────────── */

describe('opening a plan', () => {
  it('writes nothing until the first set is saved', async () => {
    const plan = await createTrainingPlan(PUSH);
    const draft = draftFromPlan(plan);
    const view = await loadDraftView(draft, MONDAY);
    expect(view.exercises.map((entry) => entry.exercise.id)).toEqual(
      PUSH.exercises.map((line) => line.exerciseId),
    );
    expect(view.exercises.every((entry) => entry.sets.length === 0 && entry.source === 'plan')).toBe(true);
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    expect(await gymSetsRepository.getAll()).toEqual([]);
    // The week counts no workout, so nothing has been credited.
    expect((await loadWeekStreak(MONDAY)).thisWeek?.trainings).toBe(0);
  });

  it('persists the session with its own snapshot when the first set is saved', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    const stored = (await gymSessionsRepository.get(session.id))!;
    expect(stored.planId).toBe(plan.id);
    expect(stored.exercises).toEqual([
      { exerciseId: 'ex_bench_press', name: 'Bench Press', order: 0, source: 'plan' },
      { exerciseId: 'ex_incline_press', name: 'Incline Dumbbell Press', order: 1, source: 'plan' },
      { exerciseId: 'ex_cable_lateral_raise', name: 'Cable Lateral Raise', order: 2, source: 'plan' },
      { exerciseId: 'ex_triceps_pushdown', name: 'Triceps Pushdown', order: 3, source: 'plan' },
    ]);
    // The session renders every plan exercise, with or without a set.
    const view = (await loadSession(session.id))!;
    expect(view.exercises.map((entry) => [entry.exercise.id, entry.sets.length])).toEqual([
      ['ex_bench_press', 1],
      ['ex_incline_press', 0],
      ['ex_cable_lateral_raise', 0],
      ['ex_triceps_pushdown', 0],
    ]);
    expect((await loadWeekStreak(MONDAY)).thisWeek?.trainings).toBe(1);
  });

  it('begins a workout of its own beside the day’s free one, and never writes into it (D250)', async () => {
    const free = await createSession(MONDAY);
    await addSet({ sessionId: free.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(100) });
    const plan = await createTrainingPlan(PUSH);
    freezeAt(MONDAY, 18);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    expect(session.id).not.toBe(free.id);
    expect((await gymSessionsRepository.listByDate(MONDAY)).map((entry) => entry.id)).toEqual([free.id, session.id]);
    // The free workout is what it was: no plan, no lines.
    const untouched = (await gymSessionsRepository.get(free.id))!;
    expect(untouched.planId).toBeNull();
    expect(untouched.exercises).toBeUndefined();
    expect(session.planId).toBe(plan.id);
    expect(session.exercises?.map((entry) => entry.exerciseId)).toEqual(PUSH.exercises.map((line) => line.exerciseId));
  });

  it('never overwrites a snapshot a session already has: a second plan of the day is a workout of its own', async () => {
    const push = await createTrainingPlan(PUSH);
    const legs = await createTrainingPlan({ name: 'Legs', exercises: [{ exerciseId: 'ex_squat' }] });
    const first = await startSessionFromDraft(draftFromPlan(push), MONDAY);
    freezeAt(MONDAY, 18);
    const again = await startSessionFromDraft(draftFromPlan(legs), MONDAY);
    expect(again.id).not.toBe(first.id);
    const stored = (await gymSessionsRepository.get(first.id))!;
    expect(stored.exercises?.map((entry) => entry.exerciseId)).toEqual(PUSH.exercises.map((line) => line.exerciseId));
    expect(stored.planId).toBe(push.id);
    expect(again.exercises?.map((entry) => entry.exerciseId)).toEqual(['ex_squat']);
    expect(again.planId).toBe(legs.id);
  });
});

/* ── Referential integrity ──────────────────────────────────────────────── */

describe('a session started from a plan', () => {
  async function logged(): Promise<{ plan: TrainingPlanRecord; sessionId: string; record: string; view: string }> {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(62.5) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_incline_press', reps: 10, weightGrams: kg(24) });
    const record = canonicalJson(await gymSessionsRepository.get(session.id));
    const view = canonicalJson(await loadSession(session.id));
    return { plan, sessionId: session.id, record, view };
  }

  it('is unchanged when the plan is edited, reordered, renamed and deleted', async () => {
    const { plan, sessionId, record, view } = await logged();
    const sets = canonicalJson(await gymSetsRepository.listBySession(sessionId));

    await updateTrainingPlan(plan.id, {
      name: 'Push A',
      exercises: [{ exerciseId: 'ex_bench_press' }, { exerciseId: 'ex_dip' }],
    });
    expect(canonicalJson(await gymSessionsRepository.get(sessionId))).toBe(record);
    expect(canonicalJson(await loadSession(sessionId))).toBe(view);

    await updateTrainingPlan(plan.id, {
      name: 'Push A',
      exercises: [{ exerciseId: 'ex_dip' }, { exerciseId: 'ex_bench_press' }],
    });
    expect(canonicalJson(await gymSessionsRepository.get(sessionId))).toBe(record);
    expect(canonicalJson(await loadSession(sessionId))).toBe(view);

    await updateTrainingPlan(plan.id, {
      name: 'Umbenannt',
      exercises: [{ exerciseId: 'ex_dip' }, { exerciseId: 'ex_bench_press' }],
    });
    expect(canonicalJson(await gymSessionsRepository.get(sessionId))).toBe(record);
    expect(canonicalJson(await loadSession(sessionId))).toBe(view);

    await deleteTrainingPlan(plan.id);
    expect(await getTrainingPlan(plan.id)).toBeUndefined();
    expect(canonicalJson(await gymSessionsRepository.get(sessionId))).toBe(record);
    expect(canonicalJson(await loadSession(sessionId))).toBe(view);
    expect(canonicalJson(await gymSetsRepository.listBySession(sessionId))).toBe(sets);
  });

  it('still renders when the exercise record itself is gone, from its own snapshot', async () => {
    const { sessionId } = await logged();
    await exercisesRepository.remove('ex_cable_lateral_raise');
    const view = (await loadSession(sessionId))!;
    const entry = view.exercises.find((item) => item.exercise.id === 'ex_cable_lateral_raise')!;
    expect(entry.exercise.name).toBe('Cable Lateral Raise');
    expect(entry.source).toBe('plan');
  });
});

/* ── Extras ─────────────────────────────────────────────────────────────── */

describe('an extra exercise during a planned session', () => {
  it('lands in the session snapshot and never in the plan', async () => {
    const plan = await createTrainingPlan(PUSH);
    const planBefore = canonicalJson(await getTrainingPlan(plan.id));
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSessionExercise(session.id, 'ex_face_pull');
    await addSet({ sessionId: session.id, exerciseId: 'ex_face_pull', reps: 15, weightGrams: kg(20) });

    const stored = (await gymSessionsRepository.get(session.id))!;
    expect(stored.exercises?.[stored.exercises.length - 1]).toEqual({ exerciseId: 'ex_face_pull', name: 'Face Pulls', order: 4, source: 'extra' });
    expect(canonicalJson(await getTrainingPlan(plan.id))).toBe(planBefore);
    const view = (await loadSession(session.id))!;
    expect(view.exercises[view.exercises.length - 1]?.source).toBe('extra');
  });

  it('is added once, however often the call is repeated', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSessionExercise(session.id, 'ex_face_pull');
    await addSessionExercise(session.id, 'ex_face_pull');
    await addSessionExercise(session.id, 'ex_bench_press');
    expect((await gymSessionsRepository.get(session.id))!.exercises).toHaveLength(5);
  });

  it('stands directly after the exercise it was added at, and at the end where that is not in the session', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    const lines = async () => (await gymSessionsRepository.get(session.id))!.exercises!.map((entry) => [entry.exerciseId, entry.order, entry.source]);
    const [first, ...rest] = await lines();
    await addSessionExercise(session.id, 'ex_face_pull', undefined, first![0] as string);
    expect(await lines()).toEqual([first, ['ex_face_pull', 1, 'extra'], ...rest.map(([id, order, source]) => [id, (order as number) + 1, source])]);
    await addSessionExercise(session.id, 'ex_plank', undefined, 'ex_squat');
    expect((await lines()).map(([id]) => id).slice(-1)).toEqual(['ex_plank']);
  });

  it('is removed from the snapshot with its sets, and the plan stays whole', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_incline_press', reps: 8, weightGrams: kg(24) });
    await removeExerciseFromSession(session.id, 'ex_incline_press');
    // The bench press keeps the session (an emptied one would go, D137).
    const stored = (await gymSessionsRepository.get(session.id))!;
    expect(stored.exercises?.map((entry) => [entry.exerciseId, entry.order])).toEqual([
      ['ex_bench_press', 0],
      ['ex_cable_lateral_raise', 1],
      ['ex_triceps_pushdown', 2],
    ]);
    expect((await getTrainingPlan(plan.id))!.exercises).toHaveLength(4);
  });
});

/* ── Idempotency ────────────────────────────────────────────────────────── */

describe('idempotency', () => {
  it('starting a planned workout writes one snapshot, each line once — and a second start is a workout of its own (D250)', async () => {
    const plan = await createTrainingPlan(PUSH);
    const draft = draftFromPlan(plan);
    const first = await startSessionFromDraft(draft, MONDAY);
    expect(await gymSessionsRepository.getAll()).toHaveLength(1);
    expect(first.exercises).toHaveLength(4);
    expect(new Set(first.exercises!.map((entry) => entry.exerciseId)).size).toBe(4);
    // A retry of one opening is the screen's to prevent: it holds the
    // session's id from its first set on. A second start is a second workout.
    freezeAt(MONDAY, 18);
    const second = await startSessionFromDraft(draft, MONDAY);
    expect(second.id).not.toBe(first.id);
    expect(await gymSessionsRepository.getAll()).toHaveLength(2);
    expect(second.exercises).toEqual(first.exercises);
    expect((await gymSessionsRepository.get(first.id))!.exercises).toEqual(first.exercises);
  });

  it('repeating a set mutation leaves one set with one value', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    const set = await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await updateSet(set.id, { weightGrams: kg(62.5) });
    await updateSet(set.id, { weightGrams: kg(62.5) });
    const sets = await gymSetsRepository.listBySession(session.id);
    expect(sets).toHaveLength(1);
    expect(sets[0]?.weightGrams).toBe(62500);
    expect(sets[0]?.id).toBe(set.id);
  });

  it('reloading after one set continues the same session with the remaining plan lines', async () => {
    const plan = await createTrainingPlan(PUSH);
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });

    // A reload: the screen finds today's running workout and reopens it.
    await closeDatabase();
    expect((await runningSessionOn(MONDAY))?.id).toBe(session.id);
    const view = (await loadSession(session.id))!;
    expect(view.exercises.map((entry) => [entry.exercise.id, entry.sets.length])).toEqual([
      ['ex_bench_press', 1],
      ['ex_incline_press', 0],
      ['ex_cable_lateral_raise', 0],
      ['ex_triceps_pushdown', 0],
    ]);

    // Logging continues on the same rows.
    await addSet({ sessionId: session.id, exerciseId: 'ex_incline_press', reps: 10, weightGrams: kg(24) });
    expect(await gymSessionsRepository.getAll()).toHaveLength(1);
    expect(await gymSetsRepository.getAll()).toHaveLength(2);
    expect((await gymSessionsRepository.get(session.id))!.exercises).toHaveLength(4);
  });
});

/* ── Last time ──────────────────────────────────────────────────────────── */

describe('what the user did last time', () => {
  it('reads the most recent earlier day, in set order, and never the session on screen', async () => {
    // Set up a week earlier, so those days can be logged as they happen.
    await deleteDatabase();
    freezeAt('2026-02-20');
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    await ensureExerciseCatalogue();
    freezeAt('2026-02-23');
    const earlier = await createSession('2026-02-23');
    await addSet({ sessionId: earlier.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(55) });
    await addSet({ sessionId: earlier.id, exerciseId: 'ex_bench_press', reps: 6, weightGrams: kg(57.5) });
    freezeAt('2026-02-25');
    const later = await createSession('2026-02-25');
    await addSet({ sessionId: later.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(60) });
    await addSet({ sessionId: later.id, exerciseId: 'ex_bench_press', reps: 0, weightGrams: kg(60) });

    freezeAt(MONDAY);
    const plan = await createTrainingPlan(PUSH);
    const draft = await loadDraftView(draftFromPlan(plan), MONDAY);
    expect(draft.exercises[0]?.lastRecorded).toEqual({
      date: '2026-02-25',
      sets: [{ reps: 8, weightGrams: 60000, weightUnit: 'kg' }],
    });
    expect(draft.exercises[1]?.lastRecorded).toBeNull();

    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: kg(62.5) });
    expect(await lastRecordedFor('ex_bench_press', session.id, MONDAY)).toEqual({
      date: '2026-02-25',
      sets: [{ reps: 8, weightGrams: 60000, weightUnit: 'kg' }],
    });
    const view = (await loadSession(session.id))!;
    expect(view.exercises[0]?.lastRecorded?.date).toBe('2026-02-25');
  });
});
