import type { BackupCounts } from '../../core/backup/format';
import type { DateKey } from '../../core/dates';
import type { Language } from '../../core/model';
import { formatDayAndMonth } from '../../i18n/format';
import type { TranslationKey, Translator } from '../../i18n';

/**
 * How a backup says what it holds — in one place, for the note after an
 * export and for the question before an import (WP4 block 6).
 *
 * One workout is «1 Training», never «1 Trainings», and a backup whose
 * workouts all lie on one day names that day once, never «19. November
 * bis 19. November». The sets are worded as the workout words them. **What
 * is not in it is not counted out**: whoever only tracks food reads how many
 * entries were saved, and nothing of «0 Trainings».
 */
export function backupContents(t: Translator, holds: BackupCounts): string[] {
  const said = (count: number, one: TranslationKey, many: TranslationKey) => (count === 0 ? [] : [t(count === 1 ? one : many, { count })]);
  const parts = [
    ...said(holds.sessions, 'backup.sessions.one', 'backup.sessions.many'),
    ...said(holds.sets, 'workout.sets.one', 'workout.sets.many'),
    ...said(holds.food, 'backup.food.one', 'backup.food.many'),
    ...said(holds.attempts, 'backup.attempts.one', 'backup.attempts.many'),
  ];
  return parts.length > 0 ? parts : [t('backup.nothing')];
}

/** The days a backup's workouts span: one day, or the first to the last. */
export function backupRange(t: Translator, language: Language, firstDay: DateKey, lastDay: DateKey, today: DateKey): string {
  const from = formatDayAndMonth(language, firstDay, today);
  if (firstDay === lastDay) return from;
  return t('backup.confirmRange', { from, to: formatDayAndMonth(language, lastDay, today) });
}
