import { workoutContexts, comparableTrend, type Comparison } from '../../core/gym/comparable';
import { corrections } from './reviews';
import {insertSet} from './singles'
import { nowIso, today } from '../../core/clock';
import { sessionWritable, snapshotOn } from '../../core/config/closure';
import { addDays, lastNDays, toDateKey, type DateKey } from '../../core/dates';
import { catalogueDistribution, catalogueLoadType, catalogueRecord, catalogueRecords } from '../../core/gym/catalogue';
import { distributionFromRoles, groupsOf, shareOf, sharesEnough } from '../../core/gym/distribution';
import { workoutMinutes } from '../../core/gym/duration';
import { bodyweightOn, effectiveLoadGrams, needsBodyweight, type BodyweightPoint } from '../../core/gym/load';
import { againstLast, bestSet, dayRecord, setMarks, wentBetter, type AgainstLast, type MarkBy, type MarkSet, type SetMark } from '../../core/gym/marks';
import { gymMetricOf, type GymMetric } from '../../core/gym/metric';
import {
  bestWorkingSet,
  exerciseDays,
  isScorableSet,
  type BestSet,
  type ExerciseDay,
  type ExerciseDayInput,
  type SetInput,
} from '../../core/gym/performance';
import { loadHistoryOf, NO_LOAD_HISTORY, type LoadHistory } from '../../core/gym/plausibility';
import { recordOf, recordsOf, type StandingRecord } from '../../core/gym/records';
import { weightUnitOf, type WeightUnit } from '../../core/gym/weight';
import {
  compareSetsDone,
  compareWorkouts,
  isEarlierWorkout,
  placeOfSet,
  workoutPlaces,
  type ThisWorkout,
  type WorkoutPlace,
  type WorkoutPlaces,
} from '../../core/gym/workoutOrder';
import { gymStatus, type GymStatus, type OtherTraining } from '../../core/gym/state';
import { exerciseTrends, type ExerciseTrend } from '../../core/gym/trend';
import { createId } from '../../core/ids';
import {
  MUSCLE_GROUPS,
  type ExerciseLoadType,
  type ExerciseRecord,
  type GymSessionExerciseSnapshot,
  type GymSessionRecord,
  type GymSetRecord,
  type MuscleGroup,
  type MuscleShare,
  type PausePeriodRecord,
  type SessionExerciseSource,
  type TrainingPlanRecord,
  type WeightEntryRecord,
} from '../../core/model';
import { ensureCurrentSnapshot } from '../configService';
import {
  configSnapshotsRepository,
  exercisesRepository,
  gymPlansRepository,
  gymSessionsRepository,
  gymSetsRepository,
  pausePeriodsRepository,
  settingsRepository,
  weightEntriesRepository,
} from '../repositories';
import { newSessionRecord } from '../repositories/gym';
import { runTransaction, STORES, toPromise } from '../db';
import { assertSessionWritable, sessionWritableOn } from './writeRule';

/**
 * Everything the Gym screens read and write.
 *
 * The rules that are not the UI's to know live here: which exercises exist,
 * what a session contains, and when a set may still be changed. The
 * arithmetic lives one layer further down in `core/gym/performance.ts` and
 * touches no storage at all.
 */

/* ── The catalogue ──────────────────────────────────────────────────────── */

/**
 * Seeds the built-in exercises the first time Gym is opened.
 *
 * Idempotent, and it never overwrites: an exercise the user has renamed keeps
 * its name, because the record belongs to them once it exists. Only genuinely
 * missing ids are written, which is also how a later release adds one.
 */
export async function ensureExerciseCatalogue(): Promise<ExerciseRecord[]> {
  const existing = await exercisesRepository.getAll();
  const known = new Set(existing.map((exercise) => exercise.id));
  const missing = catalogueRecords(nowIso()).filter((record) => !known.has(record.id));
  if (missing.length > 0) await exercisesRepository.putMany(missing);
  return [...existing, ...missing].map(asCatalogued).sort((a, b) => a.name.localeCompare(b.name));
}

