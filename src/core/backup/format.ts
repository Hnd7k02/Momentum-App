import { emptyV5, type V5Data } from '../model/v5';
import { validBody } from '../model/body';
import { validReview, type Review } from '../model/reviews';
import { checks } from './v5';
import { catalogueLoadType } from '../gym/catalogue';
import { GYM_METRIC } from '../config/constants';
import { isValidDateKey, isValidWeekKey } from '../dates';
import { distributionFromRoles, isDistribution } from '../gym/distribution';
import {
  MUSCLE_GROUPS,
  SCHEMA_VERSION,
  TRAINING_PLAN_KIND,
  TRAINING_PLAN_VERSION,
  type ConfigSnapshotRecord,
  type ExerciseRecord,
  type GymSessionRecord,
  type GymSetRecord,
  type PausePeriodRecord,
  type SettingsRecord,
  type TrainingPlanRecord,
  type WeightEntryRecord,
} from '../model';

/**
 * The backup file.
 *
 * Three rules shape it:
 *
 * 1. **Stored facts only.** States, trends, streaks, records and milestones
 *    are derived from the sets on every load, so exporting them would mean
 *    shipping two versions of the truth that could disagree. What is
 *    exported is what cannot be derived.
 * 2. **Validate everything before touching anything.** A backup is opened by
 *    a user who may have edited it, renamed something else to `.json`, or
 *    kept it from another version of the app. None of those may leave a
 *    half-replaced profile behind.
 * 3. **A file of the app before WP4 is refused** (D214). Formats 1 to 3 hold
 *    Mind, Laufen and the rank, and Gym days of two older metrics; the Gym
 *    app starts fresh and takes none of it over. The file stays valid for
 *    the build that wrote it, and the user is told why in one sentence.
 */

export const BACKUP_FORMAT = 'momentum-backup';

/**
 * The envelope version, separate from the record schema version.
 *
 * Format 4 is the first of the Gym app: the same identifier as before, the
 * eight collections of the new database, and every record checked. The
 * numbering continues from the three formats before WP4, so the build
 * before WP4 refuses a new file as "newer" — which is what it is.
 */
export const BACKUP_FORMAT_VERSION = 6;

/** The first format of the Gym app: anything below it is the app before WP4. */
export const FIRST_GYM_FORMAT_VERSION = 4;

export interface BackupData extends V5Data {
  reviews: Review[];
  settings: SettingsRecord | null;
  configSnapshots: ConfigSnapshotRecord[];
  exercises: ExerciseRecord[];
  gymPlans: TrainingPlanRecord[];
  gymSessions: GymSessionRecord[];
  gymSets: GymSetRecord[];
  weightEntries: WeightEntryRecord[];
  pausePeriods: PausePeriodRecord[];
}

/** The collections of a backup, in the order the file carries them. */
export const BACKUP_COLLECTIONS = [
  'settings',
  'configSnapshots',
  'exercises',
  'gymPlans',
  'gymSessions',
  'gymSets',
  'weightEntries',
  'pausePeriods',
  'foods',
  'foodEntries',
  'foodGoals',
  'prAttempts',
  'prPin',
  'reviews',
] as const satisfies readonly (keyof BackupData)[];

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  app: { name: string; version: string };
  data: BackupData;
}

/** What the confirmation step shows before anything is replaced. */
/** What a file holds, as the user counts it. */
export interface BackupCounts {
  /** Workouts in the file. */
  sessions: number;
  /** Sets in the file. */
  sets: number;
  /** What was eaten: the entries of all days. */
  food: number;
  /** Attempts entered by hand in the Hall of Fame. */
  attempts: number;
}

export const backupCounts = (data: Pick<BackupData, 'gymSessions' | 'gymSets' | 'foodEntries' | 'prAttempts'>): BackupCounts => ({
  sessions: data.gymSessions.length,
  sets: data.gymSets.length,
  food: data.foodEntries.length,
  attempts: data.prAttempts.length,
});

export interface BackupSummary extends BackupCounts {
  exportedAt: string;
  /** Training plans in the file. */
  plans: number;
  firstDay: string | null;
  lastDay: string | null;
}

export type BackupProblem =
  | 'notJson'
  | 'notABackup'
  /** A file of the app before WP4 (formats 1 to 3): never taken over. */
  | 'olderFormat'
  | 'newerFormat'
  | 'newerSchema'
  | 'malformed';

