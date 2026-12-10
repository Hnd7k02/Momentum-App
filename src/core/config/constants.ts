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
 * The trend of an exercise and the state of a muscle group (K3, O2, O9,
 * D221). A reading rule over the whole history, applied as one: it is not
 * carried in a snapshot, because no past day is read by it on its own — a
 * state is always today's reading, and a line is that reading at each of
 * its days.
 *
 * - `SESSIONS`: the last three sessions against the three before, by the
 *   median of each side (O9b). `MIN_SESSIONS`: with four or five sessions
 *   it is two against two and the oldest rests (O2); with fewer there is no
 *   trend, and the group is «neu».
 * - `BAND_TENTHS`: «hält» reaches from −2,0 % to +2,0 % **as shown**, with
 *   one decimal (O9c, A1). In tenths of a percent, so the comparison is one
 *   of whole numbers and figure and state can never part.
 * - `FADE_FROM_DAY`, `UNTRAINED_AFTER_DAY`: from the tenth day without
 *   training the colour fades, evenly, and is the body's own on day 21;
 *   from day 22 the group is «nicht trainiert». No day of a pause counts.
 * - `UNEVEN_BEYOND_TENTHS`: the exercises of a group more than ten points
 *   apart as shown (question 33).
 * - `EXERCISE_RESTS_AFTER_DAY`: **the owner's answer to question 2 of
 *   STOP 2a** (D224, D230). An exercise speaks for its
 *   group only while it was trained within this many counted days before
 *   the group's last training day; after that it *rests* — it is listed,
 *   and gives the group's value nothing — until it is trained again. The
 *   same 21 days and the same pause as «nicht trainiert». `null` is K3
 *   read literally: an exercise speaks for its group for good, as block 2a
 *   built it. `state.ts` is the one reader, and flipping the value here
 *   changes what every surface shows (`state.test.ts`).
 */
export const GYM_TREND: {
  readonly SESSIONS: number;
  readonly MIN_SESSIONS: number;
  readonly BAND_TENTHS: number;
  readonly FADE_FROM_DAY: number;
  readonly UNTRAINED_AFTER_DAY: number;
  readonly UNEVEN_BEYOND_TENTHS: number;
  readonly EXERCISE_RESTS_AFTER_DAY: number | null;
} = {
  SESSIONS: 3,
  MIN_SESSIONS: 4,
  BAND_TENTHS: 20,
  FADE_FROM_DAY: 10,
  UNTRAINED_AFTER_DAY: 21,
  UNEVEN_BEYOND_TENTHS: 100,
  EXERCISE_RESTS_AFTER_DAY: 21,
};

