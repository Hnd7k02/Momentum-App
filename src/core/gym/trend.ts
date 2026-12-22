import { GYM_TREND } from '../config/constants';
import { diffInDays, type DateKey } from '../dates';
import type { MuscleShare } from '../model';
import { percentChange, type BestSet, type ExerciseDay } from './performance';

/**
 * The trend of an exercise: **the best of its last two sessions against
 * what stood in the four before them.**
 *
 * A **session** (Einheit) of an exercise is a day on which it has at least
 * one working set — one `ExerciseDay`.
 *
 * ```
 *   recent   the higher value of the last two sessions
 *   before   the second highest of the up to four before those —
 *            of two their mean, of one that one
 *   change   recent ÷ before − 1
 * ```
 *
 * - **The best of two, not the last alone:** one bad evening is no decline,
 *   and one good one counts the same day. Two weak sessions in a row are
 *   said as what they are.
 * - **The second best, not the best:** a level that was reached twice. A
 *   single lucky day is not held against the weeks after it.
 * - **More weight on the bar is progress** although the repetitions drop
 *   with it (`raiseWorth`). Without that, nobody could go from 80 kg × 12
 *   to 82,5 kg × 9 without being told that they got weaker.
 * - **An improvement is said from the second session**, everything else
 *   from the fourth: on two sessions a fall is a mood, not a finding.
 * - **After more than three weeks away and weaker, it begins anew.** The
 *   first weeks back are measured against each other and not against the
 *   form of before.
 *
 * There is no window of time besides that: whether the user still trains is
 * said by the state (`state.ts`), never by a figure that shrinks by itself.
 *
 * Pure, and in one fixed order: sessions by date, exercises by id.
 */

/* ── A change as it is shown ────────────────────────────────────────────── */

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

/** The band, on a figure that is already the shown tenths: green from +1,8 %, red from −2,1 %. */
export function directionOfTenths(tenths: number): TrendDirection {
  if (tenths > GYM_TREND.BAND_UP_TENTHS) return 'rising';
  if (tenths < -GYM_TREND.BAND_DOWN_TENTHS) return 'falling';
  return 'holding';
}

/** Which way a raw change reads once shown; `null` stays `null`. */
export function directionOf(change: number | null): TrendDirection | null {
  const tenths = shownTenths(change);
  return tenths === null ? null : directionOfTenths(tenths);
}

/* ── The comparison ─────────────────────────────────────────────────────── */

/** A session, as far as the comparison reads it. */
export type Session = Pick<ExerciseDay, 'date' | 'value' | 'over' | 'load' | 'bar' | 'reps'>;

/** What an exercise says of itself, and what that rests on. */
export interface TrendComparison {
  /** `recent ÷ before`; 1 is unchanged. `null` where nothing is said. */
  ratio: number | null;
  /** The sessions compared with one another, all of them; 0 where nothing is said. */
  basis: number;
  /** How many are today's side, and how many stand before them. */
  recent: number;
  against: number;
  /** More weight on the bar decided the change, and not the value itself. */
  raised: boolean;
}

const SAYS_NOTHING: TrendComparison = { ratio: null, basis: 0, recent: 0, against: 0, raised: false };

/** Before today's side stand twice as many. */
const BEFORE_PER_RECENT = 2;

/** No comparison looks further back: a session on each day of the last week, and what stands before them. */
const WINDOW = (GYM_TREND.RECENT_DAYS + 1) * (1 + BEFORE_PER_RECENT);

/** The level some values stood on: the second best of them, of two their mean, of one that one. */
function standing(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => b - a);
  if (sorted.length === 1) return sorted[0]!;
  return sorted.length === 2 ? (sorted[0]! + sorted[1]!) / 2 : sorted[1]!;
}

/**
 * What an earlier session is worth beside a later one, in the later one's
 * value: only what the user did better or worse is left between the two.
 *
 * - **Over equally many sets**, the best of each: who logs one set today and
 *   three next time is no weaker for the two more.
 * - **At the later one's bodyweight.** Eight pull-ups are eight pull-ups,
 *   whatever the scales have said since.
 * - **A heavier set of far fewer repetitions says nothing against a lighter
 *   one of many**: five heavy ones are no measure for twelve light ones.
 *   There it counts as much as the later session at most.
 */
function beside(earlier: Session, later: Session): number {
  const sets = Math.min(earlier.over.length, later.over.length) - 1;
  const body = later.load - later.bar;
  // A hold has no load; a machine's help above today's bodyweight leaves none.
  const weight = earlier.load > 0 && earlier.bar + body > 0 ? (earlier.bar + body) / earlier.load : 1;
  const value = earlier.over[sets]! * (later.value / later.over[sets]!) * weight;
  const heavier = earlier.bar > later.bar && earlier.reps < later.reps * GYM_TREND.RAISE_REPS_KEPT - 1e-9;
  return heavier ? Math.min(value, later.value) : value;
}

