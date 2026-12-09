import { GYM } from '../../core/config/constants';
import { BubbleRow } from '../../components';
import { useT } from '../../i18n/I18nProvider';

/** The weekly targets on offer: one to seven. */
export const WEEKLY_TARGETS: readonly number[] = Array.from(
  { length: GYM.MAX_TARGET_PER_WEEK - GYM.MIN_TARGET_PER_WEEK + 1 },
  (_, index) => GYM.MIN_TARGET_PER_WEEK + index,
);

/**
 * Workouts per week, as seven round marks (contract §5).
 *
 * A quota, not a schedule: the number says how often, never on which days.
 * Seven marks stand in one row at every width (D163; `ui.css`), and seven
 * is also the point where a weekly quota stops saying anything a daily
 * question would not.
 */
export function TargetPicker({ value, onChange }: { value: number | null; onChange(next: number): void }) {
  const t = useT();
  return (
    <BubbleRow
      values={[...WEEKLY_TARGETS]}
      selected={value}
      onSelect={onChange}
      label={t('settings.weeklyTarget')}
      describe={(count) => t('target.perWeek', { count })}
    />
  );
}
