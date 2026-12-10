import { weekTargetOn } from '../config/closure';
import { addDays, addWeeks, startOfWeekKey, weekKeyOf, type DateKey, type WeekKey } from '../dates';
import type { ConfigSnapshotRecord, PausePeriodRecord } from '../model';
import { hasPauseBetween } from '../pause';

/**
 * The week streak (K4, D222).
 *
 * A week runs from Monday to Sunday and is measured against **its own
 * target** — the one in force on its Monday (D127, `weekTargetOn`), so a
 * target changed on a Wednesday applies from the next week.
 *
 * - **Held:** at least half the target, rounded up — 5 → 3, 4 → 2, 3 → 2.
 * - **Full:** the target is reached.
 * - **The streak** is the number of weeks in a row that are at least held.
 *   The running week does not break it while it runs, and counts as soon
 *   as it is held.
 * - **Full weeks** is a second counter over all time. A break does not
 *   reset it.
 * - **A week with a day of pause** is neither a break nor a gain — unless
 *   it was held or full all the same.
 * - **The week the app was set up in** counts when it is held or full, and
 *   is never a break (assumption A9). A week before it has no target: no
 *   data, and no part of this at all.
 *
 * Who aims at five and manages three is rewarded, only less than for the
 * full target: a high target must not be punished (konzept §7).
 *
 * Derived on every load. A workout logged later for a past day — inside the
 * write window — simply gives another answer next time (A11); nothing here
 * is stored, and a streak is never cached.
 */

/** Workouts from which a week is held: half the target, rounded up. */
export function heldFrom(target: number): number {
  return Math.ceil(target / 2);
}

/** How a week stands against its target. `open` is anything short of held. */
export type WeekStanding = 'full' | 'held' | 'open';

/** A week's standing from its workouts and its target. */
export function weekStanding(trainings: number, target: number): WeekStanding {
  if (trainings >= target) return 'full';
  return trainings >= heldFrom(target) ? 'held' : 'open';
}

export interface StreakWeek {
  weekKey: WeekKey;
  /** The workouts of the week: its training days. */
  trainings: number;
  /** The week's own target, 1 to 7. */
  target: number;
  /** Workouts from which it is held. */
  heldFrom: number;
  standing: WeekStanding;
  /** The week `today` lies in: it cannot have broken anything yet. */
  running: boolean;
  /** A pause covers at least one of its days. */
  paused: boolean;
  /**
   * It ended short of held, with no pause, and is not the week the app was
   * set up in: the streak ends here.
   */
  breaks: boolean;
}

export interface WeekStreak {
  /** Weeks in a row that are at least held, up to and including the running one where it is. */
  current: number;
  /** Full weeks over all time. */
  fullWeeks: number;
  /** Every week from the one the app was set up in to the running one, oldest first. */
  weeks: StreakWeek[];
  /** The running week, or `null` before the app is set up. */
  thisWeek: StreakWeek | null;
}

/** Before the app is set up: no week, no streak. */
export const NO_STREAK: WeekStreak = { current: 0, fullWeeks: 0, weeks: [], thisWeek: null };

/**
 * The streak as of `today`.
 *
 * `trainingDays` are the days with a workout, one entry per workout: a day
 * can hold more than one (D250), and a day listed twice still counts once.
 * `snapshots` are every config snapshot, oldest first, and `pauses` every
 * stored pause.
 */
export function weekStreak(
  trainingDays: readonly DateKey[],
  snapshots: readonly ConfigSnapshotRecord[],
  pauses: readonly PausePeriodRecord[],
  today: DateKey,
): WeekStreak {
  const first = snapshots[0];
  if (!first) return NO_STREAK;
  const setupWeek = weekKeyOf(first.effectiveFrom);
  const thisWeekKey = weekKeyOf(today);
  if (setupWeek > thisWeekKey) return NO_STREAK;

  const perWeek = new Map<WeekKey, Set<DateKey>>();
  for (const day of trainingDays) {
    const key = weekKeyOf(day);
    const days = perWeek.get(key);
    if (days) days.add(day);
    else perWeek.set(key, new Set([day]));
  }

  const weeks: StreakWeek[] = [];
  let current = 0;
  let fullWeeks = 0;
  for (let weekKey = setupWeek; weekKey <= thisWeekKey; weekKey = addWeeks(weekKey, 1)) {
    const monday = startOfWeekKey(weekKey);
    const target = weekTargetOn(snapshots, monday);
    // No target is no data: the week takes no part, in either direction.
    if (target === null) continue;
    const trainings = perWeek.get(weekKey)?.size ?? 0;
    const standing = weekStanding(trainings, target);
    const running = weekKey === thisWeekKey;
    const paused = hasPauseBetween(pauses, monday, addDays(monday, 6));
    const breaks = standing === 'open' && !running && !paused && weekKey !== setupWeek;
    if (standing !== 'open') current += 1;
    else if (breaks) current = 0;
    if (standing === 'full') fullWeeks += 1;
    weeks.push({ weekKey, trainings, target, heldFrom: heldFrom(target), standing, running, paused, breaks });
  }

  const last = weeks[weeks.length - 1];
  return { current, fullWeeks, weeks, thisWeek: last?.running ? last : null };
}
