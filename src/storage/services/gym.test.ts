import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import type { MuscleGroup } from '../../core/model';
import { EXERCISE_CATALOGUE, catalogueRecords } from '../../core/gym/catalogue';
import { closeDatabase, deleteDatabase } from '../db';
import { exercisesRepository, gymSessionsRepository, gymSetsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import { EditWindowError } from './writeRule';
import {
  addSet,
  BuiltInExerciseError,
  createExercise,
  ensureExerciseCatalogue,
  exerciseHistory,
  ExerciseGroupsError,
  loadGymOverview,
  loadSession,
  createSession,
  remapExercise,
  removeExerciseFromSession,
  removeSet,
  updateSet,
} from './gymService';

/**
 * Gym end to end: the catalogue, a session, its sets, and the history
 * derived from them.
 */

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

const MONDAY = '2026-03-02';

/** The ids block 7D adds (D171): every entry after the 49 that were there before it. */
const BLOCK_7D_IDS = new Set([
  'ex_chest_press_machine', 'ex_pec_deck', 'ex_cable_chest_press', 'ex_high_to_low_cable_fly', 'ex_dumbbell_bench_press', 'ex_dumbbell_fly',
  'ex_incline_bench_press', 'ex_decline_bench_press', 'ex_smith_machine_bench_press', 'ex_seated_row_machine', 'ex_back_extension_machine',
  'ex_chin_up', 'ex_inverted_row', 'ex_hyperextension', 'ex_one_arm_dumbbell_row', 'ex_t_bar_row', 'ex_dumbbell_shrug', 'ex_barbell_shrug',
  'ex_shoulder_press_machine', 'ex_lateral_raise_machine', 'ex_cable_reverse_fly', 'ex_pike_push_up', 'ex_dumbbell_shoulder_press',
  'ex_arnold_press', 'ex_dumbbell_reverse_fly', 'ex_upright_row', 'ex_cable_curl', 'ex_bayesian_cable_curl', 'ex_rope_hammer_curl', 'ex_barbell_curl', 'ex_ez_bar_curl',
  'ex_concentration_curl', 'ex_bar_pushdown', 'ex_triceps_extension_machine', 'ex_seated_dip_machine', 'ex_bench_dip', 'ex_close_grip_push_up',
  'ex_close_grip_bench_press', 'ex_dumbbell_overhead_extension', 'ex_triceps_kickback', 'ex_hack_squat', 'ex_smith_machine_squat',
  'ex_bodyweight_squat', 'ex_front_squat', 'ex_goblet_squat', 'ex_bulgarian_split_squat', 'ex_lunge', 'ex_step_up', 'ex_hip_thrust_machine',
  'ex_seated_leg_curl', 'ex_cable_glute_kickback', 'ex_cable_pull_through', 'ex_glute_bridge', 'ex_nordic_hamstring_curl',
  'ex_dumbbell_romanian_deadlift', 'ex_good_morning', 'ex_kettlebell_swing', 'ex_leg_press_calf_raise', 'ex_donkey_calf_raise',
  'ex_smith_machine_calf_raise', 'ex_bodyweight_calf_raise', 'ex_single_leg_calf_raise', 'ex_dumbbell_calf_raise',
  'ex_seated_dumbbell_calf_raise', 'ex_barbell_calf_raise', 'ex_ab_crunch_machine', 'ex_rotary_torso_machine', 'ex_cable_woodchop',
  'ex_pallof_press', 'ex_crunch', 'ex_reverse_crunch', 'ex_bicycle_crunch', 'ex_sit_up', 'ex_lying_leg_raise', 'ex_russian_twist',
  'ex_ab_wheel_rollout', 'ex_dumbbell_side_bend', 'ex_cable_wrist_curl', 'ex_cable_reverse_curl', 'ex_dumbbell_reverse_wrist_curl',
  'ex_barbell_wrist_curl', 'ex_barbell_reverse_wrist_curl', 'ex_barbell_reverse_curl', 'ex_wrist_roller', 'ex_ez_bar_reverse_curl',
]);
const kg = (value: number) => Math.round(value * 1000);

/**
 * A set's score under the metric (K1, D219): `load × (30 + reps)`. A device
 * carries that metric from its first day.
 */
const score = (reps: number, grams: number) => grams * (30 + reps);

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(MONDAY);
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the exercise catalogue', () => {
  it('seeds the built-ins once', async () => {
    const first = await ensureExerciseCatalogue();
    const again = await ensureExerciseCatalogue();
    expect(first).toHaveLength(EXERCISE_CATALOGUE.length);
    expect(again).toHaveLength(EXERCISE_CATALOGUE.length);
  });

  it('gives every built-in a stable, readable id', async () => {
    await ensureExerciseCatalogue();
    const stored = await exercisesRepository.get('ex_bench_press');
    expect(stored?.name).toBe('Bench Press');
    expect(stored?.builtIn).toBe(true);
    // Ids are permanent and unique: history joins on them.
    const ids = EXERCISE_CATALOGUE.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('states every muscle group explicitly, never inferring one', async () => {
    await ensureExerciseCatalogue();
    for (const entry of EXERCISE_CATALOGUE) {
      expect(entry.muscles.length, entry.id).toBeGreaterThan(0);
    }
    // Deadlift reaches three groups, and says so.
    expect((await exercisesRepository.get('ex_deadlift'))?.muscles).toEqual([
      'back',
      'hamstringsGlutes',
      'forearms',
    ]);
    // And it says which of them are primary, rather than leaving it to the
    // order they happen to be listed in (D92).
    expect((await exercisesRepository.get('ex_deadlift'))?.primaryMuscles).toEqual([
      'back',
      'hamstringsGlutes',
    ]);
    for (const entry of EXERCISE_CATALOGUE) {
      expect(entry.primary.length, entry.id).toBeGreaterThan(0);
      for (const muscle of entry.primary) expect(entry.muscles, entry.id).toContain(muscle);
    }
  });

  it('never overwrites an exercise the user has renamed', async () => {
    await ensureExerciseCatalogue();
    const original = (await exercisesRepository.get('ex_bench_press'))!;
    await exercisesRepository.put({ ...original, name: 'Flachbankdrücken' });
    await ensureExerciseCatalogue();
    expect((await exercisesRepository.get('ex_bench_press'))?.name).toBe('Flachbankdrücken');
  });

  it('brings the entries of block 7D to a device that holds the 49 before it, and leaves those 49 as they were', async () => {
    // A device seeded before block 7D: the 49 entries as that build wrote
    // them, on its own day, and one of them renamed by its user since.
    // The six of WP4 block 4 (D239) came later still.
    const block4 = new Set(['ex_muscle_up', 'ex_side_plank', 'ex_hollow_hold', 'ex_l_sit', 'ex_wall_sit', 'ex_dead_hang']);
    const ids49 = new Set(EXERCISE_CATALOGUE.map((entry) => entry.id).filter((id) => !BLOCK_7D_IDS.has(id) && !block4.has(id)));
    expect(ids49.size).toBe(49);
    const before = catalogueRecords('2026-01-05T08:00:00.000Z').filter((record) => ids49.has(record.id));
    const renamed = { ...before.find((record) => record.id === 'ex_lat_pulldown')!, name: 'Latzug breit', updatedAt: '2026-02-01T08:00:00.000Z' };
    const stored = before.map((record) => (record.id === renamed.id ? renamed : record));
    await exercisesRepository.putMany(stored);
    const bytes = JSON.stringify([...(await exercisesRepository.getAll())].sort((a, b) => a.id.localeCompare(b.id)));

    const after = await ensureExerciseCatalogue();

    expect(after).toHaveLength(EXERCISE_CATALOGUE.length);
    const all = await exercisesRepository.getAll();
    for (const id of [...BLOCK_7D_IDS, ...block4]) expect(all.some((record) => record.id === id), id).toBe(true);
    // The 49 byte for byte, the renamed one with its user's name.
    const old = all.filter((record) => ids49.has(record.id)).sort((a, b) => a.id.localeCompare(b.id));
    expect(JSON.stringify(old)).toBe(bytes);
    expect(old.find((record) => record.id === 'ex_lat_pulldown')?.name).toBe('Latzug breit');
    // A new entry is written as the catalogue has it, on the day it arrives.
    const chestPress = all.find((record) => record.id === 'ex_chest_press_machine')!;
    expect(chestPress).toMatchObject({ name: 'Chest Press Machine', muscles: ['chest', 'triceps', 'shoulders'], primaryMuscles: ['chest'], builtIn: true, loadType: 'external' });
    expect(chestPress.createdAt.slice(0, 10)).toBe(MONDAY);
  });

  it('lets the user add one, with the groups they chose', async () => {
    const created = await createExercise({ name: 'Zercher Squat', muscles: ['quadriceps', 'core'] });
    expect(created.builtIn).toBe(false);
    expect(created.muscles).toEqual(['quadriceps', 'core']);
    // Where none is named, the first group is the primary one.
    expect(created.primaryMuscles).toEqual(['quadriceps']);
    expect(created.id).not.toBe('Zercher Squat');
  });

  it('refuses a choice of groups the rule has no distribution for (O4)', async () => {
    const before = (await exercisesRepository.getAll()).length;
    // Two primary groups, four groups, a primary one that is not among them.
    await expect(
      createExercise({ name: 'A', muscles: ['back', 'biceps'], primaryMuscles: ['back', 'biceps'] }),
    ).rejects.toThrow(ExerciseGroupsError);
    await expect(
      createExercise({ name: 'B', muscles: ['back', 'biceps', 'forearms', 'core'], primaryMuscles: ['back'] }),
    ).rejects.toThrow(ExerciseGroupsError);
    await expect(createExercise({ name: 'C', muscles: ['back'], primaryMuscles: ['chest'] })).rejects.toThrow(
      ExerciseGroupsError,
    );
    await expect(createExercise({ name: 'D', muscles: [] })).rejects.toThrow(ExerciseGroupsError);
    // Nothing was stored for any of them.
    expect((await exercisesRepository.getAll()).length).toBe(before);
  });

  it('remaps an exercise of the user\'s within the same rule, and never a built-in one', async () => {
    await ensureExerciseCatalogue();
    const own = await createExercise({ name: 'Eigene', muscles: ['back'] });
    const remapped = await remapExercise(own.id, ['back', 'biceps'], ['back']);
    expect(remapped?.muscles).toEqual(['back', 'biceps']);
    await expect(remapExercise(own.id, ['back', 'biceps'], ['back', 'biceps'])).rejects.toThrow(ExerciseGroupsError);
    expect((await exercisesRepository.get(own.id))?.primaryMuscles).toEqual(['back']);
    await expect(remapExercise('ex_bench_press', ['chest'], ['chest'])).rejects.toThrow(BuiltInExerciseError);
  });
});

describe('logging a session', () => {
  it('begins a workout of its own every time: a day can hold more than one (D250)', async () => {
    const first = await createSession(MONDAY);
    freezeAt(MONDAY, 18);
    const again = await createSession(MONDAY);
    expect(again.id).not.toBe(first.id);
    // In the order they began, the earlier one untouched.
    expect((await gymSessionsRepository.listByDate(MONDAY)).map((session) => session.id)).toEqual([first.id, again.id]);
    expect(await gymSessionsRepository.get(first.id)).toEqual(first);
  });

  it('records the muscle groups the exercise had when the set was logged', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    const set = await addSet({
      sessionId: session.id,
      exerciseId: 'ex_deadlift',
      reps: 5,
      weightGrams: kg(100),
    });
    // The catalogue's distribution, in whole percents (K2, D220) — on the set,
    // so nothing that happens to the exercise later can change what it counts for.
    expect(set.shares).toEqual([
      { muscle: 'back', share: 40 },
      { muscle: 'hamstringsGlutes', share: 45 },
      { muscle: 'forearms', share: 15 },
    ]);
    // The load type travels with the set for the same reason.
    expect(set.loadType).toBe('external');
    // And nothing of the roles it was read from before block 2a.
    expect(set).not.toHaveProperty('muscles');
    expect(set).not.toHaveProperty('primaryMuscles');
  });

  it('records the distribution of an exercise of the user\'s by the rule (O4)', async () => {
    const session = await createSession(MONDAY);
    const log = async (muscles: MuscleGroup[], primary?: MuscleGroup[]) => {
      const exercise = await createExercise({ name: `Eigene ${muscles.join(' ')}`, muscles, primaryMuscles: primary });
      return (await addSet({ sessionId: session.id, exerciseId: exercise.id, reps: 8, weightGrams: kg(20) })).shares;
    };
    expect(await log(['core'])).toEqual([{ muscle: 'core', share: 100 }]);
    expect(await log(['quadriceps', 'core'])).toEqual([
      { muscle: 'quadriceps', share: 70 },
      { muscle: 'core', share: 30 },
    ]);
    // The primary one leads, wherever it stood in the choice.
    expect(await log(['forearms', 'back', 'biceps'], ['back'])).toEqual([
      { muscle: 'back', share: 60 },
      { muscle: 'forearms', share: 20 },
      { muscle: 'biceps', share: 20 },
    ]);
  });

  it('groups sets under their exercise, in the order they were added', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    for (const [exerciseId, reps, weight] of [
      ['ex_bench_press', 10, 50],
      ['ex_bench_press', 8, 70],
      ['ex_squat', 5, 100],
    ] as const) {
      await addSet({ sessionId: session.id, exerciseId, reps, weightGrams: kg(weight) });
    }
    const view = await loadSession(session.id);
    expect(view?.exercises.map((entry) => entry.exercise.id)).toEqual([
      'ex_bench_press',
      'ex_squat',
    ]);
    expect(view?.exercises[0]?.sets).toHaveLength(2);
    // The best working set is 8 × 70, by the strength score (70 × 38 against
    // 50 × 40) — and it is the set the view names.
    expect(view?.exercises[0]?.bestScore).toBe(score(8, kg(70)));
    expect(view?.exercises[0]?.bestSetId).toBe(view?.exercises[0]?.sets[1]?.id);
  });

  it('edits and removes a set', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    const set = await addSet({
      sessionId: session.id,
      exerciseId: 'ex_squat',
      reps: 5,
      weightGrams: kg(100),
    });
    await updateSet(set.id, { weightGrams: kg(110) });
    expect((await gymSetsRepository.get(set.id))?.weightGrams).toBe(kg(110));
    await removeSet(set.id);
    expect(await gymSetsRepository.get(set.id)).toBeUndefined();
  });

  it('removes a whole exercise and every set of it', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(100) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(105) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_plank', reps: 0, weightGrams: 0, seconds: 60 });
    await removeExerciseFromSession(session.id, 'ex_squat');
    const view = await loadSession(session.id);
    expect(view?.exercises.map((entry) => entry.exercise.id)).toEqual(['ex_plank']);
  });
});

