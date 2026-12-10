import type { Language } from '../../core/model';
import type { Translator } from '../../i18n';
import { ChevronRightIcon } from '../../components/Icons';
import { formatTimeOfDay } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import type { DayWorkout } from '../../storage/services/gymService';
import '../plans/plans.css';

/**
 * The workouts of one day as rows that open them (D250): under «Heute» in
 * the chooser, and on a day of «Letzte 7 Tage». Each says what it was —
 * its plan's name, or «Freies Training» — and how many sets it holds; the
 * time it began only where two of the day carry one name, for that is all
 * that tells them apart. In the order they began, as the list hands them.
 */
export function dayWorkoutTexts(
  workouts: readonly DayWorkout[],
  t: Translator,
  language: Language,
): { name: string; meta: string }[] {
  // A plan no longer stored has no name to say: the workout is a «Training».
  const names = workouts.map((workout) => workout.planName ?? t(workout.planId === null ? 'workout.free' : 'workout.title'));
  return workouts.map((workout, index) => {
    const name = names[index] ?? '';
    const sets = t(workout.sets === 1 ? 'dayWorkout.setsOne' : 'dayWorkout.sets', { count: workout.sets });
    const twins = names.filter((other) => other === name).length > 1;
    return {
      name,
      meta: twins ? t('dayWorkout.began', { sets, time: formatTimeOfDay(language, workout.performedAt) }) : sets,
    };
  });
}

export function DayWorkoutRows({
  workouts,
  onOpen,
}: {
  workouts: readonly DayWorkout[];
  onOpen(sessionId: string): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const texts = dayWorkoutTexts(workouts, t, language);
  return (
    <>
      {workouts.map((workout, index) => (
        <button
          key={workout.sessionId}
          type="button"
          className="plan-choice"
          data-session={workout.sessionId}
          onClick={() => onOpen(workout.sessionId)}
        >
          <span className="plan-choice__text">
            <span className="plan-choice__name">{texts[index]?.name}</span>
            <span className="plan-choice__meta">{texts[index]?.meta}</span>
          </span>
          <span className="visually-hidden">{t('dayWorkout.open')}</span>
          <span className="plan-choice__chevron" aria-hidden="true">
            <ChevronRightIcon size={18} />
          </span>
        </button>
      ))}
    </>
  );
}
