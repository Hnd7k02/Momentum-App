import type { MuscleGroup, TrainingPlanRecord } from '../../core/model';
import { Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { PlayIcon, PlusIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
import { MuscleDot } from './MuscleRows';
import '../plans/plans.css';

/**
 * What to train today (WP4 block 4, mockup 02, O7).
 *
 * The plans that can be started, **the most recently started first**, each
 * with how many exercises it holds, when it was last started and the dots
 * of the groups it trains; the list scrolls, for there is no limit to how
 * many there are. Under them the free workout, as a row of its own.
 * Choosing writes nothing — the session comes into being with the first
 * saved set (D128).
 */
export function PlanChooserSheet({
  open,
  plans,
  metaOf,
  groupsOf,
  onClose,
  onChoosePlan,
  onFreeSession,
}: {
  open: boolean;
  /** In the order they are offered. */
  plans: readonly TrainingPlanRecord[];
  /** «6 Übungen · zuletzt vor 2 Tagen». */
  metaOf(plan: TrainingPlanRecord): string;
  groupsOf(plan: TrainingPlanRecord): readonly MuscleGroup[];
  onClose(): void;
  onChoosePlan(plan: TrainingPlanRecord): void;
  onFreeSession(): void;
}) {
  const t = useT();
  return (
    <Sheet open={open} title={t('plans.chooser.title')} onClose={onClose}>
      <div className="plan-chooser">
        {plans.map((plan) => {
          const groups = groupsOf(plan);
          return (
            <button key={plan.id} type="button" className="plan-choice" data-plan={plan.id} onClick={() => onChoosePlan(plan)}>
              <span className="plan-choice__text">
                <span className="plan-choice__name">{plan.name}</span>
                <span className="plan-choice__meta">{metaOf(plan)}</span>
              </span>
              <span className="plan-choice__dots" aria-hidden="true">
                {groups.map((group) => (
                  <MuscleDot key={group} id={group} small />
                ))}
              </span>
              {/* The groups in words, for whoever does not see their dots. */}
              <span className="visually-hidden">{groups.map((group) => t(MUSCLE_LABEL_KEYS[group])).join(', ')}</span>
              <span className="round-mark round-mark--tint" aria-hidden="true">
                <PlayIcon size={14} />
              </span>
            </button>
          );
        })}
        <button type="button" className="plan-choice plan-choice--free" onClick={onFreeSession}>
          <span className="plan-choice__text">
            <span className="plan-choice__name">{t('plans.chooser.free')}</span>
            <span className="plan-choice__meta">{t('plans.chooser.freeHint')}</span>
          </span>
          <span className="round-mark" aria-hidden="true">
            <PlusIcon size={18} />
          </span>
        </button>
      </div>
    </Sheet>
  );
}
