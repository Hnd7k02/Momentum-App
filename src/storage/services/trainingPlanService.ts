import { nowIso } from '../../core/clock';
import { createId } from '../../core/ids';
import {
  TRAINING_PLAN_KIND,
  TRAINING_PLAN_VERSION,
  type ExerciseRecord,
  type TrainingPlanExercise,
  type TrainingPlanRecord,
} from '../../core/model';
import { toDateKey, type DateKey } from '../../core/dates';
import type { PlanWorkout } from '../../core/gym/duePlan';
import { compareWorkouts, type WorkoutPlace } from '../../core/gym/workoutOrder';
import { STORES, runTransaction, toPromise } from '../db';
import { exercisesRepository, gymPlansRepository, gymSessionsRepository } from '../repositories';

/**
 * The user's training plans (WP2-1).
 *
 * A plan is a named, ordered list of exercises the user trains together. It
 * is configuration: Momentum creates none, suggests none, and never changes
 * one without the user. A session started from a plan copies the lines into
 * its own snapshot (`gymService.newSession`), so nothing here can
 * reach a workout already done — edit, reorder, rename or delete a plan and
 * every past session renders exactly as before.
 *
 * **There is no limit to how many there are** (O7, D238): a common split —
 * push, pull and legs, each twice — is six plans, and a free workout saved
 * as a plan is one more. The five of WP2 left with block 3b.
 */

export class PlanNotFoundError extends Error {
  constructor(readonly planId: string) {
    super(`Training plan ${planId} does not exist`);
    this.name = 'PlanNotFoundError';
  }
}

export class InvalidPlanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPlanError';
  }
}

/** One line as the editor hands it over. The name snapshot is resolved here. */
export interface PlanExerciseInput {
  exerciseId: string;
  /** A fallback name, used only when the exercise record cannot be read. */
  name?: string;
}

export interface PlanDraftInput {
  name: string;
  exercises: PlanExerciseInput[];
}

export async function listTrainingPlans(): Promise<TrainingPlanRecord[]> {
  return gymPlansRepository.listTrainingPlans();
}

export async function getTrainingPlan(id: string): Promise<TrainingPlanRecord | undefined> {
  return gymPlansRepository.get(id);
}

/**
 * The lines of a plan, with each name snapshot taken from the exercise
 * record as it stands now.
 *
 * The record's name is the fallback, not the display: a built-in shows its
 * localised catalogue name at render time. The snapshot exists for the day
 * the id cannot be resolved at all, and the stored English or user-typed
 * name is the honest thing to show then.
 */
function snapshotLines(inputs: readonly PlanExerciseInput[], records: readonly ExerciseRecord[]): TrainingPlanExercise[] {
  const byId = new Map(records.map((record) => [record.id, record]));
  return inputs.map((input, index) => ({
    exerciseId: input.exerciseId,
    name: byId.get(input.exerciseId)?.name ?? input.name ?? input.exerciseId,
    order: index,
  }));
}

/**
 * A plan is made with a name and a first exercise. One that exists keeps
 * its name and may be emptied (block 4): the editor stores every change at
 * once, and taking the last exercise away is a change like any other — its
 * «Rückgängig» puts the line back. A plan without an exercise cannot be
 * started; nothing else depends on it holding one.
 */
function validName(input: string): string {
  const name = input.trim();
  if (name === '') throw new InvalidPlanError('A training plan needs a name');
  return name;
}

export async function createTrainingPlan(input: PlanDraftInput): Promise<TrainingPlanRecord> {
  const name = validName(input.name);
  if (input.exercises.length === 0) throw new InvalidPlanError('A training plan needs at least one exercise');
  const stamp = nowIso();
  const record: TrainingPlanRecord = {
    id: createId('plan'),
    kind: TRAINING_PLAN_KIND,
    version: TRAINING_PLAN_VERSION,
    name,
    exercises: snapshotLines(input.exercises, await exercisesRepository.getAll()),
    createdAt: stamp,
    updatedAt: stamp,
  };
  await gymPlansRepository.put(record);
  return record;
}

/**
 * Replaces a plan's name, its lines, or both: what is not named stays as it
 * is stored. Reordering, adding and removing are all this one write; the
 * editor hands over the whole list it shows — or what the list becomes from
 * the one stored by now. Read and written in one step: a name typed and an
 * «Rückgängig» tapped in the same moment both stand.
 */
