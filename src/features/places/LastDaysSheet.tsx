import { useCallback, useEffect, useState } from 'react';
import type { DateKey } from '../../core/dates';
import type { TrainingPlanRecord } from '../../core/model';
import { LoadFailure, LoadingBlocks, Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { PlayIcon, PlusIcon } from '../../components/Icons';
import { formatWeekdayDate, formatWeekdayShort } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { listExercises, loadLastDays, workoutRuns, type LastDay } from '../../storage/services/gymService';
import { byLastStarted, listTrainingPlans, planLastStarted, planLastWorkouts } from '../../storage/services/trainingPlanService';
import { DayWorkoutRows } from '../gym/DayWorkoutRows';
import { MuscleDot } from '../gym/MuscleRows';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { planCountText, planGroups } from '../plans/planSummary';
import { SixPackChoice, SixPackSheet } from '../plans/SixPack';
import '../plans/plans.css';

/**
 * «Letzte 7 Tage» (block 5, K11; the owner's answer to question 18, mockup
 * 12): the one way to a day that is not today — to log a workout that was
 * forgotten, and to correct one that is there.
 *
 * Seven marks, one for each of the seven days before today, the oldest
 * first; today is not among them, for today's workout is started on Home.
 * A day with a workout carries a dot, and its name says how many it has.
 * Under the marks stands the chosen day: **each of its workouts as a row,
 * in the order they began** (D250) — a tap opens it, to look at and to
 * correct — and beneath them, or alone on a day without one, the plans and
 * the free workout, to log another now. **A choice goes through the one
 * decision of every start** (`useTrainingLauncher`, D250): where a workout
 * of the day runs — a set, and never ended (`workoutRuns`) — that one is
 * continued, and the workout says so («An diesem Tag läuft schon ein
 * Training»); only where none runs does the choice begin a workout of its
 * own. The words over the choices say the same before the tap: «Noch ein
 * Training» only where none runs, and where one does, that a choice
 * continues it and another begins after «Beenden». **The Sixpack-Workout
 * stands among them** and is rated on a sheet over this one: it is training
 * of the day like any other, and a forgotten one leaves the core waiting.
 *
 * Whether a day may be written is the write rule's answer for that day
 * (`loadLastDays`, D133): a day before the app was set up cannot be, and
 * says why. The sheet decides nothing of it.
 *
 * Choosing writes nothing. The workout opens as a layer over the settings
 * — the sheet goes as it does — and is the workout of the chosen day, not
 * of today: it says so in its header.
 */
export function LastDaysSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const version = useDataVersion();
  const load = useCallback(async () => {
    const [days, plans, last, workouts, exercises] = await Promise.all([
      loadLastDays(today),
      listTrainingPlans(),
      planLastStarted(),
      planLastWorkouts(),
      listExercises(),
    ]);
    return {
      days,
      // A plan without an exercise has nothing to start.
      plans: byLastStarted(
        plans.filter((plan) => plan.exercises.length > 0),
        last,
        workouts,
      ),
      exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])),
    };
  }, [today]);
  const { state, reload } = useLoadable(load, [today], [version]);
  const data = state.status === 'ready' ? state.value : null;

  /** The chosen day: yesterday, until another is tapped. */
  const [chosen, setChosen] = useState<DateKey | null>(null);
  /** Whether the chosen day's Sixpack-Workout is being rated, on a sheet over this one. */
  const [rating, setRating] = useState(false);
  useEffect(() => {
    setRating(false);
    if (open) setChosen(null);
  }, [open]);
  const days = data?.days ?? [];
  const day: LastDay | null = days.find((entry) => entry.date === chosen) ?? days[days.length - 1] ?? null;

  const launcher = useTrainingLauncher({ date: day?.date ?? today, onClosed: () => undefined });

  const startPlan = (plan: TrainingPlanRecord) => {
    onClose();
    launcher.startPlan(plan);
  };
  const startFree = () => {
    onClose();
    launcher.startFree();
  };
  const openWorkout = (sessionId: string) => {
    onClose();
    launcher.start(sessionId);
  };


  return (
    <>
      <Sheet open={open} title={t('lastDays.title')} onClose={onClose}>
        <div className="last-days" data-day={day?.date ?? ''}>
          {data === null || day === null ? (
            state.status === 'failed' ? (
              <LoadFailure title={t('error.lastDays.title')} onRetry={reload} />
            ) : (
              <LoadingBlocks heights={[64, 120]} />
            )
          ) : (
            <>
              <p className="last-days__hint">{t('lastDays.hint')}</p>
              <div className="last-days__grid" role="group" aria-label={t('lastDays.days')}>
                {days.map((entry) => {
                  const said = formatWeekdayDate(language, entry.date);
                  // A Sixpack-Workout is training of the day like any other.
                  const count = entry.workouts.length + (entry.sixPack === undefined ? 0 : 1);
                  return (
                    <button
                      key={entry.date}
                      type="button"
                      className="last-days__day"
                      data-date={entry.date}
                      data-has={count > 0 ? '' : undefined}
                      aria-pressed={entry.date === day.date}
                      aria-label={
                        count === 0
                          ? said
                          : count === 1
                            ? t('lastDays.day.with', { date: said })
                            : t('lastDays.day.withMany', { date: said, count })
                      }
                      onClick={() => setChosen(entry.date)}
                    >
                      <span className="last-days__chip" aria-hidden="true">
                        <small>{formatWeekdayShort(language, entry.date)}</small>
                        <b>{Number(entry.date.slice(8, 10))}</b>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="last-days__hint">{t('lastDays.dot')}</p>

              <h3 className="place__label last-days__label">{formatWeekdayDate(language, day.date)}</h3>
              {day.workouts.length > 0 || day.writable ? (
                <div className="plan-chooser">
                  <DayWorkoutRows workouts={day.workouts} onOpen={openWorkout} />
                  {day.writable ? (
                    <>
                      {day.workouts.length > 0 ? (
                        <p className="place__label plan-chooser__label">
                          {t(day.workouts.some(workoutRuns) ? 'lastDays.continues' : 'lastDays.another')}
                        </p>
                      ) : null}
                      {data.plans.map((plan) => {
                        const groups = planGroups(plan, data.exercises);
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            className="plan-choice"
                            data-plan={plan.id}
                            onClick={() => startPlan(plan)}
                          >
                            <span className="plan-choice__text">
                              <span className="plan-choice__name">{plan.name}</span>
                              <span className="plan-choice__meta">{planCountText(plan.exercises.length, t)}</span>
                            </span>
                            <span className="plan-choice__dots" aria-hidden="true">
                              {groups.map((group) => (
                                <MuscleDot key={group} id={group} small />
                              ))}
                            </span>
                            <span className="visually-hidden">
                              {groups.map((group) => t(MUSCLE_LABEL_KEYS[group])).join(', ')}
                            </span>
                            <span className="round-mark round-mark--tint" aria-hidden="true">
                              <PlayIcon size={18} />
                            </span>
                          </button>
                        );
                      })}
                      <SixPackChoice day="said" saved={day.sixPack} onOpen={() => setRating(true)} />
                      <button type="button" className="plan-choice plan-choice--free" data-free onClick={startFree}>
                        <span className="plan-choice__text">
                          <span className="plan-choice__name">{t('lastDays.free')}</span>
                        </span>
                        <span className="round-mark" aria-hidden="true">
                          <PlusIcon size={18} />
                        </span>
                      </button>
                    </>
                  ) : (
                    <p className="last-days__closed" role="status">
                      {t('lastDays.closed')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="last-days__closed" role="status">
                  {t(day.configured ? 'lastDays.closed' : 'lastDays.beforeSetup')}
                </p>
              )}
            </>
          )}
        </div>
      </Sheet>
      {open && rating && day ? <SixPackSheet date={day.date} saved={day.sixPack} onClose={() => setRating(false)} /> : null}
      {launcher.overlay}
    </>
  );
}