export type ValidationResult =
  | { ok: true; backup: BackupFile; summary: BackupSummary }
  | { ok: false; problem: BackupProblem; details: string[] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';
const isIso = (value: unknown): boolean => isString(value) && !Number.isNaN(Date.parse(value));
const isWholeNumber = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

type Check = (item: Record<string, unknown>) => string | null;

/** A list of records with distinct ids; returns the ids it found. */
function checkList(value: unknown, name: string, check: Check, problems: string[]): Set<string> {
  const ids = new Set<string>();
  if (!Array.isArray(value)) {
    problems.push(`${name} is missing or not a list`);
    return ids;
  }
  value.forEach((item, index) => {
    if (!isObject(item)) {
      problems.push(`${name}[${index}] is not a record`);
      return;
    }
    const id = item.id;
    if (!isString(id) || id.length === 0) problems.push(`${name}[${index}] has no id`);
    else if (ids.has(id)) problems.push(`${name} contains the id ${id} twice`);
    else ids.add(id);
    const problem = check(item);
    if (problem) problems.push(`${name}[${index}] ${problem}`);
  });
  return ids;
}

const KNOWN_MUSCLES: readonly string[] = MUSCLE_GROUPS;
const LOAD_TYPES = ['external', 'bodyweight', 'assisted', 'timed'];

/** A list of known muscle groups, none twice. */
function isMuscleList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((muscle) => isString(muscle) && KNOWN_MUSCLES.includes(muscle)) &&
    new Set(value).size === value.length
  );
}

/** `primaryMuscles`, where a record carries it: known groups, all of them among the record's own. */
function primaryProblem(item: Record<string, unknown>): string | null {
  if (item.primaryMuscles === undefined) return null;
  if (!isMuscleList(item.primaryMuscles)) return 'has primary muscle groups the app does not know';
  const own = item.muscles as string[];
  return item.primaryMuscles.every((muscle) => own.includes(muscle))
    ? null
    : 'names a primary muscle group that is not among its groups';
}

function validateSettings(value: unknown, problems: string[]): void {
  if (value === null) return;
  if (!isObject(value)) {
    problems.push('settings is not a record');
    return;
  }
  if (value.id !== 'settings' || !isIso(value.createdAt) || !isIso(value.updatedAt))
    problems.push('invalid settings identity or timestamps');
  if (value.language !== 'de' && value.language !== 'en') problems.push('settings has no language');
  if (!isValidDateKey(value.firstUseDate)) problems.push('settings has no valid first day');
  if (value.sixPackRatings !== undefined && (
    !isObject(value.sixPackRatings) || Object.entries(value.sixPackRatings).some(
      ([date, score]) => !isValidDateKey(date) || !isWholeNumber(score, 0, 10),
    )
  )) problems.push('invalid Sixpack workout ratings');
  if (value.firstName !== undefined && (
    typeof value.firstName !== 'string' || !value.firstName.trim() ||
    value.firstName !== value.firstName.trim() || value.firstName.length > 32 ||
    /[\u0000-\u001f\u007f]/u.test(value.firstName)
  )) problems.push('invalid first name');
  if (value.weeklyTarget !== null && !isWholeNumber(value.weeklyTarget, 1, 7)) {
    problems.push('settings has no weekly target from 1 to 7');
  }
  if (value.weightUnit !== undefined && value.weightUnit !== 'kg' && value.weightUnit !== 'lb') {
    problems.push('settings has a weight unit the app does not know');
  }
  if (value.warmUpMarkUsed !== undefined && value.warmUpMarkUsed !== true) {
    problems.push('settings has a warm-up mark that is not a mark');
  }
  // When the data was last saved as a file (D246): a moment, or nothing.
  if (value.lastBackupAt !== undefined && !isIso(value.lastBackupAt)) {
    problems.push('settings has a last backup that is not a moment');
  }
  // What the user said about himself for the daily target: absent in every older file.
  if (value.body !== undefined && !validBody(value.body)) {
    problems.push('settings has personal details that are not valid');
  }
  if (value.onboardingCompletedAt !== null && !isIso(value.onboardingCompletedAt)) {
    problems.push('settings has no valid setup time');
  }
}