/**
 * What more weight on the bar is worth: its step on the load, three percent
 * at most — a larger gain comes from the value itself — and nought where
 * there is no raise.
 *
 * A raise is a bar heavier than in each of the four sessions before it. It
 * counts for its session and the three after it, while the weight stays up
 * and at least two thirds of the repetitions stand.
 */
function raiseWorth(sessions: readonly Session[]): number {
  const last = sessions[sessions.length - 1]!;
  let first = sessions.length - 1;
  while (first > 0 && sessions[first - 1]!.bar >= last.bar) first -= 1;
  if (first === 0 || sessions.length - first > GYM_TREND.RAISE_COUNTS_FOR) return 0;
  if (last.reps < sessions[first - 1]!.reps * GYM_TREND.RAISE_REPS_KEPT - 1e-9) return 0;
  let heaviest = sessions[first - 1]!;
  for (const session of sessions.slice(Math.max(0, first - GYM_TREND.BEFORE_SESSIONS), first)) {
    if (session.bar > heaviest.bar) heaviest = session;
  }
  const step = 1 + (last.bar - heaviest.bar) / heaviest.load;
  return step > 1 ? Math.min(step, GYM_TREND.RAISE_WORTH_MAX) : 0;
}

/**
 * How many of the last sessions are today's side: two — and all of the last
 * seven days, as soon as twice as many stand before them. Who trains an
 * exercise three times a week plans a light day, and it is not a fall.
 */
function recentOnes(sessions: readonly Session[]): number {
  const last = sessions.length - 1;
  let recent = Math.min(GYM_TREND.RECENT_SESSIONS, last);
  while (
    (recent + 1) * (1 + BEFORE_PER_RECENT) <= sessions.length &&
    diffInDays(sessions[last - recent]!.date, sessions[last]!.date) <= GYM_TREND.RECENT_DAYS
  ) {
    recent += 1;
  }
  return recent;
}

/**
 * What a run of comparable sessions says with its last one as today's —
 * nothing with a single session, and with two or three only an improvement.
 * `count` is how many there are; of a long run only the last `WINDOW` are
 * handed in.
 */
function compare(sessions: readonly Session[], count: number): TrendComparison {
  if (count < GYM_TREND.RISE_FROM_SESSIONS) return SAYS_NOTHING;
  const recent = recentOnes(sessions);
  const split = sessions.length - recent;
  const before = sessions.slice(Math.max(0, split - Math.max(GYM_TREND.BEFORE_SESSIONS, recent * BEFORE_PER_RECENT)), split);
  // A working set has positive reps and load, so a session's value is positive.
  const change = Math.max(
    ...sessions.slice(split).map((session) => session.value / standing(before.map((earlier) => beside(earlier, session)))),
  );
  const raise = raiseWorth(sessions);
  const ratio = Math.max(change, raise);
  if (count < GYM_TREND.MIN_SESSIONS && directionOf(percentChange(ratio)) !== 'rising') return SAYS_NOTHING;
  return { ratio, basis: count, recent, against: before.length, raised: raise > change };
}

/* ── The walk ───────────────────────────────────────────────────────────── */

/** What one session says, and what the exercise states as of it. */
export interface Reading<Key extends string = string> {
  /** What the session's own series says with it as the last. */
  own: TrendComparison;
  /** What the exercise states as of it. */
  stated: TrendComparison;
  /** The series the statement is from, and the day it was made on; `null` without one. */
  series: Key | null;
  on: DateKey | null;
}

/** Sessions of one exercise that are compared with one another. */
interface Series {
  /** The last sessions since it began, `WINDOW` at most, and how many there were in all. */
  sessions: Session[];
  count: number;
  /** What it last said; withdrawn when its next session no longer says anything. */
  says: TrendComparison;
  on: DateKey;
}

/**
 * Walks through the sessions of one exercise, oldest first — each read once
 * and against a window of fixed length, so a long history costs its length
 * and no more, and a later session never changes an earlier reading.
 *
 * `seriesOf` names the series a session belongs to: only sessions of one
 * series are compared (`comparable.ts`); without a name a session joins
 * none and says nothing. **The series of the latest session speaks as soon
 * as it can.** Until then the last statement of another stands, for three
 * weeks at most — so a new order in the workout never silences an exercise,
 * and never freezes it.
 */
