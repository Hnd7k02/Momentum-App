import { addDays, compareDateKeys, diffInDays, startOfWeek, type DateKey } from '../dates';
import type { AppConfigSnapshot, ConfigSnapshotRecord } from '../model';

/**
 * Which day may still be written, and which snapshot a day or a week is
 * read against (D127, D132, D133).
 *
 * Everything here is read from the snapshots, because the window and the
 * weekly target are configuration with a date (`CLAUDE.md`, "Configuration
 * is historical"):
 *
 * - **A day** is read against the snapshot in force on it. Before the first
 *   snapshot — before the introduction was finished — a day has no
 *   configuration, and nothing can be written for it.
 * - **A write** — a workout, a set, a weight entry — reaches today and as
 *   many days back as the day's own snapshot says (`sessionWindowDays`), and
 *   nothing older and nothing ahead. The rule lives here; no screen
 *   re-implements it.
 * - **A week** takes its weekly target from the snapshot in force on its
 *   Monday (D127), so a target changed on a Wednesday applies from the next
 *   week. The week the app was set up in has no snapshot on its Monday and
 *   takes the first one that took effect inside it.
 *
 * Pure: snapshots and dates in, answers out.
 */

/** The snapshot in force on `date`, or `null` before the first one. */
export function snapshotOn(
  snapshots: readonly ConfigSnapshotRecord[],
  date: DateKey,
): AppConfigSnapshot | null {
  let match: ConfigSnapshotRecord | undefined;
  for (const snapshot of snapshots) {
    if (compareDateKeys(snapshot.effectiveFrom, date) <= 0) match = snapshot;
    else break;
  }
  return match?.config ?? null;
}

/**
 * The write window a snapshot carries, or `null` where there is no
 * snapshot or the value is not a whole number of days — a restored file is
 * validated, but nothing here trusts that.
 */
export function sessionWindowOf(config: AppConfigSnapshot | null | undefined): number | null {
  const value: unknown = config?.sessionWindowDays;
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

/**
 * Whether a workout, a set or a weight entry may be written for `date`:
 * today or as many days back as the day's own snapshot allows, on a day
 * that has a snapshot.
 */
export function sessionWritable(
  date: DateKey,
  today: DateKey,
  dayConfig: AppConfigSnapshot | null | undefined,
): boolean {
  const window = sessionWindowOf(dayConfig);
  if (window === null) return false;
  const age = diffInDays(date, today);
  return age >= 0 && age <= window;
}

/**
 * The snapshot a week's rules come from (D127): the one in force on its
 * Monday, or — for the week the app was set up in, whose Monday predates
 * every snapshot — the first one that took effect inside it. `null` for a
 * week that ended before the first snapshot.
 */
export function weekSnapshot(
  snapshots: readonly ConfigSnapshotRecord[],
  date: DateKey,
): AppConfigSnapshot | null {
  const monday = startOfWeek(date);
  const atMonday = snapshotOn(snapshots, monday);
  if (atMonday) return atMonday;
  const sunday = addDays(monday, 6);
  const first = snapshots.find(
    (snapshot) =>
      compareDateKeys(snapshot.effectiveFrom, monday) >= 0 &&
      compareDateKeys(snapshot.effectiveFrom, sunday) <= 0,
  );
  return first?.config ?? null;
}

/**
 * The weekly target a snapshot carries, or `null` where there is none or
 * it is not a whole number from 1 to 7.
 */
export function weeklyTargetOf(config: AppConfigSnapshot | null | undefined): number | null {
  const value: unknown = config?.weeklyTarget;
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7 ? value : null;
}

/**
 * The weekly target of the week `date` lies in (D127): the Monday rule
 * above. `null` is no data — a week before the app was set up — never a
 * target of zero.
 */
export function weekTargetOn(snapshots: readonly ConfigSnapshotRecord[], date: DateKey): number | null {
  return weeklyTargetOf(weekSnapshot(snapshots, date));
}