const validateSnapshot: Check = (item) => {
  if (!isValidDateKey(item.effectiveFrom)) return 'has no valid start date';
  if (!isIso(item.createdAt)) return 'has no valid time';
  const config = item.config;
  if (!isObject(config)) return 'has no configuration';
  if (!isWholeNumber(config.weeklyTarget, 1, 7)) return 'has no weekly target from 1 to 7';
  if (!isWholeNumber(config.sessionWindowDays, 0)) return 'has no write window';
  const metric = config.gymMetric;
  if (!isObject(metric)) return 'has no metric';
  // The metric is a name (K1, D219): a file under another one is not read as this one.
  if (metric.id !== GYM_METRIC.id) return 'has a metric this app does not know';
  if (typeof metric.repsDivisor !== 'number' || !Number.isFinite(metric.repsDivisor) || metric.repsDivisor <= 0) {
    return 'has a metric without its constant';
  }
  if (!isWholeNumber(metric.topSets, 1)) return 'has a metric without its number of sets';
  return null;
};

const validateExercise: Check = (item) => {
  if (!isString(item.name) || item.name.trim() === '') return 'has no name';
  if (typeof item.builtIn !== 'boolean') return 'does not say whether it is built in';
  if (!isMuscleList(item.muscles) || item.muscles.length === 0) return 'has no muscle groups the app knows';
  const primary = primaryProblem(item);
  if (primary) return primary;
  if (item.loadType !== undefined && !LOAD_TYPES.includes(item.loadType as string))
    return 'has an unknown load type';
  // An exercise the user made has one primary group and two more at most
  // (O4): the choice its distribution follows from. A built-in's is the
  // catalogue's, and its record only an anchor.
  if (
    item.builtIn === false &&
    distributionFromRoles(item.muscles as never, item.primaryMuscles as never) === null
  ) {
    return 'is not one primary muscle group and two more at most';
  }
  return null;
};

/** One line of a plan or of a session's own list. */
function lineProblem(line: unknown, sources?: readonly string[]): string | null {
  if (!isObject(line)) return 'has an exercise that is not a record';
  if (!isString(line.exerciseId) || line.exerciseId === '') return 'has an exercise with no id';
  if (!isString(line.name)) return 'has an exercise with no name';
  if (typeof line.order !== 'number' || !Number.isFinite(line.order)) return 'has an exercise with no position';
  if (sources && !sources.includes(line.source as string)) return 'has an exercise with no origin';
  return null;
}

const validatePlan: Check = (item) => {
  if (item.kind !== TRAINING_PLAN_KIND) return 'is not a training plan';
  if (item.version !== TRAINING_PLAN_VERSION) return 'has a training-plan version this app does not know';
  if (!isString(item.name) || item.name.trim() === '') return 'has no name';
  if (!Array.isArray(item.exercises)) return 'has no exercise list';
  for (const line of item.exercises) {
    const problem = lineProblem(line);
    if (problem) return problem;
  }
  return null;
};

const validateSession: Check = (item) => {
  if (item.capturedDayV1 !== undefined && !isValidDateKey(item.capturedDayV1)) return 'has an invalid capture day';
  if (!isValidDateKey(item.date)) return 'has no valid date';
  if (!isValidWeekKey(item.weekKey)) return 'has no valid week';
  if (!isIso(item.performedAt)) return 'has no valid time';
  if (item.finishedAt !== null && !isIso(item.finishedAt)) return 'does not say whether it is finished';
  if (!isString(item.configSnapshotId) || item.configSnapshotId === '') return 'names no configuration';
  if (item.planId !== null && !isString(item.planId)) return 'has an invalid plan reference';
  if (item.exercises !== undefined) {
    if (!Array.isArray(item.exercises)) return 'has an exercise list that is not a list';
    for (const line of item.exercises) {
      const problem = lineProblem(line, ['plan', 'extra']);
      if (problem) return problem;
    }
  }
  // A free workout's own order (D245): distinct exercises, and never beside
  // a list of lines — a workout says its order once.
  if (item.exerciseOrder !== undefined) {
    if (item.exercises !== undefined) return 'says the order of its exercises twice';
    const order = item.exerciseOrder;
    if (
      !Array.isArray(order) ||
      order.some((id) => !isString(id) || id === '') ||
      new Set(order).size !== order.length
    ) {
      return 'has an order of exercises that is not a list of distinct exercises';
    }
  }
  return null;
};

