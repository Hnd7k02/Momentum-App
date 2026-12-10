import type { DateKey } from '../../core/dates';
import type { Language } from '../../core/model';
import { formatDayAndMonth } from '../../i18n/format';
import type { Translator } from '../../i18n';

/**
 * How a backup says what it holds — in one place, for the note after an
 * export and for the question before an import (WP4 block 6).
 *
 * One workout is «1 Training», never «1 Trainings», and a backup whose
 * workouts all lie on one day names that day once, never «19. November
 * bis 19. November». The sets are worded as the workout words them.
 */
export function backupCounts(t: Translator, summary: { sessions: number; sets: number }): { sessions: string; sets: string } {
  return {
    sessions: t(summary.sessions === 1 ? 'backup.sessions.one' : 'backup.sessions.many', { count: summary.sessions }),
    sets: t(summary.sets === 1 ? 'workout.sets.one' : 'workout.sets.many', { count: summary.sets }),
  };
}

/** The days a backup's workouts span: one day, or the first to the last. */
export function backupRange(t: Translator, language: Language, firstDay: DateKey, lastDay: DateKey, today: DateKey): string {
  const from = formatDayAndMonth(language, firstDay, today);
  if (firstDay === lastDay) return from;
  return t('backup.confirmRange', { from, to: formatDayAndMonth(language, lastDay, today) });
}