export function walkSessions<Key extends string>(
  sessions: readonly Session[],
  seriesOf: (index: number) => Key | null,
): Reading<Key>[] {
  const all = new Map<Key, Series>();
  /** The first session after the latest long break of the exercise. */
  let returned: DateKey | null = null;
  return sessions.map((session, index) => {
    const previous = sessions[index - 1];
    if (previous && diffInDays(previous.date, session.date) > GYM_TREND.RESTART_AFTER_DAY) returned = session.date;

    const name = seriesOf(index);
    if (name !== null) {
      const known = all.get(name);
      // Back after a long break, and weaker: this series begins anew.
      const anew =
        known !== undefined &&
        returned !== null &&
        known.sessions[known.sessions.length - 1]!.date < returned &&
        session.value <
          standing(known.sessions.slice(-GYM_TREND.BEFORE_SESSIONS).map((earlier) => beside(earlier, session))) *
            (1 - GYM_TREND.BAND_DOWN_TENTHS / 1000);
      const kept = known === undefined || anew ? [] : known.sessions.slice(1 - WINDOW);
      const list = [...kept, session];
      const count = known === undefined || anew ? 1 : known.count + 1;
      all.set(name, { sessions: list, count, says: compare(list, count), on: session.date });
    }

    const own = name === null ? SAYS_NOTHING : all.get(name)!.says;
    if (own.ratio !== null) return { own, stated: own, series: name, on: session.date };
    let latest: { name: Key; series: Series } | null = null;
    for (const [other, series] of all) {
      if (series.says.ratio === null || diffInDays(series.on, session.date) > GYM_TREND.STATEMENT_STANDS_DAYS) continue;
      if (latest === null || series.on > latest.series.on) latest = { name: other, series };
    }
    return latest === null
      ? { own, stated: SAYS_NOTHING, series: null, on: null }
      : { own, stated: latest.series.says, series: latest.name, on: latest.series.on };
  });
}

/* ── Every exercise ─────────────────────────────────────────────────────── */

/** One session of an exercise, and the exercise's trend as of it. */
export interface TrendPoint extends Session {
  /** What the exercise stated with this session as its last, or `null`. */
  ratio: number | null;
}

/** One exercise over all of its sessions, with what it says today. */
export interface ExerciseTrend extends TrendComparison {
  exerciseId: string;
  /**
   * The distribution of its latest session (K2): the one answer to which
   * groups the exercise belongs to, for the state, the trend, when a group
   * was last trained and the exercises listed under it.
   */
  shares: readonly MuscleShare[];
  /** Its sessions. */
  sessions: number;
  firstDate: DateKey;
  lastDate: DateKey;
  /** The best working set of its latest session, for a screen to name. */
  latestBest: BestSet;
  /** Every session, oldest first, each with the trend as of it. */
  series: readonly TrendPoint[];
}

/** Code-unit order: the same on every device, whatever its locale collates. */
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The trend of every exercise in a list of exercise-days — the whole
 * history, in any order, every session of an exercise compared with every
 * other. `comparable.ts` reads the same sessions by the place the exercise
 * had in its workouts.
 *
 * One trend per exercise: frequency adds evidence, never weight. Ordered by
 * exercise id, so every sum built on the list is taken in one order.
 */
export function exerciseTrends(days: readonly ExerciseDay[]): ExerciseTrend[] {
  const byExercise = new Map<string, ExerciseDay[]>();
  for (const day of days) {
    const list = byExercise.get(day.exerciseId);
    if (list) list.push(day);
    else byExercise.set(day.exerciseId, [day]);
  }

  const trends: ExerciseTrend[] = [];
  for (const exerciseId of [...byExercise.keys()].sort(byText)) {
    const ordered = [...byExercise.get(exerciseId)!].sort((a, b) => byText(a.date, b.date));
    const readings = walkSessions(ordered, () => 'all');
    const latest = ordered[ordered.length - 1]!;
    trends.push({
      exerciseId,
      shares: latest.shares,
      sessions: ordered.length,
      firstDate: ordered[0]!.date,
      lastDate: latest.date,
      latestBest: latest.best,
      series: ordered.map(({ date, value, over, load, bar, reps }, index) => ({
        date,
        value,
        over,
        load,
        bar,
        reps,
        ratio: readings[index]!.stated.ratio,
      })),
      ...readings[readings.length - 1]!.stated,
    });
  }
  return trends;
}

/**
 * An exercise's trend as of a day: the trend with its last session on or
 * before `date` as the last — `null` where it had none by then, or could
 * not say anything yet.
 */
export function trendAsOf(trend: ExerciseTrend, date: DateKey): number | null {
  let ratio: number | null = null;
  for (const point of trend.series) {
    if (point.date > date) break;
    ratio = point.ratio;
  }
  return ratio;
}
