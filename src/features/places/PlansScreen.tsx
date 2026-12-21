import { settingsRepository } from '../../storage/repositories';
import { SixPackChoice, SixPackSheet } from '../plans/SixPack';
import { Templates } from '../plans/Templates';
import { useCallback, useState, type KeyboardEvent } from 'react';
import type { TrainingPlanRecord } from '../../core/model';
import { LoadFailure, LoadingBlocks } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { CopyIcon, PlayIcon, PlusIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { useToast } from '../../components/Toast';
import { useRowSwipe } from '../../components/rowGestures';
import { useT } from '../../i18n/I18nProvider';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { listExercises } from '../../storage/services/gymService';
import {
  deleteTrainingPlan,
  duplicateTrainingPlan,
  listTrainingPlans,
  planLastStarted,
  restoreTrainingPlan,
} from '../../storage/services/trainingPlanService';
import { MuscleDot } from '../gym/MuscleRows';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { planGroups, planMetaText } from '../plans/planSummary';
import '../plans/plans.css';

/**
 * «Pläne» (WP4 block 4, contract §15, mockup 03): one tap from Home's dock.
 *
 * Every plan is a card: its name, how many exercises it holds and when it
 * was last started, and the groups it trains — each with its dot and its
 * name. **A tap opens the plan, the arrow starts it**, and the sheets
 * beside the arrow make a copy. There is no limit to how many plans there
 * are (O7), and the app brings none of its own (addendum, question 6).
 *
 * **A swipe to the left deletes a plan, and «Rückgängig» brings it back**
 * — the same record, with its id and its dates (D131). Whoever does not
 * swipe deletes a plan on its own screen, or with the delete key on its
 * card (contract §13).
 *
 * The workout a card starts lies over this place, as it lies over Home.
 */
export function PlansScreen({
  onBack,
  onOpenPlan,
  onNewPlan,
}: {
  onBack(): void;
  onOpenPlan(id: string): void;
  onNewPlan(): void;
}) {
  const t = useT();
  const toast = useToast();
  const today = useToday();
  const [rating, setRating] = useState(false);
  const load = useCallback(
    async () => {
      const [plans, last, exercises, settings] = await Promise.all([listTrainingPlans(), planLastStarted(), listExercises(), settingsRepository.get()]);
      return { plans, last, ratings: settings?.sixPackRatings, exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])) };
    },
    [],
  );
  // Whatever writes — a plan put back by «Rückgängig» after its screen has
  // gone, a workout started from a card — the list reads again.
  const version = useDataVersion();
  const { state, reload } = useLoadable(load, [], [version]);
  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined });
  const data = state.status === 'ready' ? state.value : null;
  const plans = data?.plans ?? [];

  const remove = (plan: TrainingPlanRecord) => {
    void deleteTrainingPlan(plan.id)
      .then(() => reload())
      .then(() =>
        toast({
          message: t('plans.deleted', { name: plan.name }),
          action: { label: t('toast.undo'), run: () => void restoreTrainingPlan(plan).then(() => reload()) },
        }),
      )
      .catch(() => undefined);
  };

  const duplicate = (plan: TrainingPlanRecord) => {
    void duplicateTrainingPlan(plan.id, t('plans.editor.duplicateName', { name: plan.name }))
      .then(async (copy) => {
        await reload();
        toast({ message: t('plans.duplicated', { name: copy.name }) });
      })
      .catch(() => undefined);
  };

  const swipe = useRowSwipe({
    onRemove: (index) => {
      const plan = plans[index];
      if (plan) remove(plan);
    },
  });

  const empty = data !== null && plans.length === 0;

  return (
    <>
      <PlaceScreen
        className="plans-place"
        title={t('home.plans')}
        subtitle={empty ? t('plans.lead') : t('plans.leadFilled')}
        onBack={onBack}
      >
        {data === null ? (
          state.status === 'failed' ? (
            <LoadFailure title={t('error.plans.title')} onRetry={reload} />
          ) : (
            <LoadingBlocks heights={[96, 96, 96]} />
          )
        ) : (
          <>
            <ul className="plan-cards" aria-label={t('home.plans')}>
              <li className="plan-card__slot">
                <SixPackChoice card saved={data.ratings?.[today]} onOpen={() => setRating(true)} />
              </li>
              {plans.map((plan, index) => {
                const groups = planGroups(plan, data.exercises);
                const offset = swipe.offset(index);
                return (
                  <li key={plan.id} className="plan-card__slot">
                    <div
                      className="plan-card"
                      data-row
                      data-plan={plan.id}
                      data-swiping={swipe.swiping === index ? '' : undefined}
                      style={offset === 0 ? undefined : { transform: `translateX(${offset}px)` }}
                      {...swipe.row(index)}
                    >
                      <button
                        type="button"
                        className="plan-card__main"
                        onClick={() => onOpenPlan(plan.id)}
                        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
                          if (event.key !== 'Delete' && event.key !== 'Backspace') return;
                          event.preventDefault();
                          remove(plan);
                        }}
                      >
                        <span className="plan-card__name">{plan.name}</span>
                        <span className="plan-card__meta">{planMetaText(plan, data.last.get(plan.id), today, t)}</span>
                        {groups.length > 0 ? (
                          <span className="plan-card__groups">
                            {groups.map((group) => (
                              <span key={group} className="plan-card__group">
                                <MuscleDot id={group} small />
                                {t(MUSCLE_LABEL_KEYS[group])}
                              </span>
                            ))}
                          </span>
                        ) : null}
                      </button>
                      <span className="plan-card__actions">
                        <button
                          type="button"
                          className="round-mark round-mark--plain"
                          aria-label={t('plans.duplicateNamed', { name: plan.name })}
                          onClick={() => duplicate(plan)}
                        >
                          <CopyIcon size={18} />
                        </button>
                        {plan.exercises.length > 0 ? (
                          <button
                            type="button"
                            className="round-mark round-mark--tint"
                            aria-label={t('plans.startNamed', { name: plan.name })}
                            onClick={() => launcher.startPlan(plan)}
                          >
                            <PlayIcon size={14} />
                          </button>
                        ) : null}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {!empty && <p className="plans-place__hint">{t('plans.swipeHint')}</p>}
            <div className="plans-place__bar plan-template-bar">
              <button type="button" className="plans-place__new" onClick={onNewPlan}>
                <PlusIcon size={18} />
                {t(empty ? 'plans.first' : 'plans.new')}
              </button>
              <Templates plans={plans} onOpen={onOpenPlan} />
            </div>
          </>
        )}
      </PlaceScreen>
      {rating && <SixPackSheet key={today} date={today} saved={data?.ratings?.[today]}
        onClose={() => { setRating(false); void reload(); }} />}
      {launcher.overlay}
    </>
  );
}
