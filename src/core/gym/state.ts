import { GYM_TREND } from '../config/constants';
import { diffInDays, type DateKey } from '../dates';
import { MUSCLE_GROUPS, type MuscleGroup, type PausePeriodRecord } from '../model';
import { pausedDaysBetween } from '../pause';
import { shareOf, sharesEnough } from './distribution';
import { percentChange } from './performance';
import { trendAsOf, type ExerciseTrend } from './trend';

/**
 * **The one place a number becomes a state** (K3, contract §7, D221).
 *
 * The body, the rows, the chip of the muscle detail, Home's figures, the
 * exercise's own figure and the golden files all read what this file says;
 * none of them rounds, compares or counts on its own. Until WP4 the rule
 * lived beside the screens (`features/gym/muscleState.ts`, D153); it is the
 * core's now, because a streak, a fading and a pause read it too.
 *
 * ## The rule
 *
 * - **The value of a group** is the mean of the trends of its exercises
 *   (`trend.ts`), weighted by each exercise's share of the group (K2). An
 *   exercise belongs to the group from a share of 20, and only an exercise
 *   that states a trend enters the mean: one with too few sessions is an
 *   absence, never a nought.
 * - **A change is shown with one decimal** (A1), rounded half away from
 *   zero both ways, and **the band follows the figure as shown** (O9c):
 *   from −2,0 % to +2,0 % the group holds, from +2,1 % it rises, from
 *   −2,1 % it falls. Figure and state can never part. Everything is decided
 *   on tenths of a percent, whole numbers.
 * - **Five states:** rising, holding, falling; **new** — trained, with no
 *   exercise that states a trend yet; **untrained** — never, or not for
 *   more than 21 days.
 * - **Fading:** from the tenth day without training the colour goes back
 *   to the body's own, evenly, and is there on day 21. The figure stays as
 *   it was. From day 22 the group is untrained and states nothing.
 * - **A pause freezes it:** no day of a pause counts towards those days.
 * - **An exercise nobody trains any more rests** (the owner's answer to
 *   question 2 of STOP 2a, D224, D230): it speaks for its group only while it was
 *   trained within 21 counted days before the group's last training day.
 *   So a group's value changes on a training day and never by itself, and
 *   its line still ends on it. `GYM_TREND.EXERCISE_RESTS_AFTER_DAY` is the
 *   switch; `null` is K3 read literally.
 *
 * What a state looks like — which colour, how strong — is not decided
 * here: `fade` and the shown figure are handed to the body, which mixes
 * (`features/body/tokens.ts`).
 */

/** The five states (K3, contract §7), in the order a legend lists them. */
export const MUSCLE_STATE_IDS = ['rising', 'holding', 'falling', 'new', 'untrained'] as const;

export type MuscleStateId = (typeof MUSCLE_STATE_IDS)[number];

/** Which way a shown figure reads. */
export type TrendDirection = 'rising' | 'holding' | 'falling';

/**
 * Far below anything a ratio of two set scores can mean, far above the
 * noise of `(ratio − 1) × 100` in floating point: 41/40 is
 * 2.4999999999999911 % there, and it is +2,5 %.
 */
const HALF_EPSILON = 1e-9;

/**
 * A change as the screen shows it, in **tenths of a percent**: +4.23 % is
 * 42, −2.05 % is −21 (half away from zero, so a fall rounds as a rise of
 * the same size does), and −0.04 % is 0, never −0.
 */
export function shownTenths(change: number | null): number | null {
  if (change === null) return null;
  const rounded = Math.sign(change) * Math.round(Math.abs(change) * 10 + HALF_EPSILON);
  return rounded === 0 ? 0 : rounded;
}

/** The band, on a figure that is already the shown tenths. */
export function directionOfTenths(tenths: number): TrendDirection {
  if (tenths > GYM_TREND.BAND_TENTHS) return 'rising';
  if (tenths < -GYM_TREND.BAND_TENTHS) return 'falling';
  return 'holding';
}

/** Which way a raw change reads once shown; `null` stays `null`. */
export function directionOf(change: number | null): TrendDirection | null {
  const tenths = shownTenths(change);
  return tenths === null ? null : directionOfTenths(tenths);
}

/**
 * Whether changes — raw — lie more than ten points apart **as shown**
 * (question 33): the word «uneinheitlich» beside a group's figure. It is a
 * word, not a state: nothing is coloured or counted by it. A change that is
 * `null` takes no part, so a single compared exercise is never uneven.
 */
