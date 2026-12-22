import { useState } from 'react';
import type { DateKey } from '../../core/dates';
import { SixPackChoice, SixPackSheet } from '../plans/SixPack';
import type { MuscleGroup, TrainingPlanRecord } from '../../core/model';
import { Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { PlayIcon, PlusIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
import type { DayWorkout } from '../../storage/services/gymService';
import { DayWorkoutRows } from './DayWorkoutRows';
import { MuscleDot } from './MuscleRows';
import '../plans/plans.css';

/**
 * What to train today (WP4 block 4, mockup 02, O7).
 *
 * The plans that can be started: **the one whose turn it is stands first and
 * says so** («Als Nächstes dran», `core/gym/duePlan.ts`), then the others,
 * the most recently started first — each with how many exercises it holds,
 * when it was last started and the dots of the groups it trains, or the
 * groups by name while it was never started; the list scrolls, for there is
 * no limit to how many there are. Under them the free workout, as a row of
 * its own.
 * **A choice begins a workout of its own** (D250): choosing writes nothing
 * — the session comes into being with the first saved set (D128) — and no
 * plan continues an ended workout of the day. The chooser stands only
 * where none runs; a choice still goes through the launcher's one
 * decision, which would continue one that does.
 *
 * **Beneath them, today's ended workouts** (D250), under a quiet «Heute»,
 * in the order they began: each a row that opens it, to look at it and to
 * correct it — a new set reopens it (D137). So a workout of today is two
 * taps from Home once it is ended, as it was before (contract §15). Where
 * today has none, the heading stands nowhere either.
 */
export function PlanChooserSheet({
  open,
  date,
  saved,
  plans,
  due = null,
  metaOf,
  groupsOf,
  today = [],
  onClose,
  onChoosePlan,
  onFreeSession,
  onOpenWorkout = () => undefined,
}: {
  open: boolean;
  date?: DateKey;
  saved?: number;
  /** In the order they are offered. */
  plans: readonly TrainingPlanRecord[];
  /** The plan whose turn it is, which stands first and says so (`duePlanId`) — or none. */
  due?: string | null;
  /** «6 Übungen · zuletzt vor 2 Tagen», or what it trains while it was never started. */
  metaOf(plan: TrainingPlanRecord): string;
  /** The groups that stand as dots; none where the line names them. */
  groupsOf(plan: TrainingPlanRecord): readonly MuscleGroup[];
  /** Today's ended workouts, in the order they began (`sessionsOn`). */
  today?: readonly DayWorkout[];
  onClose(): void;
  onChoosePlan(plan: TrainingPlanRecord): void;
  onFreeSession(): void;
  /** Opens one of today's ended workouts. */
  onOpenWorkout?(sessionId: string): void;
}) {
  const t = useT();
  const [rating, setRating] = useState(false);
  if (open && date && rating) {
    return <SixPackSheet date={date} saved={saved} onClose={() => { setRating(false); onClose(); }} />;
  }
  return (
    <Sheet open={open} title={t('plans.chooser.title')} onClose={onClose}>
      <div className="plan-chooser">
        {plans.map((plan) => {
          const groups = groupsOf(plan);
          return (
            <button key={plan.id} type="button" className="plan-choice" data-plan={plan.id} onClick={() => onChoosePlan(plan)}>
              <span className="plan-choice__text">
                {plan.id === due ? <span className="plan-choice__due">{t('plans.chooser.due')}</span> : null}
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
                <PlayIcon size={18} />
              </span>
            </button>
          );
        })}
        {date && <SixPackChoice saved={saved} onOpen={() => setRating(true)} />}
        <button type="button" className="plan-choice plan-choice--free" onClick={onFreeSession}>
          <span className="plan-choice__text">
            <span className="plan-choice__name">{t('plans.chooser.free')}</span>
            <span className="plan-choice__meta">{t('plans.chooser.freeHint')}</span>
          </span>
          <span className="round-mark" aria-hidden="true">
            <PlusIcon size={18} />
          </span>
        </button>
        {today.length > 0 ? (
          <>
            <h3 className="place__label plan-chooser__label">{t('plans.chooser.today')}</h3>
            <DayWorkoutRows workouts={today} onOpen={onOpenWorkout} />
          </>
        ) : null}
      </div>
    </Sheet>
  );
}
