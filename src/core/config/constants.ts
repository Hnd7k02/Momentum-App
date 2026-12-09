/**
 * Every tunable number in Momentum lives here.
 *
 * Nothing outside this file should hard-code a threshold, a weight or a
 * window length.
 */

/**
 * Days after a day on which a workout, a set or a weight entry may still be
 * written for it (D132): today and yesterday. Written into every snapshot
 * as `sessionWindowDays` and read back per day, so a day keeps the window it
 * was lived under when the value changes (K11 makes it seven, as a database
 * of its own in the preview and from the first day in the live app).
 */
export const SESSION_WINDOW_DAYS = 1;

/**
 * The four statuses the body's colours still resolve to (D123) — `weak`,
 * `mixed`, `good`, `strong` — defined once in `src/styles/tokens.css` as
 * `--status-*`. They leave with their successors, the state colours of the
 * contract, in block 2b.
 */
export const STATUS_IDS = ['weak', 'mixed', 'good', 'strong'] as const;

export type StatusId = (typeof STATUS_IDS)[number];

/**
 * The ranges of the muscle trend (contract §7): 30 days, the default, and 90.
 * A week holds too few exercise days for a group to state a trend at all.
 */
export const MUSCLE_TREND_RANGES = [30, 90] as const;

/** The weekly target and the training plans. */
export const GYM = {
  MIN_TARGET_PER_WEEK: 1,
  MAX_TARGET_PER_WEEK: 7,
  /**
   * What a target that cannot be read falls back on. Never what the
   * introduction starts from: there nothing is chosen for the user (D197).
   */
  DEFAULT_TARGET_PER_WEEK: 3,
  /** Saved training plans a user may hold at once (WP2-1). */
  MAX_PLANS: 5,
} as const;

/**
 * The exercise-day metric this build writes into new config snapshots
 * (D150): the best working set by the strength score,
 * `effective load × (1 + reps ÷ 30)`.
 *
 * It decides what *future* days mean. A day already lived resolves to its
 * own snapshot: **the values are read from the snapshot of the day, never
 * from here**, so changing one of them is a new era for the days after the
 * change and cannot reach a day before it.
 *
 * - `repsDivisor` is the score's one constant. It is a deliberate,
 *   documented exception to "no population norms": it only converts the
 *   user's own sets into one another (D150). One constant, never a table.
 * - `comparison` is the window rule: the median of an exercise's last and
 *   first days, confirmed by the owner at STOP 5b (D175). `firstLast` is
 *   the rule before it, and what a snapshot naming it still computes.
 *
 * K1 replaces the metric in block 2a — the mean of the best three working
 * sets — under a name of its own.
 */
export const GYM_METRIC = {
  id: 'bestWorkingSet',
  repsDivisor: 30,
  comparison: 'median',
} as const;

/**
 * Primary and secondary muscle influence (D92).
 *
 * One exercise is worth 100 %, however many groups it touches. Primaries
 * share the first number, secondaries the second, and each share is split
 * equally inside its role.
 */
export const MUSCLE_ROLE_WEIGHTS = {
  PRIMARY: 0.7,
  SECONDARY: 0.3,
} as const;

/**
 * Pause periods: the one limit.
 *
 * A pause is for a holiday, an illness or an injury, so it is bounded by
 * design — 28 days is long enough for any of those. There is deliberately no
 * quota, no annual allowance and no cooldown: one limit, stated plainly.
 */
export const PAUSE = {
  MAX_DAYS: 28,
} as const;
