import { addDays, compareDateKeys, diffInDays, maxDateKey, startOfWeek, todayKey, type DateKey } from '../dates';
import type { PausePeriodRecord } from '../model';

/**
 * Pause periods — **the one place a date is judged paused.**
 *
 * A pause is a stretch of days the user declared for a holiday, an illness,
 * an injury or any other time when keeping the ordinary rhythm is
 * unreasonable. Two things read it (K3, K4, D221, D222), and both ask here:
 *
 * 1. **A muscle's colour does not fade during a pause.** No day of a pause
 *    counts towards the days without training (`pausedDaysBetween`,
 *    `core/gym/state.ts`). The clock is frozen, not reset: five days
 *    without training, then a fortnight paused, then another day is the
 *    sixth day, not the first.
 * 2. **A week with a day of pause is neither a break nor a gain of the
 *    streak** — unless it was held or full all the same
 *    (`weekHasPause`, `core/streaks`).
 *
 * It protects against what the user *did not* do, never against what they
 * did: a workout logged inside a pause is stored and counts as any other,
 * and ends nothing.
 *
 * **A pause is a switch** (K10, O10, D240): on, it runs from today — or
 * from the Monday of last week, chosen on the day it is switched on —
 * with no end and no upper limit; off, it ends with yesterday. That
 * replaces the planner of D116, which knew only pauses ahead with both
 * dates and 28 days at most. What is stored is still one row with its
 * first day and, once it is over, its last; the streak and the fading are
 * read from it anew on every load.
 *
 * This module is pure. It knows nothing about storage, and every caller
 * asks it rather than re-deriving date overlap, which is exactly the sort
 * of arithmetic that goes subtly different in a second copy.
 */

/** A pause covers `from` and `to` inclusive. `to: null` is open-ended. */
export function coversDate(pause: PausePeriodRecord, date: DateKey): boolean {
  if (compareDateKeys(date, pause.from) < 0) return false;
  return pause.to === null || compareDateKeys(date, pause.to) <= 0;
}

/** Whether any of these pauses covers the date. */
export function isPausedOn(
  pauses: readonly PausePeriodRecord[],
  date: DateKey,
): boolean {
  return pauses.some((pause) => coversDate(pause, date));
}

/**
 * How many days after `after` and up to `until`, both read as calendar
 * days and `until` included, are covered by a pause.
 *
 * The pauses are merged before they are counted, so two that overlap — a
 * restored file may hold such — cover a day once. An open-ended pause
 * reaches `until`. Nought where `until` is not after `after`.
 */
export function pausedDaysBetween(
  pauses: readonly PausePeriodRecord[],
  after: DateKey,
  until: DateKey,
): number {
  if (compareDateKeys(until, after) <= 0) return 0;
  const spans: { from: DateKey; to: DateKey }[] = [];
  for (const pause of pauses) {
    const to = pause.to === null || compareDateKeys(pause.to, until) > 0 ? until : pause.to;
    // The first day that can count is the one after `after`.
    const from = compareDateKeys(pause.from, after) <= 0 ? addDays(after, 1) : pause.from;
    if (compareDateKeys(from, to) <= 0) spans.push({ from, to });
  }
  spans.sort((a, b) => compareDateKeys(a.from, b.from));
  let days = 0;
  let coveredUntil: DateKey | null = null;
  for (const span of spans) {
    const from: DateKey =
      coveredUntil !== null && compareDateKeys(span.from, coveredUntil) <= 0 ? addDays(coveredUntil, 1) : span.from;
    if (compareDateKeys(from, span.to) > 0) continue;
    days += diffInDays(from, span.to) + 1;
    coveredUntil = span.to;
  }
  return days;
}

/** Whether any day from `from` to `to`, both included, is covered by a pause. */
export function hasPauseBetween(
  pauses: readonly PausePeriodRecord[],
  from: DateKey,
  to: DateKey,
): boolean {
  return pauses.some(
    (pause) =>
      compareDateKeys(pause.from, to) <= 0 && (pause.to === null || compareDateKeys(pause.to, from) >= 0),
  );
}

/* ── The switch (K10, O10) ──────────────────────────────────────────────── */

/** Where a pause that is switched on begins: today, or with last week. */
export type PauseBegin = 'today' | 'lastWeek';

/**
 * The first day a pause switched on `today` covers by the choice alone:
 * today, or the Monday of the week before (O10a) — never earlier.
 */
export function pauseBeginDay(begin: PauseBegin, today: DateKey): DateKey {
  return begin === 'today' ? today : addDays(startOfWeek(today), -7);
}

/**
 * The first day of a pause switched on `today`, among the pauses there
 * are: the chosen day, moved past any pause that ended on or after it —
 * two pauses never share a day.
 */
export function pauseFromFor(
  begin: PauseBegin,
  pauses: readonly PausePeriodRecord[],
  today: DateKey,
  ignoreId?: string,
): DateKey {
  let from = pauseBeginDay(begin, today);
  for (const pause of pauses) {
    if (pause.id === ignoreId || pause.to === null) continue;
    if (compareDateKeys(pause.to, from) >= 0 && compareDateKeys(pause.to, today) < 0) {
      from = maxDateKey(from, addDays(pause.to, 1));
    }
  }
  return from;
}

/** The pause that covers `today`: the one the switch shows as on. */
export function runningPause(
  pauses: readonly PausePeriodRecord[],
  today: DateKey,
): PausePeriodRecord | null {
  return pauses.find((pause) => coversDate(pause, today)) ?? null;
}

/** The local day of a record's stamp, or `null` where it is none. */
export function stampDay(iso: string): DateKey | null {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : todayKey(at);
}

/** The local day a pause was switched on. */
export function switchedOnDay(pause: PausePeriodRecord): DateKey | null {
  return stampDay(pause.createdAt);
}

/**
 * Which beginning a running pause was switched on with — answered only on
 * the day it was switched on, the one day the choice can still be changed.
 * `null` on every later day: the days it has covered since are lived.
 */
export function chosenBegin(pause: PausePeriodRecord, today: DateKey): PauseBegin | null {
  if (switchedOnDay(pause) !== today) return null;
  return pause.from === today ? 'today' : 'lastWeek';
}

/**
 * What switching a pause off leaves of it: its last day — yesterday, for
 * today counts again — or nothing at all where it began today.
 */
export function pauseEndFor(pause: PausePeriodRecord, today: DateKey): DateKey | null {
  return compareDateKeys(pause.from, today) >= 0 ? null : addDays(today, -1);
}
