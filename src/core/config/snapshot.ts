import { GYM_METRIC, SESSION_WINDOW_DAYS } from './constants';
import type { AppConfigSnapshot } from '../model';

/**
 * Config snapshots.
 *
 * Momentum stores what happened and derives everything else, which only
 * works if the configuration each day was lived under can be read back. A
 * snapshot is appended whenever one of its values changes, and any past day
 * resolves to the latest snapshot effective on or before it.
 *
 * A snapshot carries what this build knows: the weekly target, the write
 * window and the exercise-day metric (K1). The keys stand in one order, so two
 * snapshots of the same configuration are the same bytes.
 */
export function buildConfigSnapshot(weeklyTarget: number): AppConfigSnapshot {
  return {
    weeklyTarget,
    sessionWindowDays: SESSION_WINDOW_DAYS,
    // A copy, so no snapshot shares an object with the constant.
    gymMetric: { ...GYM_METRIC },
  };
}

/**
 * Two snapshots are equal when nothing in them differs. The key order is
 * fixed in `buildConfigSnapshot`, so a structural comparison is exact — and
 * it keeps the snapshot log proportional to real change.
 */
export function configSnapshotsEqual(a: AppConfigSnapshot, b: AppConfigSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