const validateSet: Check = (item) => {
  if (item.capturedDayV1 !== undefined && !isValidDateKey(item.capturedDayV1)) return 'has an invalid capture day';
  if (!isValidDateKey(item.date)) return 'has no valid date';
  if (!isString(item.sessionId) || item.sessionId === '') return 'belongs to no workout';
  if (!isString(item.exerciseId) || item.exerciseId === '') return 'names no exercise';
  if (!isWholeNumber(item.weightGrams, 0)) return 'has no weight in whole grams';
  if (!isWholeNumber(item.reps, 0)) return 'has no whole number of repetitions';
  if (typeof item.order !== 'number' || !Number.isFinite(item.order)) return 'has no position';
  // Every set carries the distribution it was logged under (K2, D220).
  if (!isDistribution(item.shares)) return 'has no distribution over muscle groups that adds up to 100';
  if (item.loadType !== undefined && !LOAD_TYPES.includes(item.loadType as string))
    return 'has an unknown load type';
  // A set is held for time or it is loaded, and says which by what it
  // carries (K8, K7; block 3a): seconds and nothing else, or the unit its
  // load was typed in. Neither is ever filled in from somewhere else.
  if (item.loadType === 'timed') {
    if (!isWholeNumber(item.seconds, 1)) return 'is held for time and has no whole number of seconds';
    if (item.weightGrams !== 0 || item.reps !== 0) return 'is held for time and has a load or repetitions';
    if (item.weightUnit !== undefined) return 'is held for time and has a unit of weight';
  } else {
    if (item.seconds !== undefined) return 'has seconds and is not held for time';
    if (item.weightUnit !== 'kg' && item.weightUnit !== 'lb')
      return 'does not say which unit its load was typed in';
  }
  // A warm-up is a mark that is there or absent, never `false` (D151).
  if (item.warmUp !== undefined && item.warmUp !== true) return 'has a warm-up mark that is not a mark';
  return null;
};

const validateWeightEntry: Check = (item) => {
  if (!isValidDateKey(item.date)) return 'has no valid date';
  if (typeof item.kg !== 'number' || !Number.isFinite(item.kg) || item.kg <= 0) return 'has no weight';
  return null;
};

const validatePause: Check = (item) => {
  if (!isValidDateKey(item.from)) return 'has no valid start date';
  if (item.to !== null && !isValidDateKey(item.to)) return 'has an invalid end date';
  if (item.to !== null && (item.to as string) < (item.from as string)) return 'ends before it begins';
  return null;
};

function summarise(data: BackupData, exportedAt: string): BackupSummary {
  const days = data.gymSessions.map((session) => session.date).sort();
  return {
    exportedAt,
    ...backupCounts(data),
    plans: data.gymPlans.length,
    firstDay: days[0] ?? null,
    lastDay: days[days.length - 1] ?? null,
  };
}

/**
 * Validates a parsed backup completely, before any caller touches storage.
 *
 * Every problem found is reported rather than only the first, because a user
 * who has to fix a file benefits from the whole list.
 */
