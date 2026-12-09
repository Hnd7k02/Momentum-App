import { PAUSE } from '../config/constants';
import { addDays, compareDateKeys, diffInDays, type DateKey } from '../dates';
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
 * did: a workout logged inside a pause is stored and counts as any other.
 *
 * And it is prospective (D116): the earliest permitted start is today, and
 * one that has begun may only be ended early from today on. K10 makes it a
 * switch in block 5.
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

/** Length in whole calendar days, inclusive of both ends. */
export function pauseLengthDays(from: DateKey, to: DateKey): number {
  return diffInDays(from, to) + 1;
}

/* ── Validation ─────────────────────────────────────────────────────────── */

export type PauseProblem =
  | 'startInPast'
  | 'endBeforeStart'
  | 'endMissing'
  | 'tooLong'
  | 'overlaps'
  | 'alreadyBegun'
  | 'endsInPast'
  | 'extendsBeyondOriginal'
  | 'notFound';

export interface PauseDraft {
  from: DateKey;
  /** Required in every normal product flow — an open-ended pause is not offered. */
  to: DateKey | null;
  reason?: string | null;
}

/**
 * Whether a draft may be stored, and why not if it may not.
 *
 * The rules are deliberately all here rather than spread between a form and a
 * service: a screen can then show the same reason the write would have given,
 * and there is one answer to "is this allowed" instead of two that can drift.
 */
export function validateDraft(
  draft: PauseDraft,
  existing: readonly PausePeriodRecord[],
  today: DateKey,
  ignoreId?: string,
): PauseProblem | null {
  if (draft.to === null) return 'endMissing';
  if (compareDateKeys(draft.from, today) < 0) return 'startInPast';
  if (compareDateKeys(draft.to, draft.from) < 0) return 'endBeforeStart';
  if (pauseLengthDays(draft.from, draft.to) > PAUSE.MAX_DAYS) return 'tooLong';

  const clashes = existing.some(
    (pause) =>
      pause.id !== ignoreId &&
      (pause.to === null
        ? compareDateKeys(pause.from, draft.to as DateKey) <= 0
        : compareDateKeys(pause.from, draft.to as DateKey) <= 0 &&
          compareDateKeys(pause.to, draft.from) >= 0),
  );
  return clashes ? 'overlaps' : null;
}

/** Where a pause stands relative to today — what a screen shows and offers. */
export type PauseStanding = 'upcoming' | 'active' | 'past';

export function standingOf(pause: PausePeriodRecord, today: DateKey): PauseStanding {
  if (compareDateKeys(today, pause.from) < 0) return 'upcoming';
  if (pause.to !== null && compareDateKeys(today, pause.to) > 0) return 'past';
  return 'active';
}

/**
 * Whether a pause may still be edited or deleted outright.
 *
 * Only one that has not begun. Once a pause is running, the days it has
 * already covered are lived days, and moving it would reclassify them — the
 * one thing a prospective-only rule exists to forbid.
 */
export function isEditable(pause: PausePeriodRecord, today: DateKey): boolean {
  return standingOf(pause, today) === 'upcoming';
}

/**
 * The earliest a running pause may be made to end.
 *
 * Today, never earlier: ending it "from yesterday" would un-pause a day the
 * user already lived through, which is the retroactive rewrite the rule
 * forbids. Ending it today leaves today as the final paused day.
 */
export function earliestEndFor(pause: PausePeriodRecord, today: DateKey): DateKey {
  return compareDateKeys(pause.from, today) > 0 ? pause.from : today;
}

export function validateEndEarly(
  pause: PausePeriodRecord,
  newEnd: DateKey,
  today: DateKey,
): PauseProblem | null {
  if (standingOf(pause, today) === 'past') return 'alreadyBegun';
  if (compareDateKeys(newEnd, earliestEndFor(pause, today)) < 0) return 'endsInPast';
  if (compareDateKeys(newEnd, pause.from) < 0) return 'endBeforeStart';
  // Ending early may only shorten. Lengthening is a new decision about days
  // that are not yet lived, and goes through the ordinary edit rules.
  if (pause.to !== null && compareDateKeys(newEnd, pause.to) > 0) return 'extendsBeyondOriginal';
  return null;
}
