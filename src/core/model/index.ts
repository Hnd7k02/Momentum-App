import type { WeightUnit } from '../gym/weight';
import type { DateKey, WeekKey } from '../dates/types';

/**
 * The records of the Gym app (WP4 block 1b, D213).
 *
 * This is the schema of the database `momentum-gym`, which begins at
 * version 6: the numbering continues from the five versions of the database
 * the app had before WP4, so no file of the new app can be taken for an
 * older one. That database (`momentum`) is never opened for writing again
 * and none of its records is read as one of these (`storage/legacyData.ts`
 * copies its rows without interpreting them).
 *
 * Eight stores: the settings, the configuration snapshots, the exercises,
 * the training plans, the sessions, the sets, the weight entries and the
 * pauses. There is no store for a rating, a rank, a streak, a record or a
 * milestone: all of that is derived from the sets on every load.
 */
export const SCHEMA_VERSION = 6;

/**
 * How a window compares the days of one exercise (D150).
 *
 * - `median` — the median of its last k exercise-days against the median of
 *   its first k, with k half the days, rounded down, and three at most. Two
 *   or three days are the last against the first.
 * - `firstLast` — the last day against the first, whatever lies between.
 */
export type GymWindowComparison = 'median' | 'firstLast';

/**
 * The exercise-day metric a snapshot was written under (D150): the best
 * **working** set of the day by the strength score,
 * `effective load × (1 + reps ÷ repsDivisor)`.
 *
 * The divisor is the one constant of the score and is carried here, never
 * in a table: it converts the user's own sets into one another and compares
 * them with nobody.
 */
export interface GymMetricSnapshot {
  /** Names the metric, so a later one can be an era of its own. */
  id: 'bestWorkingSet';
  /** The score's one constant: effective load × (1 + reps ÷ repsDivisor). */
  repsDivisor: number;
  comparison: GymWindowComparison;
}

/**
 * The configuration in force from `effectiveFrom` onwards.
 *
 * A new snapshot is appended whenever one of its values changes, and any
 * past day is read against the latest snapshot whose `effectiveFrom` is on
 * or before it. If the weekly target rises in April, January keeps the
 * target it was lived under. A field that is absent from a snapshot marks
 * an era and is never backfilled (`CLAUDE.md`, "Configuration is
 * historical").
 *
 * The first snapshot is written when the introduction is finished, so a
 * day before it has no configuration and nothing can be written for it.
 */
export interface AppConfigSnapshot {
  /** Workouts a week the user aims for, 1 to 7 (K4). */
  weeklyTarget: number;
  /** Days after a day on which a workout may still be written for it (D132). */
  sessionWindowDays: number;
  /** The exercise-day metric (D150). */
  gymMetric: GymMetricSnapshot;
}

export interface ConfigSnapshotRecord {
  id: string;
  effectiveFrom: DateKey;
  createdAt: string;
  config: AppConfigSnapshot;
}

export type Language = 'de' | 'en';

export interface SettingsRecord {
  /** Singleton. */
  id: 'settings';
  language: Language;
  /** The first day the app was used. */
  firstUseDate: DateKey;
  /**
   * The weekly target in force today, 1 to 7 — `null` until the
   * introduction has asked for it (nothing is chosen for the user, D197).
   * The value a past week was lived under is the snapshot's, never this.
   */
  weeklyTarget: number | null;
  /**
   * The unit weights are shown and typed in (D130). A display preference,
   * never a config snapshot: sets stay integer grams and weight entries
   * kilograms whatever it says. The introduction asks for it; absent means
   * kilograms.
   */
  weightUnit?: WeightUnit;
  /**
   * The user has marked a set as a warm-up at least once (D175). It records
   * that this happened and nothing else: the hint under the sets of a
   * workout stands there until it has and never again after. Absent means it
   * has not happened on this record.
   */
  warmUpMarkUsed?: true;
  onboardingCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The ten muscle groups (D21). */
export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'quadriceps'
  | 'hamstringsGlutes'
  | 'calves'
  | 'forearms';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'quadriceps',
  'hamstringsGlutes',
  'calves',
  'forearms',
];