describe('the edit window, which Gym does not get its own version of', () => {
  it('lets a set be changed for seven days, and not on the eighth (D133, K11)', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    const set = await addSet({
      sessionId: session.id,
      exerciseId: 'ex_squat',
      reps: 5,
      weightGrams: kg(100),
    });
    // Tuesday: Monday is yesterday.
    freezeAt('2026-03-03');
    await expect(updateSet(set.id, { reps: 6 })).resolves.toBeDefined();
    // Monday of the next week: seven days back, still.
    freezeAt('2026-03-09');
    await expect(updateSet(set.id, { reps: 7 })).resolves.toBeDefined();
    // The Tuesday after: no longer.
    freezeAt('2026-03-10');
    await expect(updateSet(set.id, { reps: 8 })).rejects.toThrow(EditWindowError);
  });

  it('refuses once that week has passed', async () => {
    await ensureExerciseCatalogue();
    const session = await createSession(MONDAY);
    const set = await addSet({
      sessionId: session.id,
      exerciseId: 'ex_squat',
      reps: 5,
      weightGrams: kg(100),
    });
    freezeAt('2026-03-16');
    await expect(updateSet(set.id, { reps: 6 })).rejects.toThrow(EditWindowError);
    await expect(removeSet(set.id)).rejects.toThrow(EditWindowError);
    await expect(
      addSet({ sessionId: session.id, exerciseId: 'ex_squat', reps: 5, weightGrams: kg(100) }),
    ).rejects.toThrow(EditWindowError);
    // And the session reports itself as closed rather than silently failing.
    expect((await loadSession(session.id))?.editable).toBe(false);
  });
});

