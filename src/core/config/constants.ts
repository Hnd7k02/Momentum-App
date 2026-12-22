/**
 * Every tunable number in Momentum lives here.
 *
 * Nothing outside this file should hard-code a threshold, a weight or a
 * window length.
 */

/**
 * Days after a day on which a workout, a set or a weight entry may still be
 * written for it (D132, K11): today and the seven days before it. Written
 * into every snapshot as `sessionWindowDays` and read back per day, so a
 * day keeps the window it was lived under when the value changes — it was
 * one until block 5, which made it seven as a database of its own in the
 * preview and from the first day in the live app (D240).
 */
export const SESSION_WINDOW_DAYS = 7;

/**
 * The ranges of the muscle detail (contract §6): 4 weeks, 3 months — the
 * one it opens on — and a year, in days. A range chooses what the chart
 * and the work volume show and nothing else: figure, chip and body follow
 * the rule whatever it is (K3).
 */
export const MUSCLE_CHART_RANGES = [28, 91, 365] as const;
export const MUSCLE_CHART_RANGE_DEFAULT = 91;

/** The weekly target and the training plans. */
export const GYM = {
  MIN_TARGET_PER_WEEK: 1,
  MAX_TARGET_PER_WEEK: 7,
  /**
   * What a target that cannot be read falls back on. Never what the
   * introduction starts from: there nothing is chosen for the user (D197).
   */
  DEFAULT_TARGET_PER_WEEK: 3,
} as const;

/**
 * The exercise-day metric this build writes into new config snapshots (K1,
 * D219): the mean of the set scores of the day's working sets, the best
 * three at most, with the set score `effective load × (1 + reps ÷ 30)`.
 *
 * It is the first metric of the database, in every snapshot from the first
 * day. **The values are read from the snapshot, never from here**
 * (`gymMetricOf`), so a later change is a new era under a name of its own.
 *
 * - `repsDivisor` is the score's one constant. It is a deliberate,
 *   documented exception to "no population norms": it only converts the
 *   user's own sets into one another (D150). One constant, never a table.
 * - `topSets` is how many working sets the mean rests on at most: the best
 *   single set overlooks the commonest progress — filling up the later
 *   sets — and the mean of all sets punishes a fourth one (konzept §4).
 */
export const GYM_METRIC = {
  id: 'meanTopSets',
  repsDivisor: 30,
  topSets: 3,
} as const;

/**
 * The share from which an exercise belongs to a muscle group (K2, question
 * 17, D220): for its state, its trend, whether it was trained, the
 * exercises listed under it and the work volume. Below it a share is shown
 * in the distribution bar and counts for nothing — otherwise the forearms
 * would be "trained" by every row.
 */
export const MUSCLE_SHARE_THRESHOLD = 20;

/**
 * The question before a set is stored (K6, O3; `core/gym/plausibility.ts`).
 *
 * A load beyond one and a half times the highest ever recorded for the
 * exercise is asked about; an exercise without a set asks from 200 kg; a
 * hold from twice the longest so far. The numbers compare the user's sets
 * with the user's own (D150) — and they only ask, they refuse nothing.
 */
export const GYM_PLAUSIBILITY = {
  LOAD_FACTOR: 1.5,
  FIRST_LOAD_GRAMS: 200_000,
  SECONDS_FACTOR: 2,
} as const;

/**
 * How long a workout took, as its closing screen says it (D238, D241;
 * `core/gym/duration.ts`).
 *
 * Two sets saved more than this far apart are two sittings, and the pause
 * between them is no training: a set added days later does not stretch a
 * workout over those days, and a morning and an evening are not nine
 * hours. It governs one figure on one screen and nothing that rates.
 */
export const GYM_DURATION = {
  SITTING_GAP_MINUTES: 60,
} as const;