/**
 * How an exercise is loaded, which decides what `weightGrams` on its sets
 * means and how the effective load is reconstructed (D91).
 *
 * - `external`   — the load is the weight on the bar. `weightGrams` is it.
 * - `bodyweight` — the load is the user's body plus anything added.
 *                  `weightGrams` is the *added* weight, and may be zero.
 * - `assisted`   — the load is the user's body minus the machine's help.
 *                  `weightGrams` is the *assistance*, and is subtracted.
 *
 * The bodyweight itself is never stored on the set: it is a dated fact of its
 * own in `weightEntries`, and replaying it forward from the entries in force
 * on the set's day is what keeps a measurement taken next month out of last
 * month's arithmetic.
 */
export type ExerciseLoadType = 'external' | 'bodyweight' | 'assisted';

/**
 * An exercise: a built-in from the catalogue (`core/gym/catalogue.ts`) or
 * one the user made.
 *
 * `durationSeconds` is reserved and always `null` (D23): an exercise held
 * for time comes with K8.
 */
export interface ExerciseRecord {
  /**
   * Stable for the life of the exercise.
   *
   * A built-in carries a readable, permanent id (`ex_bench_press`); a custom
   * one gets a generated id. Historical comparison joins on this and never on
   * the name, so renaming "Bench Press" to "Flachbank" compares like with
   * like rather than starting a new history.
   */
  id: string;
  /**
   * Every muscle group the exercise counts towards, most relevant first.
   *
   * Explicit, never inferred from the name. An exercise in two groups
   * contributes to both; see `core/gym/performance.ts` for why that cannot
   * amplify its weight.
   */
  muscles: MuscleGroup[];
  /**
   * The subset of `muscles` the exercise trains *primarily* (D92).
   *
   * Primaries share 70 % of the exercise's influence and the rest share 30 %,
   * so a compound movement does not gain total weight by touching more of the
   * body. Absent on a record written before roles existed, which is read as
   * the equal weighting those records were logged under.
   */
  primaryMuscles?: MuscleGroup[];
  /** Exercise names stay English in both language modes, like rank names. */
  name: string;
  /** Ships with the app rather than created by the user. */
  builtIn: boolean;
  /** Absent on a record written before load types existed: `external`. */
  loadType?: ExerciseLoadType;
  durationSeconds: number | null;
  /** Reserved for equipment constraints, favourites and injury constraints. */
  attributes: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** The discriminator every user training plan carries (WP2-1). */
export const TRAINING_PLAN_KIND = 'userTrainingPlan';
export const TRAINING_PLAN_VERSION = 1;

/**
 * One line of a training plan: which exercise, and where in the list.
 *
 * `name` is a snapshot of the display name at the time the line was added.
 * It is never joined on; it is the fallback a plan renders when the id can
 * no longer be resolved, so a plan is readable whatever became of the
 * catalogue or of a custom exercise since.
 */
export interface TrainingPlanExercise {
  exerciseId: string;
  name: string;
  order: number;
}

/**
 * A training plan the user built: a named, ordered list of exercises they
 * train together (WP2-1).
 *
 * The plan is configuration, not history. A session started from it copies
 * its lines into the session's own snapshot (`GymSessionRecord.exercises`)
 * and never reads them back through the plan, so editing, reordering or
 * deleting a plan cannot reach a workout already done.
 *
 * `kind` and `version` are explicit because the store this lives in was
 * declared for a different, never-written shape: a record without the
 * discriminator is not a training plan and is never shown as one.
 */
export interface TrainingPlanRecord {
  id: string;
  kind: typeof TRAINING_PLAN_KIND;
  version: typeof TRAINING_PLAN_VERSION;
  name: string;
  exercises: TrainingPlanExercise[];
  createdAt: string;
  updatedAt: string;
}

/** Where a session's exercise came from: the plan it was started from, or added on the day. */
export type SessionExerciseSource = 'plan' | 'extra';

/**
 * One exercise of a session, as the session itself remembers it (WP2-1).
 *
 * Written once when a planned workout is first persisted, and appended to
 * when an exercise is added during the session. It carries the display
 * name as it stood, so the session renders identically whatever later
 * happens to the plan or the exercise record; it is never resolved through
 * `planId`, which is provenance and nothing more.
 *
 * Only the *structure* lives here — which exercises, in what order, from
 * where. What was lifted is in the sets, exactly as before, and scoring
 * reads only those.
 */
export interface GymSessionExerciseSnapshot {
  exerciseId: string;
  name: string;
  order: number;
  source: SessionExerciseSource;
}

export interface GymSessionRecord {
  id: string;
  date: DateKey;
  weekKey: WeekKey;
  performedAt: string;
  /** Informational provenance only. Session contents are never resolved through it. */
  planId: string | null;
  /**
   * The session's own ordered exercise snapshot.
   *
   * **Absent on a session that was not started from a plan** — every session
   * logged before WP2-1, and every free session after it — and those render
   * from their sets, as they always have. Present means the session owns its
   * structure, including exercises that have no set yet.
   */
  exercises?: GymSessionExerciseSnapshot[];
  /**
   * When the user tapped "Fertig" (D129) — a fact; a later "Fertig"
   * overwrites it.
   *
   * - a timestamp — finished then;
   * - `null` — started and not finished yet (left by going back).
   *
   * Nothing derived reads it. It decides only whether Home offers to
   * continue today's workout.
   */
  finishedAt: string | null;
  note: string | null;
  configSnapshotId: string;
  createdAt: string;
  updatedAt: string;
}

/** One set. Never averaged: the metric is the best set of the day — the best working set since Stage 5b (D150). */
export interface GymSetRecord {
  id: string;
  sessionId: string;
  exerciseId: string;
  date: DateKey;
  /**
   * What the user entered for this set, in whole grams, read through
   * `loadType`: the bar for an external lift, the added weight for a
   * bodyweight one, the assistance for an assisted one.
   *
   * `reps × weight` is compared against a previous workout's, and a
   * comparison of floating-point products is a comparison that can call two
   * identical sets different. Integers cannot drift. Grams also give the
   * precision a 0.5 kg micro-plate needs with room to spare, and leave the
   * displayed unit — kg today, pounds later — entirely to the interface.
   */
  weightGrams: number;
  reps: number;
  order: number;
  /**
   * The muscle groups this set counted towards, as they stood when it was
   * logged.
   *
   * Recorded here rather than looked up, so correcting an exercise's mapping
   * changes what it counts for *from now on* and cannot reach into a workout
   * already done. The same rule as every other configuration change in the
   * app, applied to the one Gym fact that depends on configuration.
   */
  muscles: MuscleGroup[];
  /**
   * The primary groups the set counted towards, as they stood when it was
   * logged. Recorded for the same reason `muscles` is: a mapping corrected
   * today applies forward and cannot reach a workout already done.
   *
   * **Absent marks the era before roles.** A set written by phase 4 has no
   * roles because none were recorded, and it replays under the equal
   * weighting it was actually logged under rather than under a split
   * reconstructed from today's catalogue.
   */
  primaryMuscles?: MuscleGroup[];
  /**
   * How this set was loaded, recorded rather than looked up.
   *
   * Absent means `external`, which is what every set written before load
   * types existed was.
   */
  loadType?: ExerciseLoadType;
  /**
   * The user marked this set as a warm-up (D151).
   *
   * A fact on the set, off by default: **absent is a working set**. Written
   * when the mark is set and removed when it is taken off — never `false`,
   * never backfilled, never detected. A warm-up set is a set: it opens the
   * session and counts for attendance as any other (D128). It never
   * provides the exercise-day value of the Stage 5b metric and never enters
   * the work volume. The metric before Stage 5b does not read it.
   */
  warmUp?: true;
  createdAt: string;
}

export interface WeightEntryRecord {
  id: string;
  date: DateKey;
  kg: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Holiday, illness, injury — a stretch of days the user declared as a pause
 * (D116).
 *
 * A stored fact with two dates. What reads it comes with the new core
 * (K3, K4, block 2a): a pause freezes a muscle's state and keeps a week out
 * of the streak. Logging is never blocked by one.
 *
 * `to` may be `null` for a pause without an end; no flow creates one until
 * the pause becomes a switch (K10, block 5).
 */
export interface PausePeriodRecord {
  id: string;
  from: DateKey;
  /** Null while the pause is still open-ended. */
  to: DateKey | null;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}