export function isUneven(changes: readonly (number | null)[]): boolean {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const change of changes) {
    const tenths = shownTenths(change);
    if (tenths === null) continue;
    if (tenths < low) low = tenths;
    if (tenths > high) high = tenths;
  }
  return high - low > GYM_TREND.UNEVEN_BEYOND_TENTHS;
}

/* ── Days without training ──────────────────────────────────────────────── */

/**
 * The days without training that count, from the day after `lastTrained`
 * up to `today`: every calendar day that no pause covers. Nought on the
 * day of the training itself, and nought where the clock was set back.
 */
export function idleDays(lastTrained: DateKey, today: DateKey, pauses: readonly PausePeriodRecord[]): number {
  const calendar = diffInDays(lastTrained, today);
  if (calendar <= 0) return 0;
  return calendar - pausedDaysBetween(pauses, lastTrained, today);
}

/**
 * How far a colour has gone back to the body's own after `idle` days
 * without training: 0 up to day 10, 1 from day 21, and even between — day
 * 11 is 1⁄11, day 18 is 8⁄11.
 */
export function fadeOf(idle: number): number {
  const span = GYM_TREND.UNTRAINED_AFTER_DAY - GYM_TREND.FADE_FROM_DAY;
  return Math.max(0, Math.min(1, (idle - GYM_TREND.FADE_FROM_DAY) / span));
}

/** Whether a group counts as trained after `idle` days: up to and including day 21. */
export function stillTrained(idle: number): boolean {
  return idle <= GYM_TREND.UNTRAINED_AFTER_DAY;
}

/* ── The value of a group ───────────────────────────────────────────────── */

/** The exercises that belong to a group, in the order given. */
export function exercisesOf(trends: readonly ExerciseTrend[], muscle: MuscleGroup): ExerciseTrend[] {
  return trends.filter((trend) => sharesEnough(shareOf(trend.shares, muscle)));
}

/**
 * After how many counted days without a session an exercise rests: the
 * switch of question 2 (`GYM_TREND.EXERCISE_RESTS_AFTER_DAY`), or `null`
 * for never. A parameter everywhere below so that a test can hold both
 * answers against each other; no surface hands one in.
 */
export type RestRule = number | null;

/**
 * Whether an exercise last trained on `lastSession` rests on `groupDay`, a
 * training day of its group: more counted days lie between the two than
 * the rule allows. No day of a pause counts, as for «nicht trainiert».
 */
export function restsOn(
  lastSession: DateKey,
  groupDay: DateKey,
  pauses: readonly PausePeriodRecord[],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): boolean {
  return rule !== null && idleDays(lastSession, groupDay, pauses) > rule;
}

/** The latest session of an exercise on or before `date`, or `null` with none. */
function lastSessionAsOf(trend: ExerciseTrend, date: DateKey): DateKey | null {
  let last: DateKey | null = null;
  for (const point of trend.series) {
    if (point.date > date) break;
    last = point.date;
  }
  return last;
}

/** The latest day any exercise of a group was trained, or `null` with none. */
function lastTrainedOf(mine: readonly ExerciseTrend[]): DateKey | null {
  let last: DateKey | null = null;
  for (const trend of mine) if (last === null || trend.lastDate > last) last = trend.lastDate;
  return last;
}

/**
 * The ids of a group's exercises that rest today: they belong to it, are
 * listed under it, and give its value nothing until they are trained again.
 */