describe('the replay over sets', () => {
  /** Logs one exercise on one day. */
  async function log(date: string, exerciseId: string, sets: [number, number][]) {
    freezeAt(date);
    const session = await createSession(date);
    for (const [reps, weight] of sets) {
      await addSet({ sessionId: session.id, exerciseId, reps, weightGrams: kg(weight) });
    }
  }

  it('produces one value per exercise per day: the mean of its best three working sets (K1)', async () => {
    await ensureExerciseCatalogue();
    await log(MONDAY, 'ex_bench_press', [
      [10, 10],
      [8, 15],
      [6, 20],
      [12, 5],
    ]);
    const overview = await loadGymOverview(MONDAY);
    expect(overview.days).toHaveLength(1);
    const day = overview.days[0]!;
    // Four working sets, the best three counted: 20 × 36, 15 × 38 and 10 × 40;
    // the fourth, lighter one changes nothing.
    expect(day.counted).toBe(3);
    expect(day.value).toBe((score(6, kg(20)) + score(8, kg(15)) + score(10, kg(10))) / 3);
    // The set a screen names, and the exercise's record, is the best one alone.
    expect(day.best.score).toBe(score(6, kg(20)));
    expect(day.best.set.reps).toBe(6);
    expect(overview.records.get('ex_bench_press')).toMatchObject({ date: MONDAY, best: { score: score(6, kg(20)) } });
  });

  it('states a trend from the fourth session of an exercise, and none before (K3)', async () => {
    await ensureExerciseCatalogue();
    const days = ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23'];
    const weights = [60, 60, 66, 66];
    for (let index = 0; index < 3; index += 1) await log(days[index]!, 'ex_bench_press', [[8, weights[index]!]]);
    // Another exercise in between is no session of this one.
    await log('2026-03-17', 'ex_squat', [[5, 100]]);
    freezeAt('2026-03-17');
    let overview = await loadGymOverview();
    let bench = overview.trends.find((trend) => trend.exerciseId === 'ex_bench_press')!;
    expect(bench).toMatchObject({ sessions: 3, compared: 0, ratio: null });
    const chest = () => overview.status.muscles.find((entry) => entry.muscle === 'chest')!;
    expect(chest()).toMatchObject({ state: 'new', change: null, sessions: 3 });

    await log(days[3]!, 'ex_bench_press', [[8, weights[3]!]]);
    overview = await loadGymOverview();
    bench = overview.trends.find((trend) => trend.exerciseId === 'ex_bench_press')!;
    // Two against two: the last two sessions at 66 kg, the two before at 60 kg.
    expect(bench).toMatchObject({ sessions: 4, compared: 2, firstDate: days[0], lastDate: days[3] });
    expect(bench.ratio).toBeCloseTo(1.1, 12);
    expect(chest()).toMatchObject({ state: 'rising', tenths: 100, lastTrained: days[3], idleDays: 0 });
    // The squat, on one day, is a group that is new — never a zero.
    expect(overview.status.muscles.find((entry) => entry.muscle === 'quadriceps')).toMatchObject({
      state: 'new',
      change: null,
      sessions: 1,
    });
    // And a group nobody trained has no state to show but that.
    expect(overview.status.muscles.find((entry) => entry.muscle === 'calves')).toMatchObject({
      state: 'untrained',
      lastTrained: null,
      idleDays: null,
    });
  });

  it('follows an edit, because nothing derived is stored', async () => {
    await ensureExerciseCatalogue();
    await log(MONDAY, 'ex_bench_press', [[8, 60]]);
    const before = (await loadGymOverview(MONDAY)).days[0]!.value;
    const sets = await gymSetsRepository.getAll();
    await updateSet(sets[0]!.id, { weightGrams: kg(65) });
    const after = (await loadGymOverview(MONDAY)).days[0]!.value;
    expect(before).toBe(score(8, kg(60)));
    expect(after).toBe(score(8, kg(65)));
  });

  it('reads no set dated after the day it is asked for', async () => {
    await ensureExerciseCatalogue();
    await log(MONDAY, 'ex_bench_press', [[8, 60]]);
    await log('2026-03-09', 'ex_bench_press', [[8, 65]]);
    const overview = await loadGymOverview(MONDAY);
    expect(overview.today).toBe(MONDAY);
    expect(overview.days.map((day) => day.date)).toEqual([MONDAY]);
    expect(overview.sets.map((day) => day.date)).toEqual([MONDAY]);
    expect(exerciseHistory(await loadGymOverview('2026-03-09'), 'ex_bench_press').map((day) => day.date)).toEqual([
      '2026-03-09',
      MONDAY,
    ]);
  });

  it('keeps closed history when an exercise is remapped today', async () => {
    // The set carries the distribution it was logged under, so correcting an
    // exercise's muscle groups applies to what comes next.
    await ensureExerciseCatalogue();
    const own = await createExercise({ name: 'Eigene Beuge', muscles: ['quadriceps', 'core'] });
    await log(MONDAY, own.id, [[5, 100]]);
    await remapExercise(own.id, ['calves'], ['calves']);

    const overview = await loadGymOverview(MONDAY);
    expect(overview.days[0]?.shares).toEqual([
      { muscle: 'quadriceps', share: 70 },
      { muscle: 'core', share: 30 },
    ]);
    const state = (muscle: MuscleGroup) => overview.status.muscles.find((entry) => entry.muscle === muscle)?.state;
    expect(state('quadriceps')).toBe('new');
    expect(state('calves')).toBe('untrained');

    // The next day is logged under the new one, and the exercise belongs
    // where its latest session says (K2).
    await log('2026-03-03', own.id, [[5, 100]]);
    const next = await loadGymOverview('2026-03-03');
    expect(next.days.map((day) => day.shares)).toEqual([
      [
        { muscle: 'quadriceps', share: 70 },
        { muscle: 'core', share: 30 },
      ],
      [{ muscle: 'calves', share: 100 }],
    ]);
    expect(next.status.muscles.find((entry) => entry.muscle === 'calves')).toMatchObject({ state: 'new', sessions: 2 });
  });

  it('reads a built-in exercise by the catalogue, never by its stored record', async () => {
    // The stored record of a built-in is an anchor for its id and name;
    // its groups decide nothing (D93, D220).
    await ensureExerciseCatalogue();
    const stored = (await exercisesRepository.get('ex_squat'))!;
    await exercisesRepository.put({ ...stored, muscles: ['calves'], primaryMuscles: ['calves'] });
    await log(MONDAY, 'ex_squat', [[5, 100]]);
    expect((await loadGymOverview(MONDAY)).days[0]?.shares).toEqual([
      { muscle: 'quadriceps', share: 60 },
      { muscle: 'hamstringsGlutes', share: 30 },
      { muscle: 'core', share: 10 },
    ]);
  });

  it('keeps closed history when an exercise is renamed today', async () => {
    await ensureExerciseCatalogue();
    await log(MONDAY, 'ex_bench_press', [[8, 60]]);
    await log('2026-03-09', 'ex_bench_press', [[8, 65]]);
    const stored = (await exercisesRepository.get('ex_bench_press'))!;
    await exercisesRepository.put({ ...stored, name: 'Flachbank' });

    freezeAt('2026-03-09');
    const overview = await loadGymOverview();
    // One history, under the new label.
    expect(overview.trends.find((trend) => trend.exerciseId === 'ex_bench_press')?.sessions).toBe(2);
    expect(overview.names.get('ex_bench_press')).toBe('Flachbank');
  });

  it('replays the same answer every time', async () => {
    await ensureExerciseCatalogue();
    for (const [index, day] of ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23'].entries()) {
      await log(day, 'ex_bench_press', [[8, 60 + index * 2]]);
    }
    freezeAt('2026-03-23');
    const a = await loadGymOverview();
    const b = await loadGymOverview();
    expect(a.status).toEqual(b.status);
    expect(a.trends).toEqual(b.trends);
    expect(a.status.change).not.toBeNull();
    expect(Object.is(a.status.change, b.status.change)).toBe(true);
  });
});
