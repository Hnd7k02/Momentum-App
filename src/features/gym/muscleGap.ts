import { diffInDays, type DateKey } from '../../core/dates';
import { GYM_TREND } from '../../core/config/constants';
import type { Language, Translator } from '../../i18n';
import { formatDayAndMonth, formatWeekday } from '../../i18n/format';
import type { GymOverview } from '../../storage/services/gymService';

/**
 * Why the muscle groups have no trend to show — said to the user in so many
 * words (contract §12: an empty state says what is missing).
 *
 * A state is today's reading of the whole history (K3), so nothing here
 * depends on a range. Four different absences, kept apart because each is
 * missing something else:
 *
 * - `never` — no workout was ever logged.
 * - `unscored` — workouts exist, but none of their sets provides a value:
 *   no reps or no weight, a bodyweight exercise without a recorded
 *   bodyweight, or nothing but sets marked as warm-ups (D151).
 * - `tooFewSessions` — a group is trained, and no exercise says anything
 *   yet; `most` is the largest number of sessions any one of them has.
 * - `longAgo` — something was tried once or twice, more than two weeks ago.
 *
 * Where groups are overdue nothing is missing: the rows say it themselves.
 *
 * Nothing here computes a state. It reads what the overview already says
 * (`status`, `days`, `awaitingBodyweight`) and one stored fact, the date of
 * the latest workout.
 */
export type MuscleGap =
  | { kind: 'never' }
  | { kind: 'unscored'; bodyweightMissing: boolean; warmUpOnly?: true }
  | { kind: 'longAgo'; lastSession: DateKey; daysAgo: number }
  | { kind: 'tooFewSessions'; most: number };

export function muscleGap(
  overview: Pick<GymOverview, 'days' | 'status' | 'awaitingBodyweight'> & Partial<Pick<GymOverview, 'warmUpOnly' | 'sixPackRating'>>,
  /** The date of the most recent workout of all, `null` before the first. */
  latestSession: DateKey | null,
  today: DateKey,
): MuscleGap | null {
  if (overview.sixPackRating !== undefined || overview.status.rated.length > 0) return null;
  if (overview.days.length === 0) {
    if (latestSession === null) {
      // The core of a Sixpack-Workout is trained, though no set was logged.
      const last = overview.status.muscles.reduce<DateKey | null>((day, { lastTrained }) => (lastTrained && lastTrained > (day ?? '') ? lastTrained : day), null);
      if (last === null) return { kind: 'never' };
      return overview.status.muscles.some((entry) => entry.state === 'new')
        ? { kind: 'tooFewSessions', most: 0 }
        : { kind: 'longAgo', lastSession: last, daysAgo: diffInDays(last, today) };
    }
    return {
      kind: 'unscored',
      bodyweightMissing: overview.awaitingBodyweight.length > 0,
      // Said only when it is so: the sets are there and would score, and
      // every one of them is a warm-up.
      ...((overview.warmUpOnly?.length ?? 0) > 0 ? { warmUpOnly: true as const } : {}),
    };
  }
  const muscles = overview.status.muscles;
  const trained = muscles.filter((entry) => entry.state === 'new');
  if (trained.length > 0) return { kind: 'tooFewSessions', most: Math.max(...trained.map((entry) => entry.sessions)) };
  if (muscles.some((entry) => entry.state === 'overdue')) return null;
  // The last day that has a value: the days are in the order of their dates.
  const lastSession = overview.days[overview.days.length - 1]!.date;
  return { kind: 'longAgo', lastSession, daysAgo: diffInDays(lastSession, today) };
}

/** The gap as two lines: what the state is, and what is missing. */
export function muscleGapText(
  gap: MuscleGap,
  { t, language, today }: { t: Translator; language: Language; today: DateKey },
): { title: string; hint: string } {
  switch (gap.kind) {
    case 'never':
      return { title: t('gymHub.muscles.none'), hint: t('gymHub.muscles.onceHint') };
    case 'longAgo':
      return {
        title: t('gymHub.muscles.longAgo', { days: GYM_TREND.OVERDUE_AFTER_DAY }),
        hint: t('gymHub.muscles.longAgoHint', {
          date: `${formatWeekday(language, gap.lastSession)}, ${formatDayAndMonth(language, gap.lastSession, today)}`,
          count: gap.daysAgo,
        }),
      };
    case 'unscored':
      return {
        title: t('gymHub.muscles.unscored'),
        hint: gap.bodyweightMissing
          ? t('gym.bodyweight.needed')
          : gap.warmUpOnly
            ? t('gymHub.muscles.warmUpOnlyHint')
            : t('gymHub.muscles.unscoredHint'),
      };
    // Said of an exercise and never of a number of sessions: after a first
    // round of Push, Pull and Beine somebody has trained three times and no
    // exercise twice. And from the second time on a repetition more is not a
    // colour yet, though the closing counts it as better.
    case 'tooFewSessions':
      return gap.most < GYM_TREND.RISE_FROM_SESSIONS
        ? { title: t('muscle.sessions.none'), hint: t('gymHub.muscles.onceHint') }
        : { title: t('gymHub.muscles.close'), hint: t('gymHub.muscles.closeHint') };
  }
}

/** How many sessions there are, and when something will be said. */
function sessionsWords(sessions: number, t: Translator): [string, string] {
  if (sessions === 0) return [t('muscle.sessions.none'), t('muscle.sessions.fromSecond')];
  if (sessions < GYM_TREND.RISE_FROM_SESSIONS) return [t('muscle.sessions.countOne'), t('muscle.sessions.fromSecond')];
  return [t('muscle.sessions.count', { count: sessions }), t('muscle.sessions.notYet')];
}

/**
 * What a group that is «neu» is missing, as one sentence (contract §9): how
 * many sessions its exercise with the most has, and when a trend appears.
 * An improvement is said from the second one, so with two and more the
 * sentence waits for it.
 */
export function sessionsText(sessions: number, { t }: { t: Translator }): string {
  return sessionsWords(sessions, t).join('. ');
}
