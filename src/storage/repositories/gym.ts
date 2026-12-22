import { nowIso } from '../../core/clock';
import { toDateKey, weekKeyOf, type DateKey, type WeekKey } from '../../core/dates';
import { createId } from '../../core/ids';
import type {
  ExerciseRecord,
  GymSessionExerciseSnapshot,
  GymSessionRecord,
  GymSetRecord,
  TrainingPlanRecord,
} from '../../core/model';
import { STORES } from '../db';
import { createRepository } from './base';

/**
 * The gym stores.
 *
 * Four stores rather than one nested record, for one reason: everything the
 * app shows is derived from single sets, so every set has to survive as its
 * own row. Storing sets inside a session as an array would work until the
 * first query that asks "what is the best this exercise has ever been
 * lifted", which is the query the whole app is built on.
 */

const exercises = createRepository<ExerciseRecord>(STORES.exercises);
const plans = createRepository<TrainingPlanRecord>(STORES.gymPlans);
const sessions = createRepository<GymSessionRecord>(STORES.gymSessions);
const sets = createRepository<GymSetRecord>(STORES.gymSets);

/** Code-unit order: the same on every device, whatever its locale collates. */
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Sessions in the order they began: by `performedAt`, then `createdAt`,
 * then the id — so two workouts of one day begun in the same millisecond
 * still stand in one order on every device (D250), never in the order the
 * database returns two keys.
 */
const byTime = (a: GymSessionRecord, b: GymSessionRecord) =>
  compareText(a.performedAt, b.performedAt) || compareText(a.createdAt, b.createdAt) || compareText(a.id, b.id);

export const exercisesRepository = {
  get: (id: string) => exercises.get(id),
  getAll: () => exercises.getAll(),
  put: (record: ExerciseRecord) => exercises.put(record),
  putMany: (records: ExerciseRecord[]) => exercises.putMany(records),
  remove: (id: string) => exercises.remove(id),
  replaceAll: async (records: ExerciseRecord[]) => {
    await exercises.clear();
    await exercises.putMany(records);
  },
};

/** The user's training plans (WP2-1): each a named, ordered list of exercises. */
export const gymPlansRepository = {
  get: (id: string) => plans.get(id),
  getAll: () => plans.getAll(),
  async listTrainingPlans(): Promise<TrainingPlanRecord[]> {
    return (await plans.getAll()).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  },
  put: (record: TrainingPlanRecord) => plans.put(record),
  remove: (id: string) => plans.remove(id),
  replaceAll: async (records: TrainingPlanRecord[]) => {
    await plans.clear();
    await plans.putMany(records);
  },
};

export interface NewGymSessionInput {
  date: DateKey;
  performedAt?: string;
  planId?: string | null;
  note?: string | null;
  configSnapshotId: string;
  /** When the workout was finished; left out, it is still running (`null`). */
  finishedAt?: string | null;
  /** A planned workout's own snapshot of its lines; left out, a free one renders from its sets. */
  exercises?: GymSessionExerciseSnapshot[];
}

/** A workout as it begins, with an id of its own. */
export function newSessionRecord(input: NewGymSessionInput): GymSessionRecord {
  const stamp = nowIso();
  return {
    id: createId('gym'),
    date: input.date,
    weekKey: weekKeyOf(input.date),
    performedAt: input.performedAt ?? stamp,
    capturedDayV1: toDateKey(new Date(input.performedAt ?? stamp)),
    planId: input.planId ?? null,
    note: input.note ?? null,
    configSnapshotId: input.configSnapshotId,
    finishedAt: input.finishedAt ?? null,
    createdAt: stamp,
    updatedAt: stamp,
    ...(input.exercises === undefined ? {} : { exercises: input.exercises }),
  };
}

export const gymSessionsRepository = {
  get: (id: string) => sessions.get(id),

  async getAll(): Promise<GymSessionRecord[]> {
    return (await sessions.getAll()).sort(byTime);
  },

  /** The workouts of one day, in the order they began (D250). */
  async listByDate(date: DateKey): Promise<GymSessionRecord[]> {
    return (await sessions.queryIndex('by_date', date)).sort(byTime);
  },

  async listByWeek(weekKey: WeekKey): Promise<GymSessionRecord[]> {
    return (await sessions.queryIndex('by_week', weekKey)).sort(byTime);
  },

  async listByDateRange(from: DateKey, to: DateKey): Promise<GymSessionRecord[]> {
    if (to < from) return [];
    return (await sessions.queryIndex('by_date', IDBKeyRange.bound(from, to))).sort(byTime);
  },

  create: (input: NewGymSessionInput): Promise<GymSessionRecord> => sessions.put(newSessionRecord(input)),

  put: (record: GymSessionRecord) => sessions.put(record),
  putMany: (records: GymSessionRecord[]) => sessions.putMany(records),
  remove: (id: string) => sessions.remove(id),

  replaceAll: async (records: GymSessionRecord[]) => {
    await sessions.clear();
    await sessions.putMany(records);
  },
};

export const gymSetsRepository = {
  get: (id: string) => sets.get(id),
  getAll: () => sets.getAll(),
  listBySession: (sessionId: string) => sets.queryIndex('by_session', sessionId),
  listByExercise: (exerciseId: string) => sets.queryIndex('by_exercise', exerciseId),

  async listByDateRange(from: DateKey, to: DateKey): Promise<GymSetRecord[]> {
    if (to < from) return [];
    return sets.queryIndex('by_date', IDBKeyRange.bound(from, to));
  },

  put: (record: GymSetRecord) => sets.put(record),
  putMany: (records: GymSetRecord[]) => sets.putMany(records),
  remove: (id: string) => sets.remove(id),

  replaceAll: async (records: GymSetRecord[]) => {
    await sets.clear();
    await sets.putMany(records);
  },
};