export async function listExercises(): Promise<ExerciseRecord[]> {
  return (await exercisesRepository.getAll()).map(asCatalogued).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * A stored exercise as it is loaded today: a built-in by its catalogue
 * entry (`catalogueLoadType`, D231), whatever the copy on the device says —
 * the copy keeps its name and is never rewritten — and an exercise of the
 * user's own by its record.
 */
function asCatalogued(record: ExerciseRecord): ExerciseRecord {
  const loadType = catalogueLoadType(record.id);
  return loadType === undefined || loadType === record.loadType ? record : { ...record, loadType };
}

/**
 * The exercises logged most recently, the latest first (block 4, mockup
 * 05: «Zuletzt genutzt»). Read from the sets each time the search opens;
 * nothing of it is stored.
 */
export async function recentExerciseIds(limit = 5): Promise<string[]> {
  const latest = new Map<string, string>();
  for (const set of await gymSetsRepository.getAll()) {
    const when = `${set.date}|${set.createdAt}`;
    if ((latest.get(set.exerciseId) ?? '') < when) latest.set(set.exerciseId, when);
  }
  return [...latest.entries()]
    .sort((a, b) => (a[1] !== b[1] ? (a[1] < b[1] ? 1 : -1) : a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([id]) => id);
}

export interface NewExerciseInput {
  name: string;
  /** One to three groups (O4). */
  muscles: MuscleGroup[];
  /** Exactly one of them. Defaults to the first listed group, which is the picker's own ordering. */
  primaryMuscles?: MuscleGroup[];
  loadType?: ExerciseLoadType;
}

/**
 * A choice of groups the rule for an exercise of the user's has no answer
 * for (O4, D220): not exactly one primary group, or more than two others.
 */
export class ExerciseGroupsError extends Error {
  constructor() {
    super('an exercise has one primary muscle group and two more at most');
    this.name = 'ExerciseGroupsError';
  }
}

/** The one primary group of a choice, by the picker's ordering where none is named. */
function rolesOf(muscles: MuscleGroup[], primaryMuscles: MuscleGroup[] | undefined): MuscleGroup[] {
  const primary =
    primaryMuscles && primaryMuscles.length > 0
      ? primaryMuscles.filter((muscle) => muscles.includes(muscle))
      : muscles.slice(0, 1);
  if (distributionFromRoles(muscles, primary) === null) throw new ExerciseGroupsError();
  return primary;
}

/**
 * A user's own exercise. Its id is generated once and never changes.
 *
 * The user chooses one primary group and up to two more; the distribution
 * follows from the choice by one rule (`customDistribution`: 100, 70/30,
 * 60/20/20) and is recorded on every set as it is logged. A choice the
 * rule does not cover is refused, so no exercise is stored without one.
 */
export async function createExercise(input: NewExerciseInput): Promise<ExerciseRecord> {
  const stamp = nowIso();
  const record: ExerciseRecord = {
    id: createId('ex'),
    name: input.name.trim(),
    muscles: input.muscles,
    primaryMuscles: rolesOf(input.muscles, input.primaryMuscles),
    builtIn: false,
    loadType: input.loadType ?? 'external',
    durationSeconds: null,
    attributes: {},
    createdAt: stamp,
    updatedAt: stamp,
  };
  await exercisesRepository.put(record);
  return record;
}

/**
 * Remaps one exercise's muscle groups.
 *
 * **Only a custom exercise.** A built-in's distribution belongs to the
 * catalogue (D93, D220): it ships with the app, it is the same on every
 * device, and letting one user's edit of "Bench Press" silently diverge
 * from the catalogue would make the built-in id mean two different things.
 * A user who wants their own makes their own exercise, which is one tap and
 * keeps both histories honest.
 *
 * The change applies **forward only**, and not by special handling: every
 * set already recorded carries the distribution it was logged under, so a
 * workout already done cannot be reinterpreted by this at all (D87).
 */
export class BuiltInExerciseError extends Error {
  constructor(readonly exerciseId: string) {
    super(`${exerciseId} is a built-in exercise; its distribution is the catalogue's`);
    this.name = 'BuiltInExerciseError';
  }
}

export async function remapExercise(
  exerciseId: string,
  muscles: MuscleGroup[],
  primaryMuscles: MuscleGroup[],
): Promise<ExerciseRecord | undefined> {
  const exercise = await exercisesRepository.get(exerciseId);
  if (!exercise) return undefined;
  if (exercise.builtIn) throw new BuiltInExerciseError(exerciseId);
  const next: ExerciseRecord = {
    ...exercise,
    muscles,
    primaryMuscles: rolesOf(muscles, primaryMuscles),
    updatedAt: nowIso(),
  };
  await exercisesRepository.put(next);
  return next;
}

/**
 * The distribution a set of this exercise is logged under, now (K2, D220):
 * the catalogue's for a built-in — never the stored record's groups, which
 * are an anchor — and the one that follows from its roles for an exercise
 * the user made.
 */
export class UnknownExerciseError extends Error {
  constructor(readonly exerciseId: string) {
    super(`No distribution for exercise ${exerciseId}`);
    this.name = 'UnknownExerciseError';
  }
}

export function distributionOf(exercise: ExerciseRecord | undefined, exerciseId: string): MuscleShare[] {
  const builtIn = catalogueDistribution(exerciseId);
  if (builtIn) return builtIn;
  const own = exercise ? distributionFromRoles(exercise.muscles, exercise.primaryMuscles) : null;
  if (!own) throw new UnknownExerciseError(exerciseId);
  return own;
}

/* ── Bodyweight ─────────────────────────────────────────────────────────── */

/**
 * Records what the user weighs on a day.
 *
 * A bodyweight exercise cannot be scored without this, and the entry is a
 * dated fact of its own rather than a property of the session: the same
 * measurement serves every set on that day and every set after it until the
 * next one. One entry per day — weighing yourself twice on a Tuesday replaces
 * Tuesday's number rather than creating a second history.
 */
export async function recordBodyweight(kg: number, date: DateKey = today(), reference: DateKey = today()) {
  // The same rule as a set (D133): a bodyweight set replays the latest entry
  // on or before its own day, so an entry dated into a closed day would
  // change how sets already judged replay.
  await assertEditable(date, reference);
  // Looked up and written in one step: two taps are one entry, not two of one day.
  return runTransaction([STORES.weightEntries], 'readwrite', async (tx) => {
    const entries = tx.objectStore(STORES.weightEntries);
    const existing = await toPromise<WeightEntryRecord | undefined>(entries.index('by_date').get(date));
    const stamp = nowIso();
    const record: WeightEntryRecord = {
      id: existing?.id ?? createId('wt'),
      date,
      kg,
      createdAt: existing?.createdAt ?? stamp,
      updatedAt: stamp,
    };
    entries.put(record);
    return record;
  });
}

/** The bodyweight in force on a day, in kilograms, or `null` if none is. */
export async function bodyweightFor(date: DateKey = today()): Promise<number | null> {
  return (await bodyweightEntryFor(date))?.kg ?? null;
}

/** The weight entry in force on `date` — its kilograms and the day it was entered. */
export async function bodyweightEntryFor(
  date: DateKey = today(),
): Promise<{ date: DateKey; kg: number } | null> {
  const entry = await weightEntriesRepository.latestOnOrBefore(date);
  return entry ? { date: entry.date, kg: entry.kg } : null;
}

/* ── A session and what it contains ─────────────────────────────────────── */

export interface SessionExercise {
  exercise: ExerciseRecord;
  sets: GymSetRecord[];
  /**
   * The distribution a set of the exercise is logged under now (K2) — the
   * bar under its name in the workout, with every share, the small ones
   * too. For an exercise that no longer exists it is what its sets carry.
   */
  shares: MuscleShare[];
  /**
   * The score of this workout's best working set of the exercise, under
   * the metric in force on the day the screen is read (K1) — or `null` when
   * no set provides one. A day with two workouts is one exercise-day for
   * the metric (D250); this is the workout's own best, the set it shows.
   */
  bestScore: number | null;
  /**
   * That set, for a screen to name: the one `bestWorkingSet` names, so the
   * workout never names a best set of its own reckoning. A warm-up set is
   * never it (D151).
   */
  bestSetId: string | null;
  /**
   * Where the session says the exercise came from, when the session owns a
   * snapshot; `null` for a session that renders from its sets alone.
   */
  source: SessionExerciseSource | null;
  /**
   * The latest earlier workout this exercise was worked at, and its sets
   * in order — what the user did last time (D250). `null` when there is no
   * earlier workout. The session on screen is never its own "last time",
   * and a later workout never is either.
   */
  lastRecorded: LastRecorded | null;
  /**
   * The unit of the exercise (K7, question 15b): the one its latest set was
   * typed in, this workout's sets included — or `null` when no set of it
   * says one, and the setting speaks for it. Never stored for the exercise:
   * it is read from the sets every time.
   */
  unit: WeightUnit | null;
  /**
   * What each set of the workout says beside itself (contract §10,
   * `core/gym/marks.ts`), by set id: a record by K1, or better than the set
   * at its place last time. A set without an entry says nothing. Derived on
   * every load — delete the set that held a record, and the next load marks
   * the one before it.
   */
  marks: Record<string, SetMark>;
  /**
   * The highest load and the longest hold the exercise has seen, this
   * workout's sets included — what a new set is held against before it is
   * stored (O3, `core/gym/plausibility.ts`). **Empty on the exercise's
   * first day** (D238): the sets of one day are a ramp, not a history, so
   * there only the first-load rule asks.
   */
  seen: LoadHistory;
  /**
   * How the exercise went against last time (`againstLast`), and the set of
   * this workout that is said of: what the closing screen prints. `null`
   * where no set of it can be scored. Read by nothing else.
   */
  against: { setId: string; says: AgainstLast | null } | null;
}

/**
 * What the user did the last time they *worked* at an exercise: the latest
 * earlier workout with a working set of it — earlier by its day, then by
 * the order of the day's workouts (D250) — and that workout's working sets
 * in order. Warm-up sets are not a mark to train against (D151), so they
 * are left out — and a workout that held only warm-up sets of it is passed
 * over for the one before it, exactly as it adds no working set to an
 * exercise-day for the metric.
 */
export interface LastRecorded {
  /** The day of that workout. */
  date: DateKey;
  sets: LastSet[];
}

/**
 * One set of last time, as it was entered: what a set of today starts from
 * (K6). The load is what was typed — the bar, the added weight, the
 * assistance — in the unit it was typed in; a set held for time is its
 * seconds, and has neither.
 */
export interface LastSet {
  reps: number;
  weightGrams: number;
  weightUnit?: WeightUnit;
  seconds?: number;
}

export interface GymSessionView {
  session: GymSessionRecord;
  exercises: SessionExercise[];
  /** Whether the session may still be changed, by the app's existing rule. */
  editable: boolean;
  /**
   * Whether the hint that says where the warm-up mark is still stands under
   * the sets: until the user has marked a set once (D175).
   */
  warmUpHint: boolean;
}

/**
 * The one write rule (D133), applied to what is inside a session: today or
 * as far back as the day's own snapshot allows. A set is part of a session,
 * not a thing with a policy of its own.
 */
async function assertEditable(date: DateKey, reference: DateKey): Promise<void> {
  await assertSessionWritable(date, reference);
}

export async function loadSession(
  sessionId: string,
  reference: DateKey = today(),
): Promise<GymSessionView | null> {
  const session = await gymSessionsRepository.get(sessionId);
  if (!session) return null;
  const [sets, exercises, bodyweight, snapshots, settings] = await Promise.all([
    gymSetsRepository.listBySession(sessionId),
    listExercises(),
    // The weight in force on the session's own day, never today's: a session
    // opened in the edit window still reads the body it was performed with.
    weightEntriesRepository.latestOnOrBefore(session.date),
    configSnapshotsRepository.list(),
    settingsRepository.get(),
  ]);
  // The best set is named by the metric the screens read today (K1) — the
  // workout's own best; the exercise detail names the day's, which is the
  // same set on a day with one workout.
  const metric = gymMetricOf(snapshotOn(snapshots, reference));
  const grouped = groupSets(sets, exercises, toGrams(bodyweight?.kg ?? null), session.exercises, metric, session.exerciseOrder);
  return {
    session,
    exercises: await withLastRecorded(grouped, session, metric),
    editable: await sessionWritableOn(session.date, reference),
    warmUpHint: settings?.warmUpMarkUsed !== true,
  };
}

/* ── A planned workout before it is a session ──────────────────────────── */

/**
 * What the user chose to do today, before any of it has happened.
 *
 * Choosing a plan is not a workout. The draft is the plan's lines — plus any
 * exercise added on the spot — held by the screen and written nowhere: no
 * session row exists, so nothing has been credited for attendance, until
 * the first set is actually saved (`newSession`). A reload before
 * that forgets the choice, which is correct: there was nothing to remember.
 */
export interface SessionDraft {
  /** Provenance only. Never used to resolve the draft's contents. */
  planId: string | null;
  exercises: GymSessionExerciseSnapshot[];
}

/** A draft from a saved plan: its lines, in its order, all marked `plan`. */
export function draftFromPlan(plan: TrainingPlanRecord): SessionDraft {
  return {
    planId: plan.id,
    exercises: [...plan.exercises]
      .sort((a, b) => a.order - b.order)
      .map((line, index) => ({
        exerciseId: line.exerciseId,
        name: line.name,
        order: index,
        source: 'plan' as const,
      })),
  };
}

/**
 * The draft as the session screen shows it: every exercise, no set yet.
 *
 * Its "last time" is read for the workout it is (D250): a draft becomes a
 * session with its first set, after every workout its day holds — unless
 * it is a stored workout's, named by `of`: the exercises a free workout
 * kept without a set, or a workout the user emptied, which comes back
 * with its own place among the day's workouts (D137).
 */
export async function loadDraftView(
  draft: SessionDraft,
  date: DateKey = today(),
  reference: DateKey = today(),
  of: WorkoutPlace | null = null,
): Promise<Omit<GymSessionView, 'session'>> {
  const exercises = await listExercises();
  const grouped = groupSets([], exercises, null, draft.exercises, null);
  return {
    // No set of today, so nothing is marked: the metric is not asked for.
    exercises: await withLastRecorded(grouped, of ?? { date }, null),
    // A draft keeps the day it was opened for; once that day can no longer
    // be written, neither can its first set (D133).
    editable: await sessionWritableOn(date, reference),
    // A draft has no stored set, so there is nothing to mark yet (D175).
    warmUpHint: false,
  };
}

/** The draft stored as a workout of its own before its first set — for a test that logs a day, like `createSession`. */
export async function startSessionFromDraft(
  draft: SessionDraft,
  date: DateKey = today(),
  reference: DateKey = today(),
): Promise<GymSessionRecord> {
  return createSession(date, reference, {
    planId: draft.planId,
    exercises: draft.exercises.map((entry, index) => ({ ...entry, order: index })),
  });
}

/**
 * Adds an exercise to a session's own snapshot, as an extra: directly after
 * the line of `after`, or at the end where none is named.
 *
 * A session without a snapshot renders from its sets and needs no entry; a
 * session that already names the exercise keeps the entry it has. The saved
 * plan is never touched from here — an extra belongs to the day it was done.
 */
export async function addSessionExercise(
  sessionId: string,
  exerciseId: string,
  reference: DateKey = today(),
  after: string | null = null,
): Promise<GymSessionRecord> {
  const session = await gymSessionsRepository.get(sessionId);
  if (!session) throw new Error(`Unknown session ${sessionId}`);
  if (session.exercises === undefined) return session;
  if (session.exercises.some((entry) => entry.exerciseId === exerciseId)) return session;
  await assertEditable(session.date, reference);
  const exercise = await exercisesRepository.get(exerciseId);
  const lines = [...session.exercises].sort((a, b) => a.order - b.order);
  const at = lines.findIndex((entry) => entry.exerciseId === after);
  lines.splice(at === -1 ? lines.length : at + 1, 0, {
    exerciseId,
    name: exercise?.name ?? exerciseId,
    order: 0,
    source: 'extra',
  });
  const next: GymSessionRecord = {
    ...session,
    exercises: lines.map((entry, order) => ({ ...entry, order })),
    updatedAt: nowIso(),
  };
  await gymSessionsRepository.put(next);
  return next;
}

/** Whether a workout holds a set of an exercise. */
export async function sessionHasSetsOf(sessionId: string, exerciseId: string): Promise<boolean> {
  return (await gymSetsRepository.listBySession(sessionId)).some((set) => set.exerciseId === exerciseId);
}

/**
 * The order of a workout's exercises, as the user put them in it (WP4
 * block 4; a free workout's since D245). The plan is never touched: the
 * order of a workout belongs to the workout.
 *
 * - **A session that owns its structure** stores the order in its own
 *   snapshot. A line the order does not name keeps its place after the
 *   named ones.
 * - **A free session** has no lines, and says its order as a list of its
 *   own (`exerciseOrder`): the named exercises **that have a set in the
 *   session**, in the order given. An exercise that was only picked is no
 *   part of it — nothing of a pending row is stored (D128).
 *
 * Writes only where the order is another than the one stored.
 */
export async function orderSessionExercises(
  sessionId: string,
  order: readonly string[],
  reference: DateKey = today(),
): Promise<GymSessionRecord | null> {
  const session = await gymSessionsRepository.get(sessionId);
  if (!session) return null;
  if (session.exercises === undefined) {
    const logged = new Set((await gymSetsRepository.listBySession(sessionId)).map((set) => set.exerciseId));
    const named = [...new Set(order)].filter((exerciseId) => logged.has(exerciseId));
    const stored = session.exerciseOrder;
    if (stored !== undefined && stored.length === named.length && stored.every((exerciseId, index) => exerciseId === named[index])) return session;
    // Nothing to say yet: a session whose sets belong to no named exercise.
    if (stored === undefined && named.length === 0) return session;
    await assertEditable(session.date, reference);
    const next: GymSessionRecord = { ...session, exerciseOrder: named, updatedAt: nowIso() };
    await gymSessionsRepository.put(next);
    return next;
  }
  const place = new Map(order.map((exerciseId, index) => [exerciseId, index]));
  const lines = [...session.exercises]
    .sort((a, b) => a.order - b.order)
    .map((line, index) => ({ line, at: place.get(line.exerciseId) ?? order.length + index }))
    .sort((a, b) => a.at - b.at)
    .map(({ line }, index) => ({ ...line, order: index }));
  const before = [...session.exercises].sort((a, b) => a.order - b.order);
  if (lines.every((line, index) => line.exerciseId === before[index]?.exerciseId)) return session;
  await assertEditable(session.date, reference);
  const next: GymSessionRecord = { ...session, exercises: lines, updatedAt: nowIso() };
  await gymSessionsRepository.put(next);
  return next;
}

/**
 * What the user did the last time they recorded an exercise, per exercise,
 * and what this workout's sets say beside themselves.
 *
 * Read from the sets, never invented: an exercise with no earlier workout
 * has `null`. "Earlier" is by the day, then by the order of the day's
 * workouts (D250): the workout being viewed is never its own "last time",
 * and a later workout of its day never is either.
 *
 * A record is held against the day (D250): the record standing before it
 * and the sets of the day's earlier workouts, handed to the core as they
 * are (`earlierToday`) — the core compares, never this function.
 */
async function withLastRecorded(
  entries: SessionExercise[],
  workout: ThisWorkout,
  metric: GymMetric | null,
): Promise<SessionExercise[]> {
  const [weights, sessions] = await Promise.all([weightEntriesRepository.getAll(), gymSessionsRepository.getAll()]);
  const bodyweightFor = bodyweightReader(weights);
  const places = workoutPlaces(sessions);
  return Promise.all(
    entries.map(async (entry) => {
      const sets = await gymSetsRepository.listByExercise(entry.exercise.id);
      const last = lastSetsIn(sets, workout, places);
      const asMark = (set: GymSetRecord): MarkSet => markSetOf(set, bodyweightFor(set.date));
      let marks: Record<string, SetMark> = {};
      let against: SessionExercise['against'] = null;
      if (metric !== null && entry.sets.length > 0) {
        const compared = {
          today: entry.sets.map(asMark),
          earlierToday: sets
            .filter((set) => set.date === workout.date && isEarlierWorkout(placeOfSet(set, places), workout))
            .sort(compareSetsDone(places))
            .map(asMark),
          standing: standingBefore(sets, workout.date, bodyweightFor, metric, places),
          last: last.map(asMark),
          repsDivisor: metric.repsDivisor,
        };
        marks = Object.fromEntries(setMarks(compared));
        const said = againstLast(compared);
        against = said === null ? null : { setId: said.set.id, says: said.says };
      }
      return {
        ...entry,
        lastRecorded: last.length === 0 ? null : { date: last[0]!.date, sets: last.map(asLastSet) },
        unit: unitOfSets(sets, places),
        marks,
        // On its first day an exercise has nothing a set could be held
        // against: a warm-up at 40 kg says nothing about 62,5 kg. The day,
        // in all of its workouts (D250).
        seen: sets.some((set) => set.date !== workout.date)
          ? loadHistoryOf(sets.map((set) => seenOf(set, bodyweightFor(set.date))))
          : NO_LOAD_HISTORY,
        against,
      };
    }),
  );
}

/** Whether a set says that something was done: repetitions, or seconds held. */
const didSomething = (set: GymSetRecord): boolean => set.reps > 0 || (set.seconds ?? 0) > 0;

/**
 * The working sets of the last workout an exercise was worked at, in their
 * order: the latest workout before `workout` — by its day, then by the
 * order of the day's workouts (D250) — with a working set of it. Never the
 * workout itself and never a later one; in a second workout of a day it is
 * the first one, where that one holds the exercise.
 */
function lastSetsIn(all: readonly GymSetRecord[], workout: ThisWorkout, places: WorkoutPlaces): GymSetRecord[] {
  let latest: WorkoutPlace | null = null;
  const sets: GymSetRecord[] = [];
  for (const set of all) {
    if (!didSomething(set) || set.warmUp === true) continue;
    const place = placeOfSet(set, places);
    if (!isEarlierWorkout(place, workout)) continue;
    sets.push(set);
    if (latest === null || compareWorkouts(place, latest) > 0) latest = place;
  }
  if (latest === null) return [];
  const id = latest.id;
  return sets.filter((set) => set.sessionId === id).sort(bySetOrder);
}

const asLastSet = (set: GymSetRecord): LastSet => ({
  reps: set.reps,
  weightGrams: set.weightGrams,
  ...(set.weightUnit === undefined ? {} : { weightUnit: set.weightUnit }),
  ...(set.seconds === undefined ? {} : { seconds: set.seconds }),
});

function lastRecordedIn(all: readonly GymSetRecord[], workout: ThisWorkout, places: WorkoutPlaces): LastRecorded | null {
  const last = lastSetsIn(all, workout, places);
  return last.length === 0 ? null : { date: last[0]!.date, sets: last.map(asLastSet) };
}

/** A stored set as a mark reads it: what the metric scores, and what was typed. */
function markSetOf(set: GymSetRecord, bodyweightGrams: number | null): MarkSet {
  return {
    id: set.id,
    scored: toSetInput(set, bodyweightGrams),
    grams: set.weightGrams,
    reps: set.reps,
    ...(set.seconds === undefined ? {} : { seconds: set.seconds }),
    assisted: set.loadType === 'assisted',
    warmUp: set.warmUp === true,
  };
}

/** A stored set as the question before a set reads it: its effective load, or its seconds. */
function seenOf(set: GymSetRecord, bodyweightGrams: number | null): { effectiveGrams: number | null; seconds?: number } {
  if (set.seconds !== undefined) return { effectiveGrams: null, seconds: set.seconds };
  if (set.loadType === 'timed') return { effectiveGrams: null };
  return {
    effectiveGrams: effectiveLoadGrams({
      ...(set.loadType === undefined ? {} : { loadType: set.loadType }),
      weightGrams: set.weightGrams,
      bodyweightGrams,
    }),
  };
}

/**
 * The set that holds an exercise's record standing before a day (K1): by
 * the core's own reading of its sessions (`exerciseDays`, `recordOf`), over
 * the days before `date` only. `null` on the exercise's first day.
 */
function standingBefore(
  all: readonly GymSetRecord[],
  date: DateKey,
  bodyweightFor: (date: DateKey) => number | null,
  metric: GymMetric,
  places: WorkoutPlaces,
): MarkSet | null {
  const earlier = all.filter((set) => set.date < date).sort(byDayExerciseAndOrder(places));
  if (earlier.length === 0) return null;
  const { inputs } = bucketSets({ bodyweightFor }, earlier);
  const record = recordOf(exerciseDays(inputs, metric));
  if (record === null) return null;
  const holder = earlier.find((set) => set.id === record.best.set.id);
  return holder ? markSetOf(holder, bodyweightFor(holder.date)) : null;
}

/**
 * What the user did last time at an exercise, for a workout: the stored
 * one `sessionId` names, or — with none, or one not stored — a workout
 * still a draft on `date`, which comes after every workout of its day.
 */
export async function lastRecordedFor(
  exerciseId: string,
  sessionId: string | null,
  date: DateKey = today(),
): Promise<LastRecorded | null> {
  const [sets, sessions] = await Promise.all([
    gymSetsRepository.listByExercise(exerciseId),
    gymSessionsRepository.getAll(),
  ]);
  const places = workoutPlaces(sessions);
  const own = sessionId === null ? undefined : places.get(sessionId);
  return lastRecordedIn(sets, own ?? { date }, places);
}

/**
 * The unit of an exercise, from its sets (K7, question 15b): the unit its
 * latest set was typed in — the latest by day, by the order of the day's
 * workouts (D250), then by its place in its workout. `null` where no set
 * says one — an exercise never done, or one held for time. No second field
 * holds it, so it cannot disagree with the sets. Without `places`, the
 * workouts of one day are ordered by their ids alone.
 */
export function unitOfSets(sets: readonly GymSetRecord[], places: WorkoutPlaces = new Map()): WeightUnit | null {
  const later = compareSetsDone(places);
  let latest: GymSetRecord | null = null;
  for (const set of sets) {
    if (set.weightUnit === undefined) continue;
    if (latest === null || later(set, latest) > 0) latest = set;
  }
  return latest?.weightUnit ?? null;
}

/** The unit a set of an exercise is written in when its caller names none: the exercise's, else the setting. */
async function unitFor(exerciseId: string): Promise<WeightUnit> {
  const [sets, sessions] = await Promise.all([
    gymSetsRepository.listByExercise(exerciseId),
    gymSessionsRepository.getAll(),
  ]);
  const own = unitOfSets(sets, workoutPlaces(sessions));
  return own ?? weightUnitOf((await settingsRepository.get())?.weightUnit);
}

/** Kilograms as whole grams, or `null`. One place, so rounding is one rule. */
function toGrams(kg: number | null): number | null {
  return kg === null || !Number.isFinite(kg) || kg <= 0 ? null : Math.round(kg * 1000);
}

/**
 * The exercises of a session, in order.
 *
 * With a snapshot, the session's own list is the order and every entry is
 * present whether or not it has a set yet; a set whose exercise the snapshot
 * does not name is appended, so nothing recorded can ever be hidden.
 * Without one — a free session — the order is the one the session says
 * (`exerciseOrder`, D245), and where it says none the order the sets were
 * added in, exactly as it always was.
 */
function groupSets(
  sets: GymSetRecord[],
  exercises: ExerciseRecord[],
  bodyweightGrams: number | null,
  snapshot: readonly GymSessionExerciseSnapshot[] | undefined,
  metric: GymMetric | null,
  /** A free session's own order (D245); never read beside a snapshot. */
  freeOrder?: readonly string[],
): SessionExercise[] {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const order: string[] = [];
  const grouped = new Map<string, GymSetRecord[]>();
  const sources = new Map<string, SessionExerciseSource>();
  const snapshotNames = new Map<string, string>();
  for (const entry of [...(snapshot ?? [])].sort((a, b) => a.order - b.order)) {
    if (grouped.has(entry.exerciseId)) continue;
    grouped.set(entry.exerciseId, []);
    order.push(entry.exerciseId);
    sources.set(entry.exerciseId, entry.source);
    snapshotNames.set(entry.exerciseId, entry.name);
  }
  for (const set of [...sets].sort(bySetOrder)) {
    const list = grouped.get(set.exerciseId);
    if (list) list.push(set);
    else {
      grouped.set(set.exerciseId, [set]);
      order.push(set.exerciseId);
    }
  }
  if (snapshot === undefined && freeOrder !== undefined) {
    // The order the user gave the day; what it does not name comes after,
    // in the order its sets were added.
    const place = new Map(freeOrder.map((exerciseId, index) => [exerciseId, index]));
    const added = new Map(order.map((exerciseId, index) => [exerciseId, index]));
    order.sort((a, b) => (place.get(a) ?? freeOrder.length + added.get(a)!) - (place.get(b) ?? freeOrder.length + added.get(b)!));
  }

  return order.map((exerciseId) => {
    const list = grouped.get(exerciseId)!;
    const best = bestOfDay(list, bodyweightGrams, metric);
    return {
      shares: sharesNow(byId.get(exerciseId), exerciseId, list),
      exercise:
        byId.get(exerciseId) ??
        /* A built-in the device has not stored yet — the catalogue is
           written when the picker first opens — is what the catalogue says
           it is: a plan can name one before that, and a hold in it must not
           ask for a weight. */
        catalogueRecord(exerciseId, '') ??
        /* An exercise that has been deleted still has to render its history:
           the sets know their own muscles, and the snapshot its name, so
           nothing is lost. */
        ({
          id: exerciseId,
          name: snapshotNames.get(exerciseId) ?? exerciseId,
          muscles: (list[0]?.shares ?? []).map((entry) => entry.muscle),
          builtIn: false,
          loadType: list[0]?.loadType ?? 'external',
          durationSeconds: null,
          attributes: {},
          createdAt: '',
          updatedAt: '',
        } satisfies ExerciseRecord),
      sets: list,
      bestScore: best?.score ?? null,
      bestSetId: best?.set.id ?? null,
      source: snapshot === undefined ? null : (sources.get(exerciseId) ?? 'extra'),
      lastRecorded: null,
      unit: null,
      marks: {},
      seen: NO_LOAD_HISTORY,
      against: null,
    };
  });
}

/** The distribution a new set would carry; for an exercise that is gone, the one its sets do. */
function sharesNow(exercise: ExerciseRecord | undefined, exerciseId: string, sets: readonly GymSetRecord[]): MuscleShare[] {
  try {
    return distributionOf(exercise, exerciseId);
  } catch {
    return sets[0]?.shares ?? [];
  }
}

/**
 * A stored set as the pure pipeline wants it: reps and the **effective load**.
 *
 * The load is resolved here rather than in `core/gym/performance.ts` because
 * resolving it needs the user's dated bodyweight history, which is storage's
 * business. A set whose load cannot be resolved — a pull-up before the user
 * ever weighed themselves, an assistance heavier than they are — comes back
 * `null` and is dropped, exactly as a zero-rep set already is. Dropped is not
 * scored zero: it describes no work anyone can measure, and this app does not
 * turn "we cannot tell" into "you failed".
 */
const toSetInput = (set: GymSetRecord, bodyweightGrams: number | null): SetInput | null => {
  // A set held for time has no load to resolve (K8): it is its seconds.
  if (set.loadType === 'timed') {
    if (set.seconds === undefined) return null;
    return {
      id: set.id,
      reps: 0,
      weightGrams: 0,
      seconds: set.seconds,
      order: set.order,
      ...(set.warmUp === true ? { warmUp: true as const } : {}),
    };
  }
  const load = effectiveLoadGrams({
    ...(set.loadType === undefined ? {} : { loadType: set.loadType }),
    weightGrams: set.weightGrams,
    bodyweightGrams,
  });
  if (load === null) return null;
  return {
    id: set.id,
    reps: set.reps,
    weightGrams: load,
    // Where the body is part of the load, what was on the bar is said apart.
    ...(needsBodyweight(set.loadType)
      ? { barGrams: set.loadType === 'assisted' ? -set.weightGrams : set.weightGrams }
      : {}),
    order: set.order,
    // Only on a marked set: an unmarked one keeps the shape it always had.
    ...(set.warmUp === true ? { warmUp: true as const } : {}),
  };
};

/**
 * The exercise-day value of one exercise's sets on one day, by the same
 * functions the replay uses — never a reckoning of the screen's own.
 */
function bestOfDay(
  sets: GymSetRecord[],
  bodyweightGrams: number | null,
  metric: GymMetric | null,
): BestSet | null {
  const inputs: SetInput[] = [];
  for (const set of sets) {
    const input = toSetInput(set, bodyweightGrams);
    if (input) inputs.push(input);
  }
  return metric === null ? null : bestWorkingSet(inputs, metric.repsDivisor);
}

export interface AddSetInput {
  sessionId: string;
  exerciseId: string;
  reps: number;
  /**
   * What the user entered: the bar for an external lift, the added weight for
   * a bodyweight one, the assistance for an assisted one. Which of the three
   * it is comes from the exercise's load type, and is recorded on the set.
   */
  weightGrams: number;
  /**
   * The unit the load was typed in (K7). Named by a caller whose user chose
   * one at the set; without it the set takes the exercise's unit — that of
   * its latest set — and, for an exercise with no set, the setting.
   */
  weightUnit?: WeightUnit;
  /**
   * The seconds held, for an exercise held for time (K8) — and then all
   * there is: reps and weight are not read. Whole, and at least one.
   */
  seconds?: number;
  /** The workout this set begins (`newSession`): stored with it, in one write, unless it stands already. */
  begins?: GymSessionRecord | undefined;
}

/** A set held for time without its seconds: nothing was done, and nothing is stored (D128). */
export class MissingSecondsError extends Error {
  constructor() {
    super('a set held for time needs a whole number of seconds, at least one');
    this.name = 'MissingSecondsError';
  }
}

const wholeSeconds = (value: number | undefined): number | null => {
  if (value === undefined || !Number.isFinite(value)) return null;
  const seconds = Math.round(value);
  return seconds >= 1 ? seconds : null;
};

/**
 * Adds one set.
 *
 * The distribution is taken from the exercise **now** and stored on the
 * set (K2, D220), so a distribution corrected later changes what the
 * exercise counts towards from that point forward and cannot reach into a
 * workout already done.
 */
export async function addSet(
  input: AddSetInput,
  reference: DateKey = today(),
): Promise<GymSetRecord> {
  const stored = await gymSessionsRepository.get(input.sessionId);
  const session = stored ?? input.begins;
  if (!session) throw new Error(`Unknown session ${input.sessionId}`);
  await assertEditable(session.date, reference);

  const [exercise, existing] = await Promise.all([
    exercisesRepository.get(input.exerciseId),
    gymSetsRepository.listBySession(input.sessionId),
  ]);

  // A built-in is loaded as its catalogue entry says, stored or not (D231).
  const loadType = catalogueLoadType(input.exerciseId) ?? exercise?.loadType ?? 'external';
  // What was done, by the kind of exercise (K8): seconds and nothing else,
  // or a load with its repetitions and the unit the load was typed in (K7).
  let done: Pick<GymSetRecord, 'weightGrams' | 'reps' | 'seconds' | 'weightUnit'>;
  if (loadType === 'timed') {
    const seconds = wholeSeconds(input.seconds);
    if (seconds === null) throw new MissingSecondsError();
    done = { weightGrams: 0, reps: 0, seconds };
  } else {
    done = {
      weightGrams: Math.max(0, Math.round(input.weightGrams)),
      reps: Math.max(0, Math.round(input.reps)),
      weightUnit: input.weightUnit ?? (await unitFor(input.exerciseId)),
    };
  }

  const createdAt = nowIso();
  const record: GymSetRecord = {
    id: createId('set'),
    sessionId: input.sessionId,
    exerciseId: input.exerciseId,
    date: session.date,
    ...done,
    // After the highest order, not at the count: with a set removed, the
    // count is an order a remaining set already has.
    order: existing.reduce((max, set) => Math.max(max, set.order), -1) + 1,
    shares: distributionOf(exercise, input.exerciseId),
    // The load type is copied **now** for the same reason: reclassifying an
    // exercise later cannot reach a workout already done.
    loadType,
    createdAt,
    capturedDayV1: toDateKey(new Date(createdAt)),
  };
  // A new set reopens a finished workout (STOP 2, decision 2): it is running
  // again until "Fertig". Correcting a set already there does not reopen it.
  const reopened = typeof session.finishedAt === 'string';
  await insertSet(record, reopened ? { ...session, finishedAt: null, updatedAt: createdAt } : stored ? undefined : session);
  return record;
}

/**
 * Confirms the row at `place` — the set that comes after `place` sets of
 * the exercise in this session — and adds nothing where the exercise holds
 * another number of sets by the time this runs (D131, D237).
 *
 * A row confirms itself when it is left with something typed, and its check
 * confirms it too. One finger can do both: the tap on the check takes the
 * focus out of the field first. Both are the same row, and the row is
 * decided from what is stored when its turn comes — whichever arrives
 * second finds the set there and writes none.
 */
export async function confirmRow(
  input: AddSetInput & { place: number },
  reference: DateKey = today(),
): Promise<GymSetRecord | null> {
  const { place, ...set } = input;
  const existing = await gymSetsRepository.listBySession(input.sessionId);
  if (existing.filter((entry) => entry.exerciseId === input.exerciseId).length !== place) return null;
  return addSet(set, reference);
}

/**
 * Another set of an exercise, the same as the one before it — what "+ Satz"
 * does, because the next set is almost always the same one again. The set
 * before is read when this runs, so an edit saved a moment earlier is
 * copied too. With no set before it, nothing is added: a 0×0 set is never
 * stored (D128).
 *
 * Reps and weight are copied, with the unit the weight was typed in, and
 * the seconds of a set held for time; **the warm-up mark is not** (D151).
 * A new set is a working set until the user marks it — the set after the
 * last warm-up is usually the first set of the work.
 */
export async function repeatLastSet(
  sessionId: string,
  exerciseId: string,
  reference: DateKey = today(),
): Promise<GymSetRecord | null> {
  const sets = (await gymSetsRepository.listBySession(sessionId))
    .filter((set) => set.exerciseId === exerciseId)
    .sort(bySetOrder);
  const last = sets[sets.length - 1];
  if (!last) return null;
  return addSet(
    {
      sessionId,
      exerciseId,
      reps: last.reps,
      weightGrams: last.weightGrams,
      ...(last.weightUnit === undefined ? {} : { weightUnit: last.weightUnit }),
      ...(last.seconds === undefined ? {} : { seconds: last.seconds }),
    },
    reference,
  );
}

/** A session's sets in the order they were done: by order, then by when they were stored. */
function bySetOrder(a: GymSetRecord, b: GymSetRecord): number {
  return a.order - b.order || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

/**
 * Changes one set, wherever a set may still be changed (D133).
 *
 * `warmUp` sets or takes off the warm-up mark (D151): a fact on the set,
 * written as `true` and removed again — never stored as `false`, so a set
 * whose mark was taken off is the record it was before. Correcting or
 * marking a set does not reopen a finished workout; only a new set does.
 *
 * A set keeps its kind and its unit (K7, K8): a set held for time takes new
 * seconds and nothing else — fewer than one is no correction and changes
 * nothing — and a loaded set takes reps and weight, in the unit it was
 * typed in. Neither is ever turned into the other.
 */
export async function updateSet(
  id: string,
  patch: { reps?: number; weightGrams?: number; warmUp?: boolean; seconds?: number },
  reference: DateKey = today(),
): Promise<GymSetRecord | undefined> {
  const set = await gymSetsRepository.get(id);
  if (!set) return undefined;
  await assertEditable(set.date, reference);
  const next: GymSetRecord =
    set.loadType === 'timed'
      ? { ...set, seconds: wholeSeconds(patch.seconds) ?? set.seconds ?? 0 }
      : {
          ...set,
          reps: patch.reps === undefined ? set.reps : Math.max(0, Math.round(patch.reps)),
          weightGrams:
            patch.weightGrams === undefined ? set.weightGrams : Math.max(0, Math.round(patch.weightGrams)),
        };
  if (patch.warmUp === true) next.warmUp = true;
  else if (patch.warmUp === false) delete next.warmUp;
  await gymSetsRepository.put(next);
  // The first mark ever ends the hint that says where the mark is (D175).
  if (patch.warmUp === true) await settingsRepository.noteWarmUpMarkUsed();
  return next;
}

/**
 * Sets the warm-up mark of a set, or takes it off (D151).
 *
 * Decided from the set as it is stored when this runs, not from the render
 * the tap came from — the rule every workout action follows (D131).
 */
export async function toggleWarmUp(
  id: string,
  reference: DateKey = today(),
): Promise<GymSetRecord | undefined> {
  const set = await gymSetsRepository.get(id);
  if (!set) return undefined;
  return updateSet(id, { warmUp: set.warmUp !== true }, reference);
}

/** What removing a set took away: the set as stored, and the session if it went too. */
export interface RemovedSet {
  set: GymSetRecord;
  /** The session, as it was, when this was its last set (D137); otherwise `null`. */
  session: GymSessionRecord | null;
}

/**
 * Removes a set and returns what went, for an undo to put back. A session the
 * user empties goes with its last set (D137): a session without sets should
 * not exist, so it no longer counts towards the week either. A session that
 * was stored empty before P6 is not touched by anything here.
 */
export async function removeSet(
  id: string,
  reference: DateKey = today(),
): Promise<RemovedSet | undefined> {
  const set = await gymSetsRepository.get(id);
  if (!set) return undefined;
  await assertEditable(set.date, reference);
  return { set, session: await takeAway(set.sessionId, [set]) };
}

/** Whether a workout on `date` may still take a set (D133) — for a draft's editable flag. */
export function workoutWritable(date: DateKey, reference: DateKey = today()): Promise<boolean> {
  return sessionWritableOn(date, reference);
}

/**
 * Takes sets out of a workout, and the workout with its last one (D137) —
 * returned as it was then, otherwise `null`. One write, like `bringBack`: a
 * page that is gone halfway leaves no workout without a set, which would
 * count for its week and stand nowhere to be taken away.
 */
function takeAway(
  sessionId: string,
  sets: readonly GymSetRecord[],
  /** The workout as it stands without them, where it changes. */
  left?: GymSessionRecord,
): Promise<GymSessionRecord | null> {
  return runTransaction([STORES.gymSets, STORES.gymSessions], 'readwrite', async (tx) => {
    const rows = tx.objectStore(STORES.gymSets);
    const sessions = tx.objectStore(STORES.gymSessions);
    for (const set of sets) rows.delete(set.id);
    if (left) sessions.put(left);
    // Only a removal that took sets can empty a workout.
    if (sets.length === 0 || (await toPromise(rows.index('by_session').count(sessionId))) > 0) return null;
    const session = await toPromise<GymSessionRecord | undefined>(sessions.get(sessionId));
    sessions.delete(sessionId);
    return session ?? null;
  });
}

/** Puts sets back as they were, and the workout they are of as it is to stand with them. */
function bringBack(sets: readonly GymSetRecord[], session: GymSessionRecord | null): Promise<void> {
  return runTransaction([STORES.gymSets, STORES.gymSessions], 'readwrite', (tx) => {
    if (session) tx.objectStore(STORES.gymSessions).put(session);
    for (const set of sets) tx.objectStore(STORES.gymSets).put(set);
  });
}

/**
 * Puts a removed set back exactly as it was — same id, same order, same
 * facts — for the workout's undo (WP3, P5). A session that went with it is
 * put back first, same id and same fields (D137). Within the write window.
 */
export async function restoreSet(
  record: GymSetRecord,
  reference: DateKey = today(),
  removedSession: GymSessionRecord | null = null,
): Promise<void> {
  await assertEditable(record.date, reference);
  const gone = !(await gymSessionsRepository.get(record.sessionId));
  if (gone && removedSession?.id !== record.sessionId) throw new Error(`Unknown session ${record.sessionId}`);
  await bringBack([record], gone ? removedSession : null);
}

/**
 * Puts a removed exercise back: its sets exactly as they were, and — in a
 * session that owns its structure — its line at the place it had (WP3, P5).
 */
export async function restoreExercise(
  sessionId: string,
  sets: readonly GymSetRecord[],
  line: GymSessionExerciseSnapshot | null,
  reference: DateKey = today(),
  removedSession: GymSessionRecord | null = null,
): Promise<void> {
  const stored = await gymSessionsRepository.get(sessionId);
  // The session went with this exercise's last set (D137): it comes back as
  // it was, with the line and the sets.
  const session = stored ?? removedSession;
  if (session?.id !== sessionId) throw new Error(`Unknown session ${sessionId}`);
  await assertEditable(session.date, reference);
  let next = stored ? null : session;
  if (line && session.exercises && !session.exercises.some((entry) => entry.exerciseId === line.exerciseId)) {
    const at = Math.min(Math.max(line.order, 0), session.exercises.length);
    const exercises = [...session.exercises];
    exercises.splice(at, 0, line);
    next = { ...session, exercises: exercises.map((entry, index) => ({ ...entry, order: index })), updatedAt: nowIso() };
  }
  await bringBack(sets, next);
}

/** What removing an exercise took away: its sets as stored, its line, and the session if it went too. */
export interface RemovedExercise {
  sets: GymSetRecord[];
  /** The session's own line for it, with the place it had; `null` in a bare session. */
  line: GymSessionExerciseSnapshot | null;
  /** The session, as it was without this line, when no set was left in it (D137). */
  session: GymSessionRecord | null;
}

/**
 * Removes an exercise and every set of it, while their day can still be
 * written (D133), and returns exactly what went, for an undo to put back
 * (D131). Every rule is checked before anything is deleted, so a refusal
 * removes nothing.
 */
export async function removeExerciseFromSession(
  sessionId: string,
  exerciseId: string,
  reference: DateKey = today(),
): Promise<RemovedExercise> {
  const [session, all] = await Promise.all([
    gymSessionsRepository.get(sessionId),
    gymSetsRepository.listBySession(sessionId),
  ]);
  const sets = all.filter((set) => set.exerciseId === exerciseId).sort(bySetOrder);
  const line = session?.exercises?.find((entry) => entry.exerciseId === exerciseId) ?? null;
  for (const set of sets) await assertEditable(set.date, reference);
  if (session && line) await assertEditable(session.date, reference);

  // The session's own snapshot forgets it too, so a planned exercise the
  // user removed does not come back as an empty line. The plan is untouched.
  const left =
    session?.exercises && line
      ? {
          ...session,
          exercises: session.exercises
            .filter((entry) => entry.exerciseId !== exerciseId)
            .map((entry, index) => ({ ...entry, order: index })),
          updatedAt: nowIso(),
        }
      : undefined;
  return { sets, line, session: await takeAway(sessionId, sets, left) };
}

/**
 * Begins a workout of its own on `date`: a new session, every time (D250).
 * A day can hold more than one workout; a running one is continued by the
 * launcher opening its id (`runningSessionOn`), never by this.
 *
 * A free workout is a bare session; a planned one carries its lines as its
 * own snapshot and names its plan. **It is not stored here** (D128): its
 * first saved set stores it with itself, in one write (`addSet`, `begins`),
 * so a session without a set does not exist — not even where the page is
 * gone between the two.
 */
export async function newSession(
  date: DateKey = today(),
  reference: DateKey = today(),
  planned: { planId: string | null; exercises: GymSessionExerciseSnapshot[] } | null = null,
): Promise<GymSessionRecord> {
  // Checked first: no workout begins on a day that can no longer be written (D133).
  await assertSessionWritable(date, reference);
  const snapshot = await ensureCurrentSnapshot();
  // Running until "Fertig" says otherwise (D129).
  return newSessionRecord({
    date,
    configSnapshotId: snapshot.id,
    ...(planned === null ? {} : { planId: planned.planId, exercises: planned.exercises }),
  });
}

/** `newSession`, stored before its first set. The app never does it; a test that logs a day does. */
export async function createSession(...of: Parameters<typeof newSession>): Promise<GymSessionRecord> {
  return gymSessionsRepository.put(await newSession(...of));
}

/**
 * Records that the user finished the workout (D129): "Fertig" was tapped.
 * A fact about the session, read by nothing derived. A session outside the
 * write window is left as it is.
 */
export async function finishSession(
  sessionId: string,
  reference: DateKey = today(),
): Promise<GymSessionRecord | undefined> {
  const session = await gymSessionsRepository.get(sessionId);
  if (!session || !(await sessionWritableOn(session.date, reference))) return session;
  const next: GymSessionRecord = { ...session, finishedAt: nowIso(), updatedAt: nowIso() };
  await gymSessionsRepository.put(next);
  return next;
}

/* ── The workout, once it is done ───────────────────────────────────────── */

/** One exercise of a workout that is done, for the closing screen. */
export interface DoneExercise {
  exerciseId: string;
  name: string;
  /** Its saved sets, the warm-ups among them. */
  sets: number;
  /**
   * The set that speaks for it, as it was typed, and how it is written: a
   * set with seconds is a hold, whatever the exercise is today. `null`
   * where none can be scored — warm-ups alone, or a body never weighed.
   */
  best: { set: GymSetRecord; loadType: ExerciseLoadType } | null;
  /** How it went against last time (`againstLast`); `null` where the two cannot be compared. */
  says: AgainstLast | null;
}

/**
 * What the closing screen says about a workout (contract §10) — read from
 * the session's sets when it is shown, and stored nowhere.
 */
export interface WorkoutSummary {
  session: GymSessionRecord;
  /**
   * Whole minutes between the sets, by when they were saved: the sittings
   * that began on the workout's own day, a pause of more than an hour left
   * out (`workoutMinutes`, D241). `null` where the sets say no span: a
   * single set, or a workout entered for another day than the one it was
   * typed on. `finishedAt` is not read (D129).
   */
  minutes: number | null;
  /** Every saved set, the warm-ups among them. */
  sets: number;
  /** How many of the exercises that have a last time went better than then, a record among them. */
  against: { better: number; of: number };
  /**
   * The groups trained today, in the order of the ten: every group an
   * exercise with a set counts for (K2), by the distribution the sets were
   * logged under.
   */
  trained: MuscleGroup[];
  /**
   * How much of the day's sets went to each of those groups: the shares of
   * every saved set, added up over the groups the set counts for (K2). It
   * says which side of the body shows more of the work — the choice of a
   * picture, read by nothing that rates.
   */
  work: Partial<Record<MuscleGroup, number>>;
  /**
   * The groups an exercise went better in than last time, a record among
   * them, each with the largest share it holds of such an exercise: what
   * the closing's body shows in green. A picture of this one workout — no
   * state, and read by nothing that rates.
   */
  gained: Partial<Record<MuscleGroup, number>>;
  /** The exercises with a set, in the workout's order — what «Als Plan speichern» takes too. */
  exercises: DoneExercise[];
}

export async function loadWorkoutSummary(
  sessionId: string,
  reference: DateKey = today(),
): Promise<WorkoutSummary | null> {
  const view = await loadSession(sessionId, reference);
  if (!view) return null;
  const done = view.exercises.filter((entry) => entry.sets.length > 0);
  const minutes = workoutMinutes(
    done.flatMap((entry) => entry.sets.map((set) => set.createdAt)),
    view.session.date,
  );
  const trained = new Set<MuscleGroup>();
  const work: Partial<Record<MuscleGroup, number>> = {};
  const gained: Partial<Record<MuscleGroup, number>> = {};
  for (const entry of done) {
    // The distribution the sets carry, never today's catalogue (K2).
    const { shares } = entry.sets[0]!;
    const better = wentBetter(entry.against?.says ?? null);
    for (const muscle of groupsOf(shares)) {
      trained.add(muscle);
      if (better) gained[muscle] = Math.max(gained[muscle] ?? 0, shareOf(shares, muscle));
    }
    for (const set of entry.sets) {
      for (const { muscle, share } of set.shares) {
        if (sharesEnough(share)) work[muscle] = (work[muscle] ?? 0) + share;
      }
    }
  }
  const exercises = done.map((entry): DoneExercise => {
    const set = entry.sets.find((candidate) => candidate.id === entry.against?.setId);
    return {
      exerciseId: entry.exercise.id,
      name: entry.exercise.name,
      sets: entry.sets.length,
      best: set ? { set, loadType: set.seconds !== undefined ? 'timed' : (set.loadType ?? 'external') } : null,
      says: entry.against?.says ?? null,
    };
  });
  const compared = exercises.filter(({ says }) => says !== null && says.kind !== 'first');
  return {
    session: view.session,
    minutes,
    sets: done.reduce((sum, entry) => sum + entry.sets.length, 0),
    against: { better: compared.filter(({ says }) => wentBetter(says)).length, of: compared.length },
    trained: MUSCLE_GROUPS.filter((muscle) => trained.has(muscle)),
    work,
    gained,
    exercises,
  };
}

/** Today's workout while it is under way. */
export interface RunningWorkout {
  sessionId: string;
  /**
   * `plan`: a session with planned exercises, stated as the share of them
   * that has a saved set. `free`: everything else, stated as counts.
   */
  kind: 'plan' | 'free';
  /** Planned exercises with at least one saved set (plan only). */
  done: number;
  /** Planned exercises still in the session (plan only; extras excluded). */
  planned: number;
  /** done ÷ planned as a whole percent (plan only, else `null`). */
  percent: number | null;
  /** Exercises with at least one saved set. */
  exercises: number;
  /** Saved sets. */
  sets: number;
}

/**
 * The day's running workout, where there is one, with what the dock says
 * of it. **Read through `runningSessionOn`**, the one reading of "running"
 * the launcher reads too: the dock's word and what its tap opens can never
 * name two workouts. Read only.
 */
export async function loadRunningWorkout(date: DateKey = today()): Promise<RunningWorkout | null> {
  const session = await runningSessionOn(date);
  if (session === null) return null;
  const sets = await gymSetsRepository.listBySession(session.id);
  const trained = new Set(sets.map((set) => set.exerciseId));
  // Each planned exercise once, as the workout shows it: a plan may list one
  // twice, and the screen groups by exercise.
  const planned = [
    ...new Set((session.exercises ?? []).filter((entry) => entry.source === 'plan').map((entry) => entry.exerciseId)),
  ];
  if (planned.length === 0) {
    return { sessionId: session.id, kind: 'free', done: 0, planned: 0, percent: null, exercises: trained.size, sets: sets.length };
  }
  const done = planned.filter((exerciseId) => trained.has(exerciseId)).length;
  return {
    sessionId: session.id,
    kind: 'plan',
    done,
    planned: planned.length,
    percent: Math.round((done / planned.length) * 100),
    exercises: trained.size,
    sets: sets.length,
  };
}

/**
 * The workout of `date` that is running — at least one saved set, and not
 * finished (`finishedAt === null`) — or `null` (D250). Where more than one
 * is, the latest in the order of the day's workouts: a new set reopens a
 * finished one (D137), so the running one need not be the last begun.
 *
 * **The one reading of "running"** (`workoutRuns`): the dock's word
 * (`loadRunningWorkout` is built on it) and every start — the dock, a
 * plan's card, the plan's screen, «Freies Training», «Letzte 7 Tage»
 * (`useTrainingLauncher`) — read it, so they can never disagree. A workout
 * of another day is never today's, however long it was left open. Read
 * only, never created.
 */
export async function runningSessionOn(date: DateKey = today()): Promise<GymSessionRecord | null> {
  const open = (await gymSessionsRepository.listByDate(date)).filter((session) => session.finishedAt === null);
  for (const session of open.sort(compareWorkouts).reverse()) {
    const sets = (await gymSetsRepository.listBySession(session.id)).length;
    if (workoutRuns({ finishedAt: session.finishedAt, sets })) return session;
  }
  return null;
}

/**
 * Whether a workout runs (D129, D250): it holds a set and was never ended.
 * What every start continues (`runningSessionOn`), and what a list of a
 * day's workouts reads to say before a tap what that tap will do.
 */
export function workoutRuns(workout: Pick<DayWorkout, 'finishedAt' | 'sets'>): boolean {
  return workout.finishedAt === null && workout.sets > 0;
}

/** One workout of a day, as a list of the day's workouts names it. */
export interface DayWorkout {
  sessionId: string;
  /** The day it is a workout of (`GymSessionRecord.date`). */
  date: DateKey;
  /** The plan it was started from; `null` for a free one. */
  planId: string | null;
  /**
   * The plan's name of today, for a screen to say; `null` for a free
   * workout and for one whose plan is no longer stored.
   */
  planName: string | null;
  /** How many sets it holds. */
  sets: number;
  /**
   * When it began (`performedAt`): the moment its session was made. What
   * tells two workouts of one name on one day apart, where a row says it —
   * and only where it lies on `date`: a workout entered later for a past
   * day began on the day it was typed.
   */
  performedAt: string;
  /** When it was ended (D129); `null` while it runs. A fact, read by nothing derived. */
  finishedAt: string | null;
}

/**
 * The workouts of a day, in the order they began (D250): each with what a
 * row says of it. Read from the sessions and the sets every time.
 */
async function workoutsOf(sessions: readonly GymSessionRecord[]): Promise<DayWorkout[]> {
  const plans = new Map((await gymPlansRepository.getAll()).map((plan) => [plan.id, plan.name]));
  const out: DayWorkout[] = [];
  for (const session of [...sessions].sort(compareWorkouts)) {
    out.push({
      sessionId: session.id,
      date: session.date,
      planId: session.planId,
      planName: session.planId === null ? null : (plans.get(session.planId) ?? null),
      sets: (await gymSetsRepository.listBySession(session.id)).length,
      performedAt: session.performedAt,
      finishedAt: session.finishedAt,
    });
  }
  return out;
}

/**
 * The workouts of `date` that hold a set, in the order they began (D250) —
 * running and ended alike, each with its name, its number of sets and
 * whether it was ended. What the chooser lists under «Heute». Read only.
 */
export async function sessionsOn(date: DateKey = today()): Promise<DayWorkout[]> {
  return (await workoutsOf(await gymSessionsRepository.listByDate(date))).filter((workout) => workout.sets > 0);
}

/* ── The history, read and derived ──────────────────────────────────────── */

/**
 * Everything the screens show about training, as of one day (K1 to K3).
 *
 * **Derived from the sets on every load, and from all of them**: the trend
 * of an exercise has no window of time, a record is over all time, and
 * when a group was last trained may lie months back. Nothing here is
 * stored, so an edit inside the write window simply produces a different
 * answer next time — and an edit is the only thing that can. What reading
 * and deriving the whole history costs is measured (`gymLoadCost.test.ts`).
 */
export interface GymOverview {
  sixPackRating?: number;
  comparisons?: Map<string,Comparison>;
  /** The day it was read for: sets dated after it are not in it. */
  today: DateKey;
  /**
   * The metric everything was computed under: the one in force on `today`
   * (K1), or `null` before the app is set up — then nothing is derived.
   */
  metric: GymMetric | null;
  /** Every exercise-day of the history, by date and exercise id. */
  days: ExerciseDay[];
  /** One trend per exercise, by exercise id (`core/gym/trend.ts`). */
  trends: ExerciseTrend[];
  /** The ten groups today, «Leistungstrend» and «Stärkster» (`core/gym/state.ts`). */
  status: GymStatus;
  /** The record of every exercise, over all time (`core/gym/records.ts`). */
  records: Map<string, StandingRecord>;
  /**
   * Every exercise of every day with **all** of its sets, each set's load
   * resolved exactly as the metric reads it — the warm-ups among them,
   * marked. For what is shown and never scored: the work volume (D152,
   * `core/gym/volume.ts`). By day, exercise and the set's place in its
   * workout.
   */
  sets: ExerciseDayInput[];
  /** Names for whatever the screens need to label, by exercise id. */
  names: Map<string, string>;
  /**
   * The unit of each exercise that has one (K7, question 15b): the unit its
   * latest set was typed in. An exercise without an entry is shown in the
   * setting's unit. For the screen's words only — nothing derived reads it.
   */
  units: Map<string, WeightUnit>;
  /**
   * The unit each set was typed in, by set id (K7) — a set held for time
   * has none. For the screen's words only: the exercise detail prints
   * every set in its own unit (D238). Nothing derived reads it.
   */
  setUnits: Map<string, WeightUnit>;
  /** The stored pauses the state was read with: no day of one counts towards fading. */
  pauses: PausePeriodRecord[];
  /** The training the state was read with that left nothing to compare (`core/gym/state.ts`). */
  otherTraining: OtherTraining[];
  /** Exercises whose sets could not be scored for want of a bodyweight. */
  awaitingBodyweight: string[];
  /**
   * Exercises that were logged with sets that would score, all of them
   * marked as warm-ups — so they have no session (D151). For a screen to
   * say why sets it lists count for nothing; never a result.
   */
  warmUpOnly: string[];
}

/**
 * The sets up to a day, read once, with what resolving their loads and
 * ordering them needs.
 */
interface SetsRead {
  /** In the order the `by_date` index returned them: by date, then record id. */
  sets: GymSetRecord[];
  bodyweightFor(date: DateKey): number | null;
  /** Each workout's place among the workouts of its day (D250). */
  places: WorkoutPlaces;
}

async function readSets(to: DateKey): Promise<SetsRead> {
  const [sets, weights, sessions] = await Promise.all([
    gymSetsRepository.listByDateRange('0000-01-01', to),
    weightEntriesRepository.getAll(),
    gymSessionsRepository.listByDateRange('0000-01-01', to),
  ]);
  return { sets, bodyweightFor: bodyweightReader(weights), places: workoutPlaces(sessions) };
}

/**
 * The bodyweight in force on a day, over every weight the user has ever
 * recorded: a set logged in March is loaded with the last measurement on
 * or before it, and that measurement may well be from February.
 */
function bodyweightReader(weights: readonly { date: DateKey; kg: number }[]): (date: DateKey) => number | null {
  const points: BodyweightPoint[] = [];
  for (const entry of weights) {
    const grams = toGrams(entry.kg);
    if (grams !== null) points.push({ date: entry.date, grams });
  }
  /** One lookup per date rather than per set; the history is walked a lot. */
  const cache = new Map<DateKey, number | null>();
  return (date) => {
    const cached = cache.get(date);
    if (cached !== undefined) return cached;
    const value = bodyweightOn(points, date);
    cache.set(date, value);
    return value;
  };
}

/**
 * One bucket per exercise and day, in the order the sets are given, each
 * set's load resolved.
 *
 * **An exercise-day is one day, however many workouts it holds** (D250):
 * the key is the day and the exercise, never the workout, so the sets of
 * two workouts of a day are one session of the exercise («Einheit») for
 * the metric, the trend, the record and the work volume.
 *
 * The order given is part of the result: the buckets stand in the order of
 * their first set, and a bucket takes its distribution from that set — the
 * day's first set of the exercise, in the order of the day's workouts,
 * where two workouts of a day logged it under two distributions. A set's
 * `order` is its place in the bucket, so of two sets at one score the
 * earlier in the day is named (`bestWorkingSet`): a set's own `order`
 * counts within its workout, and two workouts of a day both begin at 0.
 */
function bucketSets(
  read: Pick<SetsRead, 'bodyweightFor'>,
  sets: readonly GymSetRecord[],
): { inputs: ExerciseDayInput[]; awaitingBodyweight: string[] } {
  const awaiting = new Set<string>();
  const buckets = new Map<string, ExerciseDayInput>();
  for (const set of sets) {
    const key = `${set.date}#${set.exerciseId}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      // The set carries the distribution it was logged under (K2); today's
      // catalogue is never asked.
      bucket = { date: set.date, exerciseId: set.exerciseId, shares: set.shares, sets: [] };
      buckets.set(key, bucket);
    }
    const input = toSetInput(set, read.bodyweightFor(set.date));
    if (input) (bucket.sets as SetInput[]).push({ ...input, order: bucket.sets.length });
    else if (set.loadType === 'bodyweight' || set.loadType === 'assisted') {
      awaiting.add(set.exerciseId);
    }
  }
  return { inputs: [...buckets.values()], awaitingBodyweight: [...awaiting] };
}

/**
 * The sets as the metric reads them, from the stored rows (D150, D250):
 * sorted into the one order of the sums and put into one bucket per
 * exercise and day. Pure, and the same for the same rows in any order —
 * what `loadGymOverview` hands the core.
 */
export function exerciseDayInputs(
  sets: readonly GymSetRecord[],
  places: WorkoutPlaces,
  bodyweightFor: (date: DateKey) => number | null,
): { ordered: GymSetRecord[]; inputs: ExerciseDayInput[]; awaitingBodyweight: string[] } {
  const ordered = [...sets].sort(byDayExerciseAndOrder(places));
  return { ordered, ...bucketSets({ bodyweightFor }, ordered) };
}

/** Code-unit order: the same on every device, whatever its locale collates. */
const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The order the sets are read in (D150): by day, exercise, the order of
 * the day's workouts (`performedAt`, `createdAt`, the session's id — D250),
 * the set's place in its workout, when it was stored, and last its id.
 * Nothing in it depends on the record ids until two sets agree in
 * everything else, so the same sets on another device are read in the
 * same order.
 */
function byDayExerciseAndOrder(places: WorkoutPlaces): (a: GymSetRecord, b: GymSetRecord) => number {
  const done = compareSetsDone(places);
  return (a, b) => compareText(a.date, b.date) || compareText(a.exerciseId, b.exerciseId) || done(a, b);
}

/**
 * The Gym pipeline over the whole history, as of `reference`.
 *
 * **Computed under the metric in force on `reference`** (K1) — today, for
 * every screen: the whole history is read in that day's metric, so the
 * figures of one screen are never in two units.
 */
export async function loadGymOverview(reference: DateKey = today()): Promise<GymOverview> {
  const [exercises, snapshots, pauses, read, choices, settings] = await Promise.all([
    listExercises(),
    configSnapshotsRepository.list(),
    pausePeriodsRepository.getAll(),
    readSets(reference),
    corrections(),
    settingsRepository.get(),
  ]);
  const { ordered, inputs, awaitingBodyweight } = exerciseDayInputs(read.sets, read.places, read.bodyweightFor);
  // In that order the last set of an exercise that names a unit is its
  // latest one: the unit of the exercise (15b).
  const units = new Map<string, WeightUnit>();
  const setUnits = new Map<string, WeightUnit>();
  for (const set of ordered) {
    if (set.weightUnit === undefined) continue;
    units.set(set.exerciseId, set.weightUnit);
    setUnits.set(set.id, set.weightUnit);
  }
  const overview = overviewOf({
    today: reference,
    metric: gymMetricOf(snapshotOn(snapshots, reference)),
    sets: inputs,
    pauses,
    names: new Map(exercises.map((exercise) => [exercise.id, exercise.name])),
    units,
    setUnits,
    awaitingBodyweight: [...awaitingBodyweight],
    sixPackDays: Object.keys(settings?.sixPackRatings ?? {}).filter((date) => date <= reference),
  });
  const contexts = workoutContexts(read.sets,read.places,choices);
  const comparisons = new Map<string,Comparison>();
  const trends = overview.trends.map(trend => {
    const { result,comparison } = comparableTrend(trend,contexts);
    comparisons.set(trend.exerciseId,comparison);
    return result;
  });
  return {...overview,trends,comparisons,sixPackRating:settings?.sixPackRatings?.[reference],status:gymStatus(trends,reference,pauses,overview.otherTraining)};
}

/** What an overview is derived from: what was read, and nothing computed. */
export interface OverviewSource {
  today: DateKey;
  metric: GymMetric | null;
  /** Every exercise of every day up to `today`, with its sets' loads resolved. */
  sets: ExerciseDayInput[];
  pauses: PausePeriodRecord[];
  names: Map<string, string>;
  /** The unit of each exercise, where its sets say one; left out, none does. */
  units?: Map<string, WeightUnit>;
  /** The unit each set was typed in, by set id; left out, none says one. */
  setUnits?: Map<string, WeightUnit>;
  awaitingBodyweight: string[];
  /** The days of a Sixpack-Workout. */
  sixPackDays?: readonly DateKey[];
}

/**
 * The days of training that left nothing to compare: sets that wait for a
 * bodyweight — a day of nothing but empty rows is none — and the core of a
 * Sixpack-Workout.
 */
function otherTrainingOf({ sets, awaitingBodyweight, sixPackDays = [] }: OverviewSource): OtherTraining[] {
  const awaiting = new Set(awaitingBodyweight);
  return [
    ...sets
      .filter((input) => input.sets.length === 0 && awaiting.has(input.exerciseId))
      .map(({ date, shares }) => ({ date, shares })),
    ...sixPackDays.map((date) => ({ date, shares: [{ muscle: 'core' as const, share: 100 }] })),
  ];
}

/**
 * Everything derived, from what was read — pure, and the one composition
 * of the core there is: sessions (K1), trends and states (K3), records.
 * `loadGymOverview` is this over the stored rows; a test hands it rows of
 * its own and gets what the app would show for them.
 */
export function overviewOf(source: OverviewSource): GymOverview {
  const { metric, sets } = source;
  const days = metric === null ? [] : exerciseDays(sets, metric);
  const worked = new Set(days.map((day) => day.exerciseId));
  const warmUpOnly = new Set<string>();
  for (const input of sets) {
    if (worked.has(input.exerciseId)) continue;
    if (input.sets.some((set) => set.warmUp === true && isScorableSet(set))) warmUpOnly.add(input.exerciseId);
  }
  const trends = exerciseTrends(days);
  const otherTraining = otherTrainingOf(source);
  return {
    today: source.today,
    metric,
    days,
    trends,
    status: gymStatus(trends, source.today, source.pauses, otherTraining),
    records: recordsOf(days),
    sets,
    names: source.names,
    units: source.units ?? new Map(),
    setUnits: source.setUnits ?? new Map(),
    pauses: source.pauses,
    otherTraining,
    awaitingBodyweight: [...source.awaitingBodyweight].sort(compareText),
    warmUpOnly: [...warmUpOnly].sort(compareText),
  };
}

/** Every session of one exercise, newest first, for its detail screen. */
export function exerciseHistory(overview: Pick<GymOverview, 'days'>, exerciseId: string): ExerciseDay[] {
  return overview.days
    .filter((day) => day.exerciseId === exerciseId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/* ── The last seven days (block 5, K11, question 18) ────────────────────── */

/** One of the days before today, as «Letzte 7 Tage» offers it. */
export interface LastDay {
  date: DateKey;
  /**
   * The day's workouts, in the order they began (D250) — none, one or
   * more. Every stored workout of the day, as the backup holds it.
   */
  workouts: DayWorkout[];
  /** How the day's Sixpack-Workout went, 0 to 10 — absent where none was done. */
  sixPack?: number;
  /** Whether a workout, a set or a weight entry may still be written for the day (D133). */
  writable: boolean;
  /** Whether the app was set up on that day: a day before it has no configuration. */
  configured: boolean;
}

/**
 * The seven days before `reference`, oldest first, each with its workouts
 * where it has any and with what the write rule says of it.
 *
 * Today is not among them: today's workout is started on Home. Whether a
 * day can be written is the rule's answer for the day's own snapshot
 * (`core/config/closure.ts`) — asked here for all seven at once, never
 * decided by the sheet that shows them.
 */
export async function loadLastDays(reference: DateKey = today(), count = 7): Promise<LastDay[]> {
  const days = lastNDays(addDays(reference, -1), count);
  const first = days[0];
  if (first === undefined) return [];
  const [snapshots, sessions, settings] = await Promise.all([
    configSnapshotsRepository.list(),
    gymSessionsRepository.listByDateRange(first, addDays(reference, -1)),
    settingsRepository.get(),
  ]);
  const out: LastDay[] = [];
  for (const date of days) {
    const config = snapshotOn(snapshots, date);
    out.push({
      date,
      workouts: await workoutsOf(sessions.filter((session) => session.date === date)),
      sixPack: settings?.sixPackRatings?.[date],
      writable: sessionWritable(date, reference, config),
      configured: config !== null,
    });
  }
  return out;
}

/* ── What «Erfolge» reads (block 5, K5) ─────────────────────────────────── */

/** Every weight entry, oldest first — the bodyweight's own history (addendum §4). */
export async function listBodyweight(): Promise<{ date: DateKey; kg: number }[]> {
  return (await weightEntriesRepository.getAll()).map((entry) => ({ date: entry.date, kg: entry.kg }));
}

/** A day on which an exercise's record fell. */
export interface RecordDay {
  exerciseId: string;
  name: string;
  date: DateKey;
  /** How the set is written: a set with seconds is a hold, whatever the exercise is today. */
  loadType: ExerciseLoadType;
  /** The day's best working set, as it was typed. */
  set: GymSetRecord;
  /** By what it beat the record standing before the day, where a step can be named. */
  by: MarkBy | null;
}

/** The sets as the milestones and the list of records read them. */
export interface AchievementFacts {
  /** Every set up to the day it was read for. */
  sets: GymSetRecord[];
  /** The weight entry in force on a day — the latest on or before it — in whole grams. */
  bodyweightGramsOn(date: DateKey): number | null;
  /** The latest days on which an exercise's record fell, newest first. */
  records: RecordDay[];
  /** Names for whatever the screen labels, by exercise id. */
  names: Map<string, string>;
}

/**
 * The days on which records fell, and what the milestones are read from —
 * derived from the sets on every call and stored nowhere (K1, K5).
 *
 * A record day is the same reading the workout gives a row while the set
 * is typed (`dayRecord`): the day's best working set beat the record that
 * stood before the day. The first day of an exercise sets the mark and is
 * none (A7).
 */
export async function loadAchievementFacts(
  reference: DateKey = today(),
  recordLimit = 3,
): Promise<AchievementFacts> {
  const [exercises, snapshots, read] = await Promise.all([
    listExercises(),
    configSnapshotsRepository.list(),
    readSets(reference),
    corrections(),
  ]);
  const names = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
  const metric = gymMetricOf(snapshotOn(snapshots, reference));
  const records: RecordDay[] = [];
  if (metric !== null) {
    const days = new Map<string, Map<DateKey, GymSetRecord[]>>();
    for (const set of [...read.sets].sort(byDayExerciseAndOrder(read.places))) {
      let ofExercise = days.get(set.exerciseId);
      if (!ofExercise) days.set(set.exerciseId, (ofExercise = new Map()));
      const ofDay = ofExercise.get(set.date);
      if (ofDay) ofDay.push(set);
      else ofExercise.set(set.date, [set]);
    }
    for (const [exerciseId, ofExercise] of days) {
      let standing: MarkSet | null = null;
      // In the order of the days: the sets were sorted by date first.
      for (const [date, sets] of ofExercise) {
        const todays = sets.map((set) => markSetOf(set, read.bodyweightFor(set.date)));
        const best = dayRecord({ today: todays, standing, repsDivisor: metric.repsDivisor });
        if (best === null) {
          if (standing === null) standing = bestSet(todays, metric.repsDivisor);
          continue;
        }
        standing = best.set;
        const set = sets.find((candidate) => candidate.id === best.set.id);
        if (!set) continue;
        records.push({
          exerciseId,
          name: names.get(exerciseId) ?? exerciseId,
          date,
          loadType: set.seconds !== undefined ? 'timed' : (set.loadType ?? 'external'),
          set,
          by: best.by,
        });
      }
    }
  }
  records.sort((a, b) => compareText(b.date, a.date) || compareText(a.exerciseId, b.exerciseId));
  return { sets: read.sets, bodyweightGramsOn: read.bodyweightFor, records: records.slice(0, recordLimit), names };
}