/**
 * The trend of an exercise and the state of a muscle group: when a muscle
 * is green, neutral or red. A reading rule over the whole history, applied
 * as one: it is not carried in a snapshot, because no past day is read by
 * it on its own — a state is always today's reading, and a line is that
 * reading at each of its days.
 *
 * **The comparison** (`core/gym/trend.ts`)
 * - `RECENT_SESSIONS`, `RECENT_DAYS`: today's side is the better of the last
 *   two sessions, and of all of the last seven days as soon as twice as
 *   many stand before them. One bad evening is no decline, and neither is a
 *   planned light day or the light week of a plan: red needs a whole week.
 * - `BEFORE_SESSIONS`: four sessions stand before those two, and twice as
 *   many as it holds before a whole week. They speak with their second
 *   best: a level that was reached twice and not one lucky day.
 * - `CLIMB_DAYS`, `CLIMB_SESSIONS`: what no single evening shows, a
 *   repetition more every week, the weeks do: the last three against the
 *   three before, from four sessions each. Whoever trains an exercise once
 *   a week has these weeks in the comparison above already.
 *   `CLIMB_COUNTS`: two thirds of them count, the best — a light week is no
 *   base to climb from.
 * - `RISE_FROM_SESSIONS`: an improvement is said from the second session.
 *   `MIN_SESSIONS`: everything else needs four — with fewer the exercise is
 *   «neu», and nobody is told off on thin data.
 * - `BAND_UP_TENTHS`, `BAND_DOWN_TENTHS`: green from +1,8 %, red from
 *   −2,6 % **as shown**, with one decimal (O9c, A1). In tenths of a
 *   percent, so the comparison is one of whole numbers and figure and state
 *   can never part. +1,8 % is one small plate more on 140 kg; −2,5 % is one
 *   repetition less in every set of ten, which is the form of a day.
 * - `RAISE_*`: more weight on the bar is progress although the repetitions
 *   drop with it — worth its step, three percent at most, for the raise and
 *   the three sessions after it, while two thirds of the repetitions stand
 *   (12 to 8 passes, 10 to 5 does not).
 * - `HEAVY_FROM`: days are compared over their heavy sets, from four fifths
 *   of the day's heaviest load. An unmarked warm-up, a step on the way up
 *   and a back-off set are no measure for the set that counts.
 * - `ALIKE_REPS`: a heavier set with less than three quarters of the
 *   repetitions says nothing against a lighter one, and nothing for it:
 *   eights are no measure for twelves, nor fours for tens.
 * - `HOLD_BESIDE_SECONDS`: the seconds of a hold are compared beside a
 *   hundred, as repetitions are beside the score's thirty — about as long
 *   as thirty of them take. Alone, five seconds of a plank were eight
 *   percent, which is the form of a day.
 * - `RESTART_AFTER_DAY`: after more than three weeks without the exercise
 *   and weaker on the return, the comparison begins anew.
 * - `LATE_FROM_PRIOR_SETS`, `STATEMENT_STANDS_DAYS`: days are compared with
 *   days on which the exercise came as early or as late; until a new order
 *   can speak, the last statement stands, three weeks at most
 *   (`comparable.ts`).
 *
 * **Without training** (`core/gym/state.ts`); no day of a pause counts
 * - `FADE_FROM_DAY`, `OVERDUE_AFTER_DAY`: a rise goes back to neutral from
 *   the eleventh day, and from day 15 a group is «überfällig».
 *   `OVERDUE_FULL_DAY`: its red is full from day 28.
 * - `OVERDUE_FROM_TRAINING_DAYS`: only what was trained on three days or
 *   more can be neglected; something tried once is «nicht trainiert».
 * - `UNEVEN_BEYOND_TENTHS`: the exercises of a group more than ten points
 *   apart as shown (question 33).
 * - `EXERCISE_RESTS_AFTER_DAY`: **the owner's answer to question 2 of
 *   STOP 2a** (D224, D230). An exercise speaks for its
 *   group only while it was trained within this many counted days before
 *   the group's last training day; after that it *rests* — it is listed,
 *   and gives the group's value nothing — until it is trained again. `null`
 *   is K3 read literally: an exercise speaks for its group for good, as
 *   block 2a built it. `state.ts` is the one reader, and flipping the value
 *   here changes what every surface shows (`state.test.ts`).
 */
export const GYM_TREND: {
  readonly RECENT_SESSIONS: number;
  readonly RECENT_DAYS: number;
  readonly BEFORE_SESSIONS: number;
  readonly CLIMB_DAYS: number;
  readonly CLIMB_SESSIONS: number;
  readonly CLIMB_COUNTS: number;
  readonly RISE_FROM_SESSIONS: number;
  readonly MIN_SESSIONS: number;
  readonly BAND_UP_TENTHS: number;
  readonly BAND_DOWN_TENTHS: number;
  readonly RAISE_WORTH_MAX: number;
  readonly RAISE_COUNTS_FOR: number;
  readonly RAISE_REPS_KEPT: number;
  readonly HEAVY_FROM: number;
  readonly ALIKE_REPS: number;
  readonly HOLD_BESIDE_SECONDS: number;
  readonly RESTART_AFTER_DAY: number;
  readonly LATE_FROM_PRIOR_SETS: number;
  readonly STATEMENT_STANDS_DAYS: number;
  readonly FADE_FROM_DAY: number;
  readonly OVERDUE_AFTER_DAY: number;
  readonly OVERDUE_FULL_DAY: number;
  readonly OVERDUE_FROM_TRAINING_DAYS: number;
  readonly UNEVEN_BEYOND_TENTHS: number;
  readonly EXERCISE_RESTS_AFTER_DAY: number | null;
} = {
  RECENT_SESSIONS: 2,
  RECENT_DAYS: 7,
  BEFORE_SESSIONS: 4,
  CLIMB_DAYS: 21,
  CLIMB_SESSIONS: 4,
  CLIMB_COUNTS: 2 / 3,
  RISE_FROM_SESSIONS: 2,
  MIN_SESSIONS: 4,
  BAND_UP_TENTHS: 17,
  BAND_DOWN_TENTHS: 25,
  RAISE_WORTH_MAX: 1.03,
  RAISE_COUNTS_FOR: 4,
  RAISE_REPS_KEPT: 2 / 3,
  HEAVY_FROM: 0.8,
  ALIKE_REPS: 3 / 4,
  HOLD_BESIDE_SECONDS: 100,
  RESTART_AFTER_DAY: 21,
  LATE_FROM_PRIOR_SETS: 5,
  STATEMENT_STANDS_DAYS: 21,
  FADE_FROM_DAY: 10,
  OVERDUE_AFTER_DAY: 14,
  OVERDUE_FULL_DAY: 28,
  OVERDUE_FROM_TRAINING_DAYS: 3,
  UNEVEN_BEYOND_TENTHS: 100,
  EXERCISE_RESTS_AFTER_DAY: 21,
};
