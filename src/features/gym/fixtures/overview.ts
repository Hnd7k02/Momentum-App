import { GYM_METRIC } from '../../../core/config/constants';
import { addDays, type DateKey } from '../../../core/dates';
import { catalogueDistribution } from '../../../core/gym/catalogue';
import { customDistribution } from '../../../core/gym/distribution';
import type { GymMetric } from '../../../core/gym/metric';
import type { ExerciseDayInput, SetInput } from '../../../core/gym/performance';
import type { MuscleStateId } from '../../../core/gym/state';
import type { MuscleGroup, MuscleShare, PausePeriodRecord } from '../../../core/model';
import type { MuscleState } from '../../../components/BodyRenderer';
import { shownTenths } from '../../../core/gym/state';
import type { ShownMuscle } from '../muscleState';
import { overviewOf, type GymOverview } from '../../../storage/services/gymService';

/**
 * An overview for the tests of the screens: what the app would derive from
 * the sets given, by the one composition there is (`overviewOf`) — never a
 * hand-written status, which could say what the core never would.
 */

/** The day the overviews of the tests are read on: a Wednesday. */
export const TODAY: DateKey = '2026-12-09';

/** The metric a device carries from its first day (K1). */
export const METRIC: GymMetric = { ...GYM_METRIC };

/** One set as a test writes it: repetitions, kilograms, and whether it is a warm-up. */
export type SetSpec = readonly [reps: number, kg: number, warmUp?: boolean];

/** One exercise on one day. */
export interface Logged {
  date: DateKey;
  exerciseId: string;
  /**
   * The distribution the day was logged under. A built-in exercise takes
   * the catalogue's where none is given; any other id needs one.
   */
  shares?: readonly MuscleShare[];
  sets: readonly SetSpec[];
}

/** A distribution of an exercise of the user's own: one primary group and up to two more (O4). */
export function own(primary: MuscleGroup, ...others: MuscleGroup[]): MuscleShare[] {
  const shares = customDistribution(primary, others);
  if (!shares) throw new Error('no distribution for this choice');
  return shares;
}

function setsOf(logged: Logged): SetInput[] {
  return logged.sets.map(([reps, kg, warmUp], order) => ({
    id: `${logged.exerciseId}_${logged.date}_${order}`,
    reps,
    weightGrams: Math.round(kg * 1000),
    order,
    ...(warmUp ? { warmUp: true as const } : {}),
  }));
}

export function inputsOf(logs: readonly Logged[]): ExerciseDayInput[] {
  return logs
    .map((logged) => {
      const shares = logged.shares ?? catalogueDistribution(logged.exerciseId);
      if (!shares) throw new Error(`no distribution for ${logged.exerciseId}`);
      return { date: logged.date, exerciseId: logged.exerciseId, shares, sets: setsOf(logged) };
    })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.exerciseId < b.exerciseId ? -1 : a.exerciseId > b.exerciseId ? 1 : 0));
}

export interface OverviewOptions {
  today?: DateKey;
  pauses?: PausePeriodRecord[];
  names?: Record<string, string>;
  awaitingBodyweight?: string[];
  /** `null` is a device before its introduction. */
  metric?: GymMetric | null;
}

export function overviewFrom(logs: readonly Logged[], options: OverviewOptions = {}): GymOverview {
  const today = options.today ?? TODAY;
  return overviewOf({
    today,
    metric: options.metric === undefined ? METRIC : options.metric,
    sets: inputsOf(logs.filter((logged) => logged.date <= today)),
    pauses: options.pauses ?? [],
    names: new Map(Object.entries(options.names ?? {})),
    awaitingBodyweight: options.awaitingBodyweight ?? [],
  });
}

/**
 * Sessions of one exercise, a week apart, the last one `lastDaysAgo` days
 * before `today`: one working set of eight repetitions at each weight,
 * oldest first.
 */
export function weekly(
  exerciseId: string,
  kilograms: readonly number[],
  lastDaysAgo = 0,
  shares?: readonly MuscleShare[],
  today: DateKey = TODAY,
): Logged[] {
  return kilograms.map((kg, index) => ({
    date: addDays(today, -lastDaysAgo - 7 * (kilograms.length - 1 - index)),
    exerciseId,
    ...(shares ? { shares } : {}),
    sets: [[8, kg]],
  }));
}

/** A pause, as stored. */
export function pause(from: DateKey, to: DateKey, id = 'pause_1'): PausePeriodRecord {
  return { id, from, to, reason: null, createdAt: `${from}T08:00:00.000Z`, updatedAt: `${from}T08:00:00.000Z` };
}

const STATE_ID: Record<MuscleState, MuscleStateId> = {
  improved: 'rising',
  unchanged: 'holding',
  declined: 'falling',
  awaitingBaseline: 'new',
  noData: 'untrained',
};

/**
 * One group as a screen is handed it, for a test of what draws it — the
 * body's colours, a row — where the state is the thing under test and the
 * sets behind it are not. Everything else comes from `overviewFrom`.
 */
export function shownAs(
  muscle: MuscleGroup,
  state: MuscleState,
  change: number | null,
  fade: number = state === 'noData' ? 1 : 0,
): ShownMuscle {
  const trained = state !== 'noData';
  return {
    muscle,
    state,
    change,
    fade,
    exerciseDays: trained ? 4 : 0,
    compared: change !== null,
    status: {
      muscle,
      state: STATE_ID[state],
      change,
      tenths: shownTenths(change),
      fade,
      lastTrained: trained ? TODAY : null,
      idleDays: trained ? 0 : null,
      exercises: trained ? 1 : 0,
      resting: 0,
      compared: change !== null ? 1 : 0,
      sessions: trained ? 4 : 0,
      trainingDays: trained ? 4 : 0,
    },
  };
}
