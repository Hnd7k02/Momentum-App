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
 * depends on a range any more. Four different absences, kept apart because
 * each is missing something else:
 *
 * - `never` — no workout was ever logged.
 * - `unscored` — workouts exist, but none of their sets provides a value:
 *   no reps or no weight, a bodyweight exercise without a recorded
 *   bodyweight, or nothing but sets marked as warm-ups (D151).
 * - `longAgo` — there are sessions with a value, and every group has been
 *   idle for more than 21 days: all of them count as not trained.
 * - `tooFewSessions` — a group is trained, and no exercise has the four
 *   sessions a trend needs (K3); `most` is the largest count any one
 *   exercise has reached.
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
    if (latestSession === null) return { kind: 'never' };
    return {
      kind: 'unscored',
      bodyweightMissing: overview.awaitingBodyweight.length > 0,
      // Said only when it is so: the sets are there and would score, and
      // every one of them is a warm-up.
      ...((overview.warmUpOnly?.length ?? 0) > 0 ? { warmUpOnly: true as const } : {}),
    };
  }
  const trained = overview.status.muscles.filter((entry) => entry.state !== 'untrained');
  if (trained.length === 0) {
    // The last day that has a value: the days are in the order of their dates.
    const lastSession = overview.days[overview.days.length - 1]!.date;
    return { kind: 'longAgo', lastSession, daysAgo: diffInDays(lastSession, today) };
  }
  return { kind: 'tooFewSessions', most: Math.max(...trained.map((entry) => entry.sessions)) };
}

/** The gap as two lines: what the state is, and what is missing. */
export function muscleGapText(
  gap: MuscleGap,
  { t, language, today }: { t: Translator; language: Language; today: DateKey },
): { title: string; hint: string } {
  switch (gap.kind) {
    case 'never':
      return { title: t('gymHub.muscles.none'), hint: t('gymHub.muscles.noneHint') };
    case 'longAgo':
      return {
        title: t('gymHub.muscles.longAgo', { days: GYM_TREND.UNTRAINED_AFTER_DAY }),
        hint: t('gymHub.muscles.longAgoHint', {
          date: `${formatWeekday(language, gap.lastSession)}, ${formatDayAndMonth(language, gap.lastSession, today)}`,
          count: gap.daysAgo,
          days: GYM_TREND.UNTRAINED_AFTER_DAY,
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
    case 'tooFewSessions':
      return { title: t('gym.progress.noBaseline'), hint: sessionsText(gap.most, { t }) };
  }
}

/**
 * What a group that is «neu» is missing, as one sentence (contract §9): how
 * many sessions its exercise with the most has, and from when a trend
 * appears.
 */
export function sessionsText(sessions: number, { t }: { t: Translator }): string {
  const count = t(sessions === 1 ? 'muscle.sessions.countOne' : 'muscle.sessions.count', { count: sessions });
  return `${count} ${t('muscle.sessions.fromFourth', { count: GYM_TREND.MIN_SESSIONS })}`;
}
