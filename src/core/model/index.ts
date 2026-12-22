import type { WeightUnit } from '../gym/weight';
import type { DateKey, WeekKey } from '../dates/types';
import type { BodyProfile } from './body';

/**
 * The records of the Gym app (WP4 block 1b, D214).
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
export const SCHEMA_VERSION = 8;

/**
 * The exercise-day metric a snapshot was written under (K1, D219): the
 * mean of the set scores of the day's **working** sets, the best `topSets`
 * at most, with the set score `effective load × (1 + reps ÷ repsDivisor)`.
 *
 * It is the first metric of this database — every snapshot carries it from
 * the first day — and it is named, so that a later metric can be an era of
 * its own instead of a rewriting of days already read.
 *
 * The divisor is the one constant of the score and is carried here, never
 * in a table: it converts the user's own sets into one another and compares
 * them with nobody (D150).
 */
export interface GymMetricSnapshot {
  /** Names the metric, so a later one can be an era of its own. */
  id: 'meanTopSets';
  /** The score's one constant: effective load × (1 + reps ÷ repsDivisor). */
  repsDivisor: number;
  /** How many of the day's best working sets the mean rests on, at most. */
  topSets: number;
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
  /** The exercise-day metric (K1, D219). */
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
  /** One entry per completed Sixpack workout day. Zero is a valid rating. */
  sixPackRatings?: Record<DateKey, number>;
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
  /** Optional salutation. Never attached to workout or product data. */
  firstName?: string;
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
  /**
   * When this data was last written to a backup file (question 37, D246):
   * the moment of the export, as the file itself states it (`exportedAt`).
   * A fact, recorded when the file was handed to the browser — whether it
   * was kept there nobody can know. The file carries its own moment, so a
   * device that takes a backup in says when that backup was made. Absent
   * means no backup has been made of this data: never a date to assume.
   */
  lastBackupAt?: string;
  /**
   * What the user said about himself for the calculated daily target
   * (`BodyProfile`). Written only together with a goal; absent means he has
   * not said it, and nothing is ever filled in for him. The weight is not in
   * it — that is the weight entry in force — and neither is a result.
   */
  body?: BodyProfile;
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
 * One group's share of an exercise, in whole percent (K2, D220).
 *
 * The shares of one exercise add up to 100. An exercise **belongs to** a
 * group from a share of 20 — for its state, its trend, whether it was
 * trained, the exercises listed under it and the work volume
 * (`core/gym/distribution.ts`); a smaller share is shown in the exercise's
 * distribution bar and counts for nothing.
 */
export interface MuscleShare {
  muscle: MuscleGroup;
  /** A whole number from 1 to 100. */
  share: number;
}

/**
 * How an exercise is loaded, which decides what `weightGrams` on its sets
 * means and how the effective load is reconstructed (D91).
 *
 * - `external`   — the load is the weight on the bar. `weightGrams` is it.
 * - `bodyweight` — the load is the user's body plus anything added.
 *                  `weightGrams` is the *added* weight, and may be zero.
 * - `assisted`   — the load is the user's body minus the machine's help.
 *                  `weightGrams` is the *assistance*, and is subtracted.
 * - `timed`      — there is no load: the exercise is held, and a set is the
 *                  seconds it was held for (K8, block 3a). `seconds` is it;
 *                  `weightGrams` and `reps` are zero.
 *
 * The bodyweight itself is never stored on the set: it is a dated fact of its
 * own in `weightEntries`, and replaying it forward from the entries in force
 * on the set's day is what keeps a measurement taken next month out of last
 * month's arithmetic.
 */
export type ExerciseLoadType = 'external' | 'bodyweight' | 'assisted' | 'timed';

/**
 * An exercise: a built-in from the catalogue (`core/gym/catalogue.ts`) or
 * one the user made.
 *
 * `durationSeconds` is reserved and always `null` (D23). An exercise held
 * for time is one whose `loadType` is `timed` (K8, block 3a); how long it
 * was held is a fact of each set (`GymSetRecord.seconds`), not of the
 * exercise.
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
   * Every muscle group the exercise names, most relevant first.
   *
   * Explicit, never inferred from the name. For a built-in it is the
   * catalogue's list and an anchor only — its distribution is the
   * catalogue's (`core/gym/catalogue.ts`). For an exercise the user made it
   * is their choice: one primary group and two more at most (O4).
   */
  muscles: MuscleGroup[];
  /**
   * The subset of `muscles` the exercise trains *primarily*.
   *
   * For an exercise the user made, exactly one: its distribution follows
   * from the choice by one rule — 100, 70/30 or 60/20/20 (O4, D220,
   * `customDistribution`) — and nobody types a percentage.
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

/**
 * One workout. A day can hold more than one (D250): each is a session of
 * its own on the same `date`, and they stand in the order they began —
 * `performedAt`, then `createdAt`, then the id (`core/gym/workoutOrder.ts`).
 * The day still counts once for the week, the streak and an exercise-day.
 */
export interface GymSessionRecord {
  /** Local day at capture (v1). Absent on older entries. Never recalculate on a trip. */
  capturedDayV1?: DateKey;
  id: string;
  date: DateKey;
  weekKey: WeekKey;
  /**
   * When the session was stored — with its first set (D128) — also for a
   * workout entered later for a past day: the order of a day's workouts
   * is the order they were begun in.
   */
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
   * The exercises of a session **without a snapshot**, in the order the
   * workout showed them — a free workout's order (question 16, D245). The
   * ids of the exercises that have a set in the session, written with the
   * first set and whenever the order on the page changes: an exercise
   * logged for the first time, taken away, or moved by its handle.
   *
   * A fact about the workout, read by the screens that list it and by
   * nothing that scores. A set of an exercise the list does not name keeps
   * its place after the named ones, in the order the sets were added.
   *
   * **Absent on a session with a snapshot** — its lines carry their own
   * order, and a session never says its order twice — and on a free session
   * stored before D245, which lists its exercises in the order of their
   * first sets, as it always did. Never backfilled.
   */
  exerciseOrder?: string[];
  /**
   * When the user tapped "Fertig" (D129) — a fact; a later "Fertig"
   * overwrites it.
   *
   * - a timestamp — finished then;
   * - `null` — started and not finished yet (left by going back).
   *
   * Nothing derived reads it. It decides only whether Home offers to
   * continue a workout of today, and whether a start continues one or
   * begins another (D250).
   */
  finishedAt: string | null;
  note: string | null;
  configSnapshotId: string;
  createdAt: string;
  updatedAt: string;
}

/** One set, as it was logged. */
export interface GymSetRecord {
  /** Local day at capture (v1). Absent on older entries. Never recalculate on a trip. */
  capturedDayV1?: DateKey;
  id: string;
  sessionId: string;
  exerciseId: string;
  date: DateKey;
  /**
   * What the user entered for this set, in whole grams, read through
   * `loadType`: the bar for an external lift, the added weight for a
   * bodyweight one, the assistance for an assisted one.
   *
   * Integers cannot drift: two identical sets always score the same. Grams
   * also give the precision a 0.5 kg micro-plate needs with room to spare,
   * and leave the displayed unit entirely to the interface.
   */
  weightGrams: number;
  reps: number;
  /**
   * The seconds the exercise was held for (K8, block 3a) — on a set of a
   * `timed` exercise, and there the whole of what was done: such a set has
   * no load and no repetitions (`weightGrams` and `reps` are zero).
   * **Absent on every other set.**
   */
  seconds?: number;
  /**
   * The unit the load was typed in (K7, question 15a; block 3a) — a fact of
   * the set, recorded and never looked up. The workout shows the set in it,
   * so the number on the screen is the number that was typed; the unit of
   * an exercise is the unit of its latest set, and no second field says so.
   * Nothing that scores reads it: the load is `weightGrams`, whatever the
   * unit. **Every set with a load carries it; a `timed` set has none.**
   */
  weightUnit?: WeightUnit;
  order: number;
  /**
   * The distribution the set was logged under (K2, D220): each group's
   * share of the exercise, in whole percent, adding up to 100.
   *
   * Recorded here rather than looked up, so correcting an exercise's
   * distribution — in the catalogue of a later release, or on an exercise
   * the user made — changes what it counts for *from now on* and cannot
   * reach into a workout already done. Every set of this database carries
   * it from the first day; there is no set without one.
   */
  shares: MuscleShare[];
  /**
   * How this set was loaded, recorded rather than looked up.
   *
   * Absent means `external`.
   */
  loadType?: ExerciseLoadType;
  /**
   * The user marked this set as a warm-up (D151).
   *
   * A fact on the set, off by default: **absent is a working set**. Written
   * when the mark is set and removed when it is taken off — never `false`,
   * never backfilled, never detected. A warm-up set is a set: it opens the
   * session and counts for the week as any other (D128). It never enters
   * the exercise-day value, the record or the work volume.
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
 * A stored fact with two dates. Two things read it (K3, K4, D221, D222): no
 * day of a pause counts towards a muscle being overdue, and a week with a
 * day of pause is neither a break nor a gain of the streak unless it was
 * held or full all the same. Logging is never blocked by one.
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
