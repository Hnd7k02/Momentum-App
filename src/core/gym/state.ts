import { GYM_TREND } from '../config/constants';
import { diffInDays, type DateKey } from '../dates';
import { MUSCLE_GROUPS, type MuscleGroup, type MuscleShare, type PausePeriodRecord } from '../model';
import { pausedDaysBetween } from '../pause';
import { shareOf, sharesEnough } from './distribution';
import { percentChange } from './performance';
import { directionOfTenths, shownTenths, trendAsOf, type ExerciseTrend, type TrendDirection } from './trend';

export { directionOf, directionOfTenths, shownTenths, type TrendDirection } from './trend';

/**
 * **The one place a number becomes a state** (K3, contract §7, D221): when
 * a muscle is green, neutral or red.
 *
 * The body, the rows, the chip of the muscle detail, Home's figures, the
 * exercise's own figure and the golden files all read what this file says;
 * none of them rounds, compares or counts on its own.
 *
 * ## The rule
 *
 * - **The value of a group** is the mean of the trends of its exercises
 *   (`trend.ts`), weighted by each exercise's share of the group (K2). An
 *   exercise belongs to the group from a share of 20, and only an exercise
 *   that states a trend enters the mean: one that cannot say anything yet
 *   is an absence, never a nought.
 * - **A change is shown with one decimal** (A1), rounded half away from
 *   zero both ways, and **the band follows the figure as shown** (O9c):
 *   from +1,8 % the group rises, from −2,6 % it falls, between them it
 *   holds (`directionOfTenths`). Figure and state can never part.
 * - **Six states:** rising, holding, falling; **overdue** — trained on
 *   three days or more, and not for more than two weeks; **new** — trained,
 *   with nothing to say yet; **untrained** — never, or tried once or twice
 *   and left.
 * - **Neglect is red, and it stands until the group is trained again.** Any
 *   workout for the group clears it at once. Before that, from the eleventh
 *   day, only a rise goes back to neutral: green is for what is kept up. A
 *   fall keeps its colour and passes into «überfällig».
 * - **A pause freezes it:** no day of a pause counts towards those days.
 * - **Training that leaves nothing to compare is training** (`OtherTraining`):
 *   the core is not neglected after a Sixpack-Workout, nor the back after
 *   pull-ups that wait for a bodyweight.
 * - **An exercise nobody trains any more rests** (the owner's answer to
 *   question 2 of STOP 2a, D224, D230): it speaks for its group only while it was
 *   trained within 21 counted days before the group's last training day.
 *   So a group's value changes on a training day and never by itself, and
 *   its line still ends on it. `GYM_TREND.EXERCISE_RESTS_AFTER_DAY` is the
 *   switch; `null` is K3 read literally.
 *
 * What a state looks like — which colour, how strong — is not decided
 * here: the shown figure, the days and `fade` are handed to the body, which
 * mixes (`features/body/tokens.ts`).
 */

/** The six states, in the order a legend lists them. */
export const MUSCLE_STATE_IDS = ['rising', 'holding', 'falling', 'overdue', 'new', 'untrained'] as const;

export type MuscleStateId = (typeof MUSCLE_STATE_IDS)[number];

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
 * How far a rise has gone back to neutral after `idle` days without
 * training: 0 up to day 10, a quarter more with every day, 1 on day 14 —
 * the last before the group is overdue.
 */
export function fadeOf(idle: number): number {
  const span = GYM_TREND.OVERDUE_AFTER_DAY - GYM_TREND.FADE_FROM_DAY;
  return Math.max(0, Math.min(1, (idle - GYM_TREND.FADE_FROM_DAY) / span));
}

