import { GYM_TREND } from '../config/constants';
import { diffInDays, type DateKey } from '../dates';
import type { MuscleShare } from '../model';
import { percentChange, type BestSet, type ExerciseDay } from './performance';

/**
 * The trend of an exercise: **what it did lately against what stood before
 * it**, read twice — close up, and over weeks.
 *
 * A **session** (Einheit) of an exercise is a day on which it has at least
 * one working set — one `ExerciseDay`.
 *
 * ```
 *   level    the best of today's side: the last two sessions, and all of
 *            the last seven days as soon as twice as many stand before them
 *            ÷ the second highest of those before, four at least
 *              (of two their mean, of one that one)
 *   climb    the mean of the last three weeks, their weakest third left out
 *            ÷ the same of the three weeks before
 *   change   the level — or the climb, where it rises further and the
 *            level does not fall
 * ```
 *
 * - **Green the same evening, red only after a whole week.** One bad
 *   evening is no decline, and neither is a planned light day or the light
 *   week of a plan; a week that stayed below is said as what it is.
 * - **The second best, not the best:** a level that was reached twice. A
 *   single lucky day is not held against the weeks after it.
 * - **What no evening shows, the weeks do** (`climbWorth`): a repetition
 *   more every week is progress, and smaller than the form of a day. It
 *   only ever says a rise.
 * - **Like is compared with like** (`beside`): the heavy sets of a day and
 *   as many of them, at the same bodyweight, and never a heavy five with a
 *   light twelve.
 * - **More weight on the bar is progress** although the repetitions drop
 *   with it (`raiseWorth`). Without that, nobody could go from 80 kg × 12
 *   to 82,5 kg × 9 without being told that they got weaker.
 * - **An improvement is said from the second session**, everything else
 *   from the fourth: on two sessions a fall is a mood, not a finding.
 * - **After more than three weeks away and weaker, it begins anew.** The
 *   first weeks back are measured against each other and not against the
 *   form of before.
 *
 * Whether the user still trains is said by the state (`state.ts`), never by
 * a figure that shrinks by itself: every span here is counted back from the
 * latest session, and nothing changes without a new one.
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

/** The band, on a figure that is already the shown tenths: green from +1,8 %, red from −2,6 %. */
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
export type Session = Pick<ExerciseDay, 'date' | 'value' | 'over' | 'all' | 'load' | 'bar' | 'bars' | 'reps'>;

/** The same with its day as a number, counted once: every span below is a difference of two. */
interface DatedSession extends Session {
  day: number;
}

/** What an exercise says of itself, and what that rests on. */
export interface TrendComparison {
  /** `lately ÷ before`; 1 is unchanged. `null` where nothing is said. */
  ratio: number | null;
  /** The sessions compared with one another, all of them; 0 where nothing is said. */
  basis: number;
  /** How many of them, counted from the last, the figure itself is made of. */
  span: number;
  /** More weight on the bar decided the change, and not the value itself. */
  raised: boolean;
}

const SAYS_NOTHING: TrendComparison = { ratio: null, basis: 0, span: 0, raised: false };

/** For each session of today's side this many stand before it. */
const BEFORE_PER_RECENT = GYM_TREND.BEFORE_SESSIONS / GYM_TREND.RECENT_SESSIONS;

/** No comparison looks further back: a session on every day of the climb's two sides. */
const WINDOW = 2 * GYM_TREND.CLIMB_DAYS;

/** The mean of some values without their weakest third. */
function meanOfBest(values: readonly number[]): number {
  const best = [...values].sort((a, b) => b - a).slice(0, Math.ceil(values.length * GYM_TREND.CLIMB_COUNTS - 1e-9));
  return best.reduce((sum, value) => sum + value, 0) / best.length;
}

/** How much more stood on the bar later than earlier, over the heaviest sets of both and as many as both have. */
const moreOnTheBar = (earlier: Session, later: Session): number => {
  const sets = Math.min(earlier.bars.length, later.bars.length) - 1;
  return later.bars[sets]! - earlier.bars[sets]!;
};

/** Heavier, and of far fewer repetitions: fives are no measure for twelves. */
const fewAndHeavy = (one: Session, other: Session): boolean =>
  one.bar > other.bar && one.reps < other.reps * GYM_TREND.ALIKE_REPS - 1e-9;