export async function updateTrainingPlan(
  id: string,
  change: Partial<PlanDraftInput> | ((plan: TrainingPlanRecord) => Partial<PlanDraftInput>),
): Promise<TrainingPlanRecord> {
  return runTransaction([STORES.gymPlans, STORES.exercises], 'readwrite', async (tx) => {
    const plans = tx.objectStore(STORES.gymPlans);
    const existing = await toPromise<TrainingPlanRecord | undefined>(plans.get(id));
    if (!existing) throw new PlanNotFoundError(id);
    const { name, exercises } = typeof change === 'function' ? change(existing) : change;
    if (name === undefined && exercises === undefined) return existing;
    const next: TrainingPlanRecord = {
      ...existing,
      ...(name !== undefined && { name: validName(name) }),
      ...(exercises !== undefined && {
        exercises: snapshotLines(exercises, await toPromise<ExerciseRecord[]>(tx.objectStore(STORES.exercises).getAll())),
      }),
      updatedAt: nowIso(),
    };
    plans.put(next);
    return next;
  });
}

/** A copy with a fresh id and its own timestamps; the lines are copied as they are. */
export async function duplicateTrainingPlan(
  id: string,
  name?: string,
): Promise<TrainingPlanRecord> {
  const source = await gymPlansRepository.get(id);
  if (!source) throw new PlanNotFoundError(id);
  const stamp = nowIso();
  const copy: TrainingPlanRecord = {
    ...source,
    id: createId('plan'),
    name: (name ?? source.name).trim() || source.name,
    exercises: source.exercises.map((line) => ({ ...line })),
    createdAt: stamp,
    updatedAt: stamp,
  };
  await gymPlansRepository.put(copy);
  return copy;
}

/** Deletes a plan. Sessions started from it are untouched. */
export async function deleteTrainingPlan(id: string): Promise<void> {
  await gymPlansRepository.remove(id);
}

/**
 * Puts a deleted plan back: the same record, with its id, its lines and its
 * dates (D131) — never a copy. A plan that is there again already is left
 * as it is.
 */
export async function restoreTrainingPlan(record: TrainingPlanRecord): Promise<void> {
  if (await gymPlansRepository.get(record.id)) return;
  await gymPlansRepository.put(record);
}

/**
 * Every workout started from a plan, in the order they were begun (D250).
 * Read from the sessions on every load and stored nowhere.
 */
export async function planWorkouts(): Promise<PlanWorkout[]> {
  return (await gymSessionsRepository.getAll())
    .flatMap(({ id, planId, date, performedAt, createdAt }) => (planId ? [{ planId, id, date, performedAt, createdAt }] : []))
    .sort(compareWorkouts);
}

/**
 * The workout each plan was last started as: the latest session that names
 * it, by its day and then by the order of the day's workouts (D250) — two
 * plans started on one day stand in the order they were begun. Delete the
 * session and the plan was last started the time before.
 */
export async function planLastWorkouts(): Promise<Map<string, WorkoutPlace>> {
  return new Map((await planWorkouts()).map((workout) => [workout.planId, workout]));
}

/**
 * The day each plan was last started on (block 4, O7) — the day of its
 * latest workout (`planLastWorkouts`), for a card to say.
 */
export async function planLastStarted(): Promise<Map<string, DateKey>> {
  return new Map([...(await planLastWorkouts())].map(([planId, workout]) => [planId, workout.date]));
}

/**
 * The plans as a screen lists them: the most recently started first, then
 * the ones never started, the newest day first (O7) — and the plans made on
 * one day in the order they were made, for they are one split: Push, Pull,
 * Beine, as «Pläne» lists them. Two plans last started on the same day are
 * ordered by their workouts where `workouts` names them (`planLastWorkouts`,
 * D250): the one begun later first.
 */
export function byLastStarted(
  plans: readonly TrainingPlanRecord[],
  last: ReadonlyMap<string, DateKey>,
  workouts?: ReadonlyMap<string, WorkoutPlace>,
): TrainingPlanRecord[] {
  const madeOn = (plan: TrainingPlanRecord) => toDateKey(new Date(plan.createdAt));
  return [...plans].sort((a, b) => {
    const left = last.get(a.id) ?? '';
    const right = last.get(b.id) ?? '';
    if (left !== right) return left < right ? 1 : -1;
    const leftWorkout = workouts?.get(a.id);
    const rightWorkout = workouts?.get(b.id);
    if (leftWorkout && rightWorkout) {
      const order = compareWorkouts(leftWorkout, rightWorkout);
      if (order !== 0) return -order;
    }
    const [leftMade, rightMade] = [madeOn(a), madeOn(b)];
    if (leftMade !== rightMade) return leftMade < rightMade ? 1 : -1;
    return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
  });
}