/** Whether a group has gone too long without training after `idle` counted days: from day 15. */
export function tooLongWithout(idle: number): boolean {
  return idle > GYM_TREND.OVERDUE_AFTER_DAY;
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
 * the rule allows. No day of a pause counts, as for «überfällig».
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

/**
 * A day of training with nothing to compare: a Sixpack-Workout, or sets that
 * wait for a bodyweight. Its groups were trained on it like on any other —
 * it ends a neglect, and lets rest what is no longer done beside it.
 */
export interface OtherTraining {
  readonly date: DateKey;
  readonly shares: readonly MuscleShare[];
}

/** The days a group was trained on, every one once: those of its exercises (`mine`), and the others. */
function trainingDaysOf(mine: readonly ExerciseTrend[], muscle: MuscleGroup, others: readonly OtherTraining[]): Set<DateKey> {
  const days = new Set<DateKey>();
  for (const { date, shares } of others) if (sharesEnough(shareOf(shares, muscle))) days.add(date);
  for (const trend of mine) for (const point of trend.series) days.add(point.date);
  return days;
}

/** The latest of some days, or `null` with none. */
function latestOf(days: Iterable<DateKey>): DateKey | null {
  let last: DateKey | null = null;
  for (const day of days) if (last === null || day > last) last = day;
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
  others: readonly OtherTraining[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): Set<string> {
  const mine = exercisesOf(trends, muscle);
  const last = latestOf(trainingDaysOf(mine, muscle, others));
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
  others: readonly OtherTraining[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): boolean {
  const resting = restingExercises(trends, muscle, pauses, others, rule);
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
 * `null` where no exercise of the group states one. `compared` are those
 * that do.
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
   * Its figure rests on first sessions alone: no exercise behind it has
   * four yet. A rise like that is shown, and shown softer.
   */
  early: boolean;
  /**
   * How far a rise has gone back to neutral after some days without
   * training: 0 is all of its green, 1 none of it. 0 in every other state.
   */
  fade: number;
  /** The latest day it was trained; `null` is never. */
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
   * those that do not rest — how much there is to compare. 0 for a group
   * trained with nothing to compare alone (`OtherTraining`).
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
 * stored pause, `others` the training that left nothing to compare.
 */
export function gymStatus(
  trends: readonly ExerciseTrend[],
  today: DateKey,
  pauses: readonly PausePeriodRecord[] = [],
  others: readonly OtherTraining[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): GymStatus {
  const untilToday = others.filter(({ date }) => date <= today);
  const muscles: MuscleStatus[] = [];
  const ratios: number[] = [];
  let strongest: { muscle: MuscleGroup; ratio: number } | null = null;

  for (const muscle of MUSCLE_GROUPS) {
    const mine = exercisesOf(trends, muscle);
    const trained = trainingDaysOf(mine, muscle, untilToday);
    const lastTrained = latestOf(trained);
    if (lastTrained === null) {
      muscles.push({ muscle, state: 'untrained', change: null, tenths: null, early: false, fade: 0, lastTrained: null, idleDays: null, exercises: 0, resting: 0, compared: 0, sessions: 0, trainingDays: 0 });
      continue;
    }
    // The exercises that speak for the group: every one that does not rest.
    const speaking = mine.filter((trend) => !restsOn(trend.lastDate, lastTrained, pauses, rule));
    let sessions = 0;
    for (const trend of speaking) if (trend.sessions > sessions) sessions = trend.sessions;
    const idle = idleDays(lastTrained, today, pauses);
    const { ratio, compared } = weightedValue(speaking, muscle, (trend) => trend.ratio);
    const base = {
      muscle,
      early: false,
      fade: 0,
      lastTrained,
      idleDays: idle,
      exercises: mine.length,
      resting: mine.length - speaking.length,
      compared,
      sessions,
      trainingDays: trained.size,
    };

    if (tooLongWithout(idle)) {
      // Only what was trained for a while can be neglected.
      const state = trained.size >= GYM_TREND.OVERDUE_FROM_TRAINING_DAYS ? 'overdue' : 'untrained';
      muscles.push({ ...base, state, change: null, tenths: null });
      continue;
    }
    const change = percentChange(ratio);
    const tenths = shownTenths(change);
    if (ratio === null || change === null || tenths === null) {
      muscles.push({ ...base, state: 'new', change: null, tenths: null });
      continue;
    }
    const state = directionOfTenths(tenths);
    const early = speaking.every((trend) => trend.basis < GYM_TREND.MIN_SESSIONS);
    muscles.push({ ...base, state, change, tenths, early, fade: state === 'rising' ? fadeOf(idle) : 0 });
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
 * A training day on which no exercise of the group could say anything
 * gives no point: an absence is not a nought, and a renderer never draws a
 * gap as a value. Oldest first.
 *
 * **An exercise that rested on a day gives that day nothing** — by the
 * same rule as today's figure, asked of that day: it speaks while its
 * latest session up to then lies within the rule's days before it. `pauses`
 * are every stored pause; without them a pause counts as days. A training
 * day with nothing to compare (`others`) is a point only where it changes
 * the value: an exercise begins to rest beside it.
 */
export function groupLine(
  trends: readonly ExerciseTrend[],
  muscle: MuscleGroup,
  pauses: readonly PausePeriodRecord[] = [],
  others: readonly OtherTraining[] = [],
  rule: RestRule = GYM_TREND.EXERCISE_RESTS_AFTER_DAY,
): ValuePoint[] {
  const mine = exercisesOf(trends, muscle);
  const compared = trainingDaysOf(mine, muscle, []);
  const points: ValuePoint[] = [];
  for (const date of [...trainingDaysOf(mine, muscle, others)].sort()) {
    const speaking = mine.filter((trend) => {
      const last = lastSessionAsOf(trend, date);
      return last !== null && !restsOn(last, date, pauses, rule);
    });
    const value = percentChange(weightedValue(speaking, muscle, (trend) => trendAsOf(trend, date)).ratio);
    if (value === null || (!compared.has(date) && value === points[points.length - 1]?.value)) continue;
    points.push({ date, value });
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
 * D187). A session with which it said nothing gives no point.
 */
export function exerciseLine(trend: ExerciseTrend): ValuePoint[] {
  const points: ValuePoint[] = [];
  for (const point of trend.series) {
    const value = percentChange(point.ratio);
    if (value !== null) points.push({ date: point.date, value });
  }
  return points;
}