/**
 * What an earlier session is worth beside a later one, in the later one's
 * value, so that between the two stands only what the user did better or
 * worse:
 *
 * - **over as many sets as both have**, the best of each. One set today and
 *   three last time are neither a rise today nor a fall next time;
 * - **read twice, and the calmer one counts**: over the heavy sets, and over
 *   the best three of all. A repetition more or less on a single heavy set
 *   is the form of a day, and a light set more or less is no change at all —
 *   where the two disagree, nothing has changed. Only where the weight on
 *   the bar went the same way do the heavy sets speak alone;
 * - **at the later one's bodyweight.** Eight pull-ups are eight pull-ups,
 *   whatever the scales have said since;
 * - **a heavier set of far fewer repetitions says nothing against a lighter
 *   one of many** (`fewAndHeavy`): after a change from one to the other it
 *   counts as much as the later session at most.
 */
function beside(earlier: Session, later: Session): number {
  const body = later.load - later.bar;
  // A hold has no load; a machine's help above today's bodyweight would leave none.
  const weight = earlier.load > 0 && earlier.bar + body > 0 ? (earlier.bar + body) / earlier.load : 1;
  const worth = (before: readonly number[], after: readonly number[]): number => {
    const sets = Math.min(before.length, after.length) - 1;
    return before[sets]! * (later.value / after[sets]!) * weight;
  };
  const heavy = worth(earlier.over, later.over);
  const all = worth(earlier.all, later.all);
  const more = moreOnTheBar(earlier, later);
  const today = later.value;
  let value: number;
  if (heavy < today) value = more > 0 ? heavy : Math.min(today, Math.max(heavy, all));
  else value = more < 0 ? heavy : Math.max(today, Math.min(heavy, all));
  return fewAndHeavy(earlier, later) ? Math.min(value, today) : value;
}

/**
 * The level some sessions stood on beside a later one: the second best of
 * them, of two their mean, of one that one. Found in one pass, without a
 * sort: it is asked for several times for every session there is.
 *
 * Here the heavy set of a few is no rise over a lighter one of many either:
 * a heavy evening among evenings of ten is another workout, not a better
 * one. The weeks (`climbWorth`) do hold them against each other — a plan
 * that goes from tens to fives gets stronger, and they say so.
 */
function standing(sessions: readonly Session[], later: Session): number {
  let best = 0;
  let second = 0;
  for (const session of sessions) {
    const beneath = beside(session, later);
    const value = fewAndHeavy(later, session) ? Math.max(beneath, later.value) : beneath;
    if (value > best) [best, second] = [value, best];
    else if (value > second) second = value;
  }
  if (sessions.length === 1) return best;
  return sessions.length === 2 ? (best + second) / 2 : second;
}

/**
 * How many of the last sessions are today's side: two — and all of the last
 * seven days as soon as twice as many stand before them. **A whole week**:
 * it reaches back to the first session that is seven days old or more, so a
 * light week is forgiven also when its last evening falls a day later.
 */
function todaysSide(sessions: readonly DatedSession[]): number {
  const today = sessions[sessions.length - 1]!.day;
  let week = 1;
  while (week < sessions.length && today - sessions[sessions.length - week]!.day < GYM_TREND.RECENT_DAYS) week += 1;
  const enough = Math.floor(sessions.length / (1 + BEFORE_PER_RECENT));
  return Math.max(Math.min(GYM_TREND.RECENT_SESSIONS, sessions.length - 1), Math.min(week, enough));
}

/**
 * What more weight on the bar is worth: its step on the load, three percent
 * at most — a larger gain comes from the value itself — and nought where
 * there is no raise.
 *
 * A raise is a bar heavier than in each of the four sessions before it, over
 * the heaviest sets of both and as many as both have: a lighter first set
 * left out is no raise. It counts for its session and the three after it,
 * while the weight stays up and at least two thirds of the repetitions stand.
 */
function raiseWorth(sessions: readonly Session[]): number {
  const last = sessions[sessions.length - 1]!;
  const more = (session: Session): number => moreOnTheBar(session, last);
  let first = sessions.length - 1;
  while (first > 0 && more(sessions[first - 1]!) <= 0) first -= 1;
  if (first === 0 || sessions.length - first > GYM_TREND.RAISE_COUNTS_FOR) return 0;
  if (last.reps < sessions[first - 1]!.reps * GYM_TREND.RAISE_REPS_KEPT - 1e-9) return 0;
  let heaviest = sessions[first - 1]!;
  for (const session of sessions.slice(Math.max(0, first - GYM_TREND.BEFORE_SESSIONS), first)) {
    if (more(session) < more(heaviest)) heaviest = session;
  }
  const step = 1 + more(heaviest) / heaviest.load;
  return step > 1 ? Math.min(step, GYM_TREND.RAISE_WORTH_MAX) : 0;
}