export function validateBackup(input: unknown): ValidationResult {
  if (!isObject(input) || input.format !== BACKUP_FORMAT) {
    return { ok: false, problem: 'notABackup', details: ['The file is not a Momentum backup'] };
  }

  const formatVersion = input.formatVersion;
  if (!isWholeNumber(formatVersion, 1)) {
    return { ok: false, problem: 'malformed', details: ['The backup has no valid version'] };
  }
  if (formatVersion < FIRST_GYM_FORMAT_VERSION) {
    // The app before WP4 wrote it. Refused whole, whatever it holds: nothing
    // of it is read, so nothing of it can be half taken over.
    return {
      ok: false,
      problem: 'olderFormat',
      details: [`The backup was made by the earlier version of Momentum (format ${formatVersion})`],
    };
  }
  if (formatVersion > BACKUP_FORMAT_VERSION) {
    // A newer app wrote it. Refuse rather than guess at fields we do not know.
    return {
      ok: false,
      problem: 'newerFormat',
      details: [`The backup was made by a newer version of Momentum (${formatVersion})`],
    };
  }

  const schemaVersion = input.schemaVersion;
  if (!isWholeNumber(schemaVersion, 1)) {
    return { ok: false, problem: 'malformed', details: ['The backup has no valid data version'] };
  }
  if (schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      problem: 'newerSchema',
      details: [`The backup holds data from a newer version of Momentum (${schemaVersion})`],
    };
  }
  const legacy = formatVersion === 4;
  if (schemaVersion !== (legacy ? 6 : formatVersion === 5 ? 7 : SCHEMA_VERSION)) {
    // Format 4 began with schema 6: an older schema under it is no file this app wrote.
    return { ok: false, problem: 'malformed', details: ['The backup names a data version this format never had'] };
  }

  const data = input.data;
  if (!isObject(data)) {
    return { ok: false, problem: 'malformed', details: ['The backup contains no data'] };
  }

  const problems: string[] = [];
  if (
    !isIso(input.exportedAt) ||
    !isObject(input.app) ||
    input.app.name !== 'Momentum' ||
    typeof input.app.version !== 'string'
  )
    problems.push('invalid header');
  validateSettings(data.settings, problems);
  const reviews = formatVersion < 6 ? [] : data.reviews;
  if (formatVersion < 6 && 'reviews' in data) problems.push('unexpected reviews');
  checkList(reviews, 'reviews', row => validReview(row) ? null : 'invalid review', problems);
  const extra = emptyV5();
  for (const key of Object.keys(extra) as (keyof V5Data)[]) {
    if (legacy) {
      if (key in data) problems.push('unexpected ' + key);
      continue;
    }
    checkList(data[key], key, (x) => (checks[key](x) ? null : 'invalid record'), problems);
    Object.assign(extra, { [key]: data[key] });
  }
  const snapshotIds = checkList(data.configSnapshots, 'configSnapshots', validateSnapshot, problems);
  checkList(data.exercises, 'exercises', validateExercise, problems);
  checkList(data.gymPlans, 'gymPlans', validatePlan, problems);
  const sessionIds = checkList(data.gymSessions, 'gymSessions', validateSession, problems);
  checkList(data.gymSets, 'gymSets', validateSet, problems);
  checkList(data.weightEntries, 'weightEntries', validateWeightEntry, problems);
  checkList(data.pausePeriods, 'pausePeriods', validatePause, problems);

  /*
   * Self-consistency. Our own exports always satisfy this, and a file that
   * does not would restore a workout the app cannot read back: a set of no
   * workout would count for a day that has none, and a workout without its
   * configuration has no window and no metric.
   */
  if (problems.length === 0) {
    const sessions = data.gymSessions as GymSessionRecord[];
    const kinds = new Map((data.exercises as ExerciseRecord[]).map((e) => [e.id, e.loadType ?? 'external']));
    for (const row of [...extra.prAttempts, ...extra.prPin]) {
      if ((catalogueLoadType(row.exerciseId) ?? kinds.get(row.exerciseId)) !== 'external')
        problems.push('invalid exercise for single');
    }
    const sessionDates = new Map(sessions.map((session) => [session.id, session.date]));
    for (const session of sessions) {
      if (!snapshotIds.has(session.configSnapshotId)) {
        problems.push('a workout refers to a configuration that is not in the backup');
        break;
      }
    }
    for (const set of data.gymSets as GymSetRecord[]) {
      if (!sessionIds.has(set.sessionId)) {
        problems.push('a set belongs to a workout that is not in the backup');
        break;
      }
      if (sessionDates.get(set.sessionId) !== set.date) {
        problems.push('a set is dated on another day than its workout');
        break;
      }
    }
    const settings = data.settings as SettingsRecord | null;
    if (settings !== null && settings.onboardingCompletedAt !== null && settings.weeklyTarget === null) {
      problems.push('the settings are set up without a weekly target');
    }
    if (sessions.length > 0 && settings === null) problems.push('there are workouts without settings');
  }

  if (problems.length > 0) return { ok: false, problem: 'malformed', details: problems };

  const exportedAt = isIso(input.exportedAt) ? (input.exportedAt as string) : '';
  const backup: BackupFile = {
    format: BACKUP_FORMAT,
    formatVersion,
    schemaVersion,
    exportedAt,
    app: isObject(input.app)
      ? { name: String(input.app.name ?? 'Momentum'), version: String(input.app.version ?? '') }
      : { name: 'Momentum', version: '' },
    data: {
      settings: (data.settings ?? null) as SettingsRecord | null,
      configSnapshots: data.configSnapshots as ConfigSnapshotRecord[],
      exercises: data.exercises as ExerciseRecord[],
      gymPlans: data.gymPlans as TrainingPlanRecord[],
      gymSessions: data.gymSessions as GymSessionRecord[],
      gymSets: data.gymSets as GymSetRecord[],
      weightEntries: data.weightEntries as WeightEntryRecord[],
      pausePeriods: data.pausePeriods as PausePeriodRecord[],
      ...extra,
      reviews: reviews as Review[],
    },
  };

  return { ok: true, backup, summary: summarise(backup.data, exportedAt) };
}

/** Parses text and validates it, so a caller handles one failure shape. */
export function parseBackup(text: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, problem: 'notJson', details: ['The file could not be read'] };
  }
  return validateBackup(parsed);
}

export function backupFileName(day: string): string {
  return `momentum-backup-${day}.json`;
}