export function restingExercises(
  trends: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  pauses: readonly PausePeriodRecord[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): Set<string> {
  const mine = exercisesOf(trends, muscle);
  const last = lastTrainedOf(mine);
  const resting = new Set<string>();
  if (last === null) return resting;
  for (const trend of mine) if (restsOn(trend.lastDate, last, pauses, rule)) resting.add(trend.exerciseId);
  return resting;
}

/**
 * Whether a group is «uneinheitlich» today: the exercises that speak for
 * it lie more than ten points apart as shown (`isUneven`). One that rests
 * takes no part — it is not in the figure the word stands beside.
 */
export function unevenGroup(
  trends: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  pauses: readonly PausePeriodRecord[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): boolean {
  const resting = restingExercises(trends, muscle, pauses, rule);
  return isUneven(
    exercisesOf(trends, muscle)
      .filter((trend) => !resting.has(trend.exerciseId))
      .map((trend) => percentChange(trend.ratio)),
  );
}

/**
 * The value of a group as a ratio: the mean of its exercises' trends,
 * weighted by their share of the group. `ratioOf` says which trend an
 * exercise speaks with — today's, or its trend as of an earlier day.
 * `null` where no exercise of the group states one.
 *
 * Summed in the order given: floating-point addition is not associative,
 * so the order — exercises by id — is part of the result.
 */
function weightedValue(
  exercises: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  ratioOf: (trend: ExerciseTrend) => number | null,
): { ratio: number | null; compared: number } {
  let weighted = 0;
  let weight = 0;
  let compared = 0;
  for (const trend of exercises) {
    const ratio = ratioOf(trend);
    if (ratio === null) continue;
    const share = shareOf(trend.shares, muscle);
    weighted += share * ratio;
    weight += share;
    compared += 1;
  }
  return { ratio: weight > 0 ? weighted / weight : null, compared };
}

/**
 * Cross-check a change of exercise mix. A newly comparable exercise can
 * have its first ratio and point opposite to the established pool. Until
 * it has a second comparable reading, report the continuing exercises if
 * the newcomer alone would change direction. Its own trend remains visible.
 * Only context-resolved series have a separate flag.
 */
function checkedMix(
  active: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  date: DateKey,
  read: (trend: ExerciseTrend) => number | null,
) {
  const all = weightedValue(active, muscle, read);
  if (all.compared < 2) return all;
  // An exercise already in the plan before the group had a baseline
  // is not a change of mix, even if its comparable days accrued later.
  let baseline = date;
  for (const trend of active) {
    const first = trend.series.find(point => !point.separate && point.ratio !== null);
    if (first && first.date < baseline) baseline = first.date;
  }
  const established = active.filter(trend => {
    if (trend.series[0]?.separate === undefined || trend.firstDate <= baseline) return true;
    let seen = 0;
    for (const point of trend.series) {
      if (point.date > date) break;
      if (!point.separate && point.ratio !== null && ++seen === 2) return true;
    }
    return false;
  });
  const stable = weightedValue(established, muscle, read);
  if (stable.ratio !== null && stable.compared < all.compared &&
      directionOf(percentChange(stable.ratio)) !== directionOf(percentChange(all.ratio))) return stable;
  return all;
}

/** One group as every surface shows it. */
export interface MuscleStatus {
  muscle: MuscleGroup;
  state: MuscleStateId;
  /**
   * The group's value as a change in percent, raw — `null` unless the
   * state is rising, holding or falling.
   */
  change: number | null;
  /** That change as shown, in tenths of a percent (42 is «+4,2 %»); `null` with `change`. */
  tenths: number | null;
  /**
   * How far its colour has gone back to the body's own: 0 is the full
   * colour of its state, 1 the body's. Always 1 for an untrained group.
   */
  fade: number;
  /** The latest day an exercise belonging to it had a working set; `null` is never. */
  lastTrained: DateKey | null;
  /** The days since then that count — no day of a pause does; `null` with `lastTrained`. */
  idleDays: number | null;
  /** The exercises that belong to it. */
  exercises: number;
  /** Of those, how many rest: not trained for too long to speak for the group. */
  resting: number;
  /** Of those that do not rest, how many state a trend. */
  compared: number;
  /**
   * The sessions of the exercise of the group that has the most, among
   * those that do not rest — how far the group is from its first trend,
   * which needs four of one exercise.
   */
  sessions: number;
  /** The days on which the group was trained. */
  trainingDays: number;
}

/** The ten groups, and what stands above them. */
export interface GymStatus {
  /** Every group, in the order of `MUSCLE_GROUPS`. */
  muscles: MuscleStatus[];
  /** The groups that state a figure: rising, holding or falling. */
  rated: MuscleGroup[];
  /**
   * «Leistungstrend»: the mean of the values of the rated groups, each with
   * equal weight, as a change in percent — `null` with none.
   */
  change: number | null;
  /** That change as shown, in tenths. */
  tenths: number | null;
  /** Its direction by the same band. */
  direction: TrendDirection | null;
  /** «Stärkster»: the rising group with the highest value, or `null` where none rises. */
  strongest: MuscleGroup | null;
}

/**
 * The state of every group, today.
 *
 * `trends` are the trends of every exercise over the whole history
 * (`exerciseTrends`), `today` the day the screen is read on, `pauses` every
 * stored pause.
 */
export function gymStatus(
  trends: readonly ExerciseTrend[],
  today: DateKey,
  pauses: readonly PausePeriodRecord[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): GymStatus {
  const muscles: MuscleStatus[] = [];
  const ratios: number[] = [];
  let strongest: { muscle: MuscleGroup; ratio: number } | null = null;

  for (const muscle of MUSCLE_GROUPS) {
    const mine = exercisesOf(trends, muscle);
    if (mine.length === 0) {
      muscles.push({ muscle, state: 'untrained', change: null, tenths: null, fade: 1, lastTrained: null, idleDays: null, exercises: 0, resting: 0, compared: 0, sessions: 0, trainingDays: 0 });
      continue;
    }
    const lastTrained = lastTrainedOf(mine)!;
    // The exercises that speak for the group: every one that does not rest.
    const speaking = mine.filter((trend) => !restsOn(trend.lastDate, lastTrained, pauses, rule));
    let sessions = 0;
    const trained = new Set<DateKey>();
    for (const trend of mine) for (const point of trend.series) trained.add(point.date);
    for (const trend of speaking) if (trend.sessions > sessions) sessions = trend.sessions;
    const idle = idleDays(lastTrained, today, pauses);
    const { ratio, compared } = checkedMix(speaking, muscle, lastTrained, (trend) => trend.ratio);
    const base = {
      muscle,
      lastTrained,
      idleDays: idle,
      exercises: mine.length,
      resting: mine.length - speaking.length,
      compared,
      sessions,
      trainingDays: trained.size,
    };

    if (!stillTrained(idle)) {
      muscles.push({ ...base, state: 'untrained', change: null, tenths: null, fade: 1 });
      continue;
    }
    const fade = fadeOf(idle);
    const change = percentChange(ratio);
    const tenths = shownTenths(change);
    if (ratio === null || change === null || tenths === null) {
      muscles.push({ ...base, state: 'new', change: null, tenths: null, fade });
      continue;
    }
    const state = directionOfTenths(tenths);
    muscles.push({ ...base, state, change, tenths, fade });
    ratios.push(ratio);
    if (state === 'rising' && (strongest === null || ratio > strongest.ratio)) strongest = { muscle, ratio };
  }

  const mean = ratios.length === 0 ? null : ratios.reduce((sum, value) => sum + value, 0) / ratios.length;
  const change = percentChange(mean);
  const tenths = shownTenths(change);
  return {
    muscles,
    rated: muscles.filter((entry) => entry.change !== null).map((entry) => entry.muscle),
    change,
    tenths,
    direction: tenths === null ? null : directionOfTenths(tenths),
    strongest: strongest?.muscle ?? null,
  };
}

/** Nothing trained: ten untrained groups, nothing rated. */
export const NO_STATUS: GymStatus = gymStatus([], '2000-01-01');

/* ── A value over time ──────────────────────────────────────────────────── */

/** One point of a line: a day, and the change in percent as of it. Raw. */
export interface ValuePoint {
  date: DateKey;
  value: number;
}

/**
 * The line of a group (contract §6): **its value at each of its training
 * days, reckoned as if that day were the last.** So the line ends on the
 * figure the group shows, by construction.
 *
 * A training day on which no exercise of the group stated a trend yet
 * gives no point: an absence is not a nought, and a renderer never draws a
 * gap as a value. Oldest first.
 *
 * **An exercise that rested on a day gives that day nothing** — by the
 * same rule as today's figure, asked of that day: it speaks while its
 * latest session up to then lies within the rule's days before it. `pauses`
 * are every stored pause; without them a pause counts as days.
 */
export function groupLine(
  trends: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  pauses: readonly PausePeriodRecord[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): ValuePoint[] {
  const mine = exercisesOf(trends, muscle);
  const dates = new Set<DateKey>();
  for (const trend of mine) for (const point of trend.series) if (!point.separate) dates.add(point.date);
  const points: ValuePoint[] = [];
  for (const date of [...dates].sort()) {
    const speaking = mine.filter((trend) => {
      const last = lastSessionAsOf(trend, date);
      return last !== null && !restsOn(last, date, pauses, rule);
    });
    const value = percentChange(checkedMix(speaking, muscle, date, (trend) => trendAsOf(trend, date)).ratio);
    if (value !== null) points.push({ date, value });
  }
  return points;
}

/** The first day a group was trained, or `null`: where its line begins, at nought (D170). */
export function firstTrained(trends: readonly ExerciseTrend[], muscle: MuscleGroup): DateKey | null {
  let first: DateKey | null = null;
  for (const trend of exercisesOf(trends, muscle)) {
    if (first === null || trend.firstDate < first) first = trend.firstDate;
  }
  return first;
}

/**
 * The line of one exercise: its trend at each of its sessions, as if that
 * session were the last — so it ends on the exercise's one figure (D176,
 * D187). Sessions before the first trend give no point.
 */
export function exerciseLine(trend: ExerciseTrend): ValuePoint[] {
  const points: ValuePoint[] = [];
  for (const point of trend.series) {
    const value = percentChange(point.ratio);
    if (value !== null) points.push({ date: point.date, value });
  }
  return points;
}