/**
 * Step by step: the last three weeks against the three before them — and
 * how many sessions that takes. Nought with fewer than four on either side.
 *
 * The weakest third of each is left out, one week of three: a light week or
 * a bad evening a month ago makes nobody stronger today. And it is a mean,
 * so one lucky evening does not colour three weeks.
 */
function climbWorth(sessions: readonly DatedSession[]): { worth: number; span: number } {
  const last = sessions[sessions.length - 1]!;
  const lately: number[] = [];
  const before: number[] = [];
  for (let index = sessions.length - 1; index >= 0; index -= 1) {
    const ago = last.day - sessions[index]!.day;
    if (ago >= 2 * GYM_TREND.CLIMB_DAYS) break;
    (ago < GYM_TREND.CLIMB_DAYS ? lately : before).push(beside(sessions[index]!, last));
  }
  if (Math.min(lately.length, before.length) < GYM_TREND.CLIMB_SESSIONS) return { worth: 0, span: 0 };
  return { worth: meanOfBest(lately) / meanOfBest(before), span: lately.length + before.length };
}

/** Whether a ratio reads as `direction` once it is shown. */
const reads = (ratio: number, direction: TrendDirection): boolean => directionOf(percentChange(ratio)) === direction;

/**
 * What a run of comparable sessions says with its last one as today's —
 * nothing with a single session, and with two or three only an improvement.
 * `count` is how many there are; of a long run only the last `WINDOW` are
 * handed in.
 */
function compare(sessions: readonly DatedSession[], count: number): TrendComparison {
  if (count < GYM_TREND.RISE_FROM_SESSIONS) return SAYS_NOTHING;
  const recent = todaysSide(sessions);
  const split = sessions.length - recent;
  const before = sessions.slice(Math.max(0, split - recent * BEFORE_PER_RECENT), split);
  let level = 0;
  for (const session of sessions.slice(split)) {
    // A working set has positive reps and load, so a session's value is positive.
    level = Math.max(level, session.value / standing(before, session));
  }
  const raise = raiseWorth(sessions);
  const ratio = Math.max(level, raise);
  const climb = climbWorth(sessions);
  if (climb.worth > ratio && reads(climb.worth, 'rising') && !reads(level, 'falling')) {
    return { ratio: climb.worth, basis: count, span: climb.span, raised: false };
  }
  if (count < GYM_TREND.MIN_SESSIONS && !reads(ratio, 'rising')) return SAYS_NOTHING;
  return { ratio, basis: count, span: recent + before.length, raised: raise > level };
}

/* ── The walk ───────────────────────────────────────────────────────────── */

/**
 * A session as the comparison reads it. A hold has no load, and its seconds
 * stand beside a hundred as repetitions stand beside the score's thirty —
 * here and nowhere else: what is printed, the record and the day's value are
 * the seconds themselves (K8).
 */
function compared(session: Session, day: number): DatedSession {
  if (session.load > 0) return { ...session, day };
  const beside = (seconds: number): number => GYM_TREND.HOLD_BESIDE_SECONDS + seconds;
  return { ...session, value: beside(session.value), over: session.over.map(beside), all: session.all.map(beside), day };
}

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
  sessions: DatedSession[];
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
  let previous: DatedSession | null = null;
  return sessions.map((entry, index) => {
    const session = compared(entry, diffInDays(sessions[0]!.date, entry.date));
    if (previous !== null && session.day - previous.day > GYM_TREND.RESTART_AFTER_DAY) returned = session.date;
    previous = session;

    const name = seriesOf(index);
    if (name !== null) {
      const known = all.get(name);
      // Back after a long break, and weaker: this series begins anew.
      const anew =
        known !== undefined &&
        returned !== null &&
        known.sessions[known.sessions.length - 1]!.date < returned &&
        session.value <
          standing(known.sessions.slice(-GYM_TREND.BEFORE_SESSIONS), session) * (1 - GYM_TREND.BAND_DOWN_TENTHS / 1000);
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
      series: ordered.map(({ date, value, over, all, load, bar, bars, reps }, index) => ({
        date,
        value,
        over,
        all,
        load,
        bar,
        bars,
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
