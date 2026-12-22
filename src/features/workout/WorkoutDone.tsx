import { FirstName, useGreeting } from '../../app/firstName';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import type { StreakWeek } from '../../core/streaks';
import { weekKeyOf } from '../../core/dates';
import type { MarkBy } from '../../core/gym/marks';
import type { WeightUnit } from '../../core/gym/weight';
import { Button, LoadFailure, LoadingBlocks, Sheet, SHEET_INITIAL_FOCUS } from '../../components';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { StageBand } from '../../components/Stage';
import { standOver } from '../../app/beneath';
import { keepDraft, takeDraft } from '../../components/sheetDraft';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useLoadable } from '../../app/useLoadable';
import { useWeights } from '../../app/useWeights';
import { loadGymOverview, loadWorkoutSummary, type DayRecord, type WorkoutSummary } from '../../storage/services/gymService';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';
import { loadWeekStreak } from '../../storage/services/trainingWeekService';
import { toBodyVisuals } from '../body/bodyVisuals';
import { BodyPicture, litOf, sideShowing, type LitGroup } from '../body/BodyPicture';
import { useExerciseNamer } from '../gym/exerciseNames';
import { shownChangeText, shownPerformance, type ShownMuscle } from '../gym/muscleState';
import { enteredSetText } from '../gym/setText';
import { suggestPlanName } from '../plans/planSummary';
import { useStepText } from './SetRows';
import '../../components/stage.css';
import './workout.css';

/**
 * The workout, once it is finished (block 3b, contract §10,
 * `07-abschluss`): what was done today, said once.
 *
 * ```
 *   the stage: «Training beendet», the workout's name; duration, sets and
 *              records; how the two groups that did most of the work stand
 *              now; the body with what was trained today
 *   a card:    the records, one row an exercise
 *   a card:    the week against its target, with one sentence
 *   the bar:   «Als Plan speichern» after a free workout, and «Fertig»
 * ```
 *
 * **Everything here is read when it is shown, and nothing of it is
 * stored**: the records are K1's (`dayRecord`), the week and its sentence
 * `loadWeekStreak()`'s, the body's tones the states of today
 * (`shownPerformance`, `bodyTone`) — the same figures Home shows a moment
 * later, from the same places.
 *
 * **The body is a picture** (D235, D238): the still, in the tone a body
 * takes beside a chosen group, and over it each group trained today in the
 * tone of its state — no second 3D body over the held one of the screen
 * beneath. From the back where more of the day's sets went to groups that
 * face away (`sideShowing`, D241).
 *
 * It stands inside the workout's layer: Back closes it like «Fertig».
 */

interface DoneView {
  summary: WorkoutSummary;
  lit: LitGroup[];
  /** The two groups that did most of the work, of those the ones that state a figure. */
  most: ShownMuscle[];
  /** The running week, where the workout lies in it. */
  week: StreakWeek | null;
}

export function WorkoutDone({
  sessionId,
  name,
  free,
  onClose,
}: {
  sessionId: string;
  /** The workout's name: the plan's, or «Freies Training». */
  name: string;
  /** A free workout: it can be saved as a plan. */
  free: boolean;
  onClose(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  const greeting = useGreeting(useContext(FirstName));
  const namer = useExerciseNamer();
  const stepText = useStepText();
  const root = useRef<HTMLDivElement>(null);

  const load = useCallback(async (): Promise<DoneView | null> => {
    const [summary, overview, streak] = await Promise.all([
      loadWorkoutSummary(sessionId),
      loadGymOverview(),
      loadWeekStreak(),
    ]);
    if (!summary) return null;
    const trained = new Set(summary.trained);
    const shown = shownPerformance(overview.status).muscles.filter((entry) => trained.has(entry.muscle));
    const lit = toBodyVisuals(shown)
      .filter((visual) => trained.has(visual.id))
      .flatMap((visual) => litOf(visual) ?? []);
    const most = shown
      .sort((a, b) => (summary.work[b.muscle] ?? 0) - (summary.work[a.muscle] ?? 0))
      .slice(0, 2)
      .filter((entry) => entry.change !== null);
    const week = streak.thisWeek;
    return {
      summary,
      lit,
      most,
      week: week !== null && week.weekKey === weekKeyOf(summary.session.date) ? week : null,
    };
  }, [sessionId]);
  const { state, reload } = useLoadable(load, [sessionId]);
  const view = state.status === 'ready' ? state.value : null;

  useEffect(() => {
    // The closing is the workout's layer now: it is what stands (D244).
    const leave = standOver(() => root.current);
    root.current?.focus({ preventScroll: true });
    return leave;
  }, []);

  /* «Als Plan speichern»: a name, and the exercises of today in their order. */
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [planName, setPlanName] = useState('');
  const [problem, setProblem] = useState<'missing' | 'failed' | null>(null);
  const draftKey = `done-plan:${sessionId}`;
  const openSaving = () => {
    const kept = takeDraft<string>(draftKey);
    setPlanName(kept ?? '');
    setProblem(null);
    setSaving(true);
    // Named after what was trained — a suggestion: what is typed stands.
    if (kept !== null) return;
    void suggestPlanName(view?.summary.exercises ?? [], t)
      .then((name) => setPlanName((typed) => typed || name))
      .catch(() => undefined);
  };
  /** The write is on its way: Enter and the button together are one plan. */
  const storingPlan = useRef(false);
  const savePlan = () => {
    const exercises = view?.summary.exercises ?? [];
    if (planName.trim() === '') {
      setProblem('missing');
      return;
    }
    if (storingPlan.current) return;
    storingPlan.current = true;
    void createTrainingPlan({ name: planName, exercises })
      .then(
        () => {
          setSaving(false);
          setSaved(true);
        },
        () => setProblem('failed'),
      )
      .finally(() => {
        storingPlan.current = false;
      });
  };

  const words = { t, weights };
  const recordText = (record: DayRecord, unit: WeightUnit): string =>
    enteredSetText(
      {
        loadType: record.loadType,
        weightGrams: record.set.weightGrams,
        reps: record.set.reps,
        ...(record.set.seconds === undefined ? {} : { seconds: record.set.seconds }),
        unit,
      },
      words,
    );
  /** The step at the row's end: with its unit, where the row has the room. */
  const byText = (by: MarkBy, unit: WeightUnit): string =>
    by.what === 'reps'
      ? t(by.reps === 1 ? 'workout.step.repsLongOne' : 'workout.step.repsLong', { count: by.reps })
      : stepText(by, unit);

  /** How many training days are left (D250: a day counts once), in a word as the draft writes it (mockup 07); a figure beyond six. */
  const leftWord = (left: number): string | number =>
    left >= 2 && left <= 6 ? t(`done.week.count.${left as 2 | 3 | 4 | 5 | 6}`) : left;
  const weekSentence = (week: StreakWeek): string => {
    if (week.standing === 'full') {
      return greeting ? t('done.week.named', { name: greeting }) : t('done.week.full');
    }
    if (week.standing === 'held') {
      const left = week.target - week.trainings;
      return left === 1 ? t('done.week.heldOne') : t('done.week.heldMany', { count: leftWord(left) });
    }
    if (week.paused) return t('done.week.paused');
    const left = week.heldFrom - week.trainings;
    return left === 1 ? t('done.week.openOne') : t('done.week.openMany', { count: leftWord(left) });
  };

  const summary = view?.summary ?? null;
  const side = summary ? sideShowing(summary.work) : 'front';
  const groups = summary ? summary.trained.map((muscle) => t(MUSCLE_LABEL_KEYS[muscle])).join(', ') : '';

  return (
    <div className="workout workout--done" ref={root} role="dialog" aria-modal="true" aria-label={t('done.label')} tabIndex={-1}>
      <div className="place__scroll workout__scroll" data-scroll-port aria-busy={state.status === 'loading'}>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <header className="done-stage">
          {/* The body with what was trained today: those groups carry their
              state, the rest steps back. In words, for whoever cannot see it. */}
          <div className="done-stage__body" role="img" aria-label={t('done.body', { groups })} data-side={side}>
            <BodyPicture side={side} lit={view?.lit ?? []} rest />
          </div>
          <div className="done-stage__col">
            <p className="done-stage__label">{t('done.label')}</p>
            <h1 className="done-stage__name">{name}</h1>
            <dl className="done-metrics">
              <div className="done-metric" data-metric="duration">
                <dt className="done-stage__label">{t('done.duration')}</dt>
                <dd className="done-metric__figure">
                  {summary === null || summary.minutes === null ? (
                    '–'
                  ) : (
                    <>
                      {summary.minutes}
                      <small> {t('done.minutes')}</small>
                    </>
                  )}
                </dd>
              </div>
              <div className="done-metric" data-metric="sets">
                <dt className="done-stage__label">{t('done.sets')}</dt>
                <dd className="done-metric__figure">{summary === null ? '–' : summary.sets}</dd>
              </div>
              <div className="done-metric" data-metric="records">
                <dt className="done-stage__label">{t('done.records')}</dt>
                <dd className="done-metric__figure" data-up={summary !== null && summary.records.length > 0 ? '' : undefined}>
                  {summary === null ? '–' : summary.records.length}
                </dd>
              </div>
            </dl>
            {view && view.most.length > 0 ? (
              <p className="done-stage__most">
                {view.most.map((entry) => (
                  <span key={entry.muscle} data-muscle={entry.muscle}>
                    {t(MUSCLE_LABEL_KEYS[entry.muscle])}{' '}
                    {entry.state === 'holding' ? t(MUSCLE_STATE_KEYS.holding) : shownChangeText(entry.change, language)}
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        </header>

        <div className="workout__body">
          {state.status === 'failed' ? (
            <LoadFailure title={t('error.workout.title')} onRetry={reload} />
          ) : view === null || summary === null ? (
            state.status === 'loading' ? <LoadingBlocks heights={[120, 110]} /> : null
          ) : (
            <>
              {summary.records.length > 0 ? (
                <section className="card done-records" aria-label={t('done.records')}>
                  {summary.records.map((record) => {
                    const unit = record.set.weightUnit ?? weights.unit;
                    return (
                      <div key={record.exerciseId} className="done-record" data-exercise={record.exerciseId}>
                        <span className="done-record__name">
                          {namer.name(record.exerciseId, record.name)}
                          <span className="done-record__set">{t('done.record', { set: recordText(record, unit) })}</span>
                        </span>
                        {record.by ? <span className="done-record__by">{byText(record.by, unit)}</span> : null}
                      </div>
                    );
                  })}
                </section>
              ) : null}

              {view.week ? (
                <section className="card done-week" aria-label={t('home.week')}>
                  <div className="done-week__head">
                    <h2 className="done-week__title">{t('home.week')}</h2>
                    <p className="done-week__count">
                      {view.week.trainings}
                      <span className="done-week__of">{t('home.weekOf', { target: view.week.target })}</span>
                    </p>
                  </div>
                  <span className="done-week__bar" aria-hidden="true">
                    {Array.from({ length: view.week.target }, (_, index) => (
                      <i key={index} data-on={index < view.week!.trainings ? '' : undefined} />
                    ))}
                  </span>
                  <p className="done-week__text">{weekSentence(view.week)}</p>
                </section>
              ) : null}
            </>
          )}
        </div>
        </div>
      </div>

      <StageBand />

      <div className="workout__bar done__bar">
        {free && summary !== null && summary.exercises.length > 0 ? (
          saved ? (
            <p className="done__saved" role="status">
              {t('done.planSaved')}
            </p>
          ) : (
            <Button variant="secondary" block onClick={openSaving}>
              {t('done.savePlan')}
            </Button>
          )
        ) : null}
        <Button variant="primary" block onClick={onClose}>
          {t('done.finish')}
        </Button>
      </div>

      <Sheet
        open={saving}
        title={t('done.savePlan')}
        onClose={() => setSaving(false)}
        // Back keeps the name for the next opening; every other way out discards it.
        onBack={() => keepDraft(draftKey, planName)}
        footer={
          <Button variant="primary" block onClick={savePlan}>
            {t('done.plan.save')}
          </Button>
        }
      >
        <form
          className="done-plan"
          onSubmit={(event) => {
            event.preventDefault();
            savePlan();
          }}
        >
          <input
            {...SHEET_INITIAL_FOCUS}
            className="field"
            aria-label={t('plans.editor.name')}
            placeholder={t('plans.editor.name')}
            value={planName}
            maxLength={60}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(event) => {
              setProblem(null);
              setPlanName(event.target.value);
            }}
          />
          <p className="done-plan__hint">{t('done.plan.hint')}</p>
          <p className="done-plan__problem" role="status">
            {problem === 'missing' ? t('done.plan.missing') : problem === 'failed' ? t('done.plan.failed') : null}
          </p>
        </form>
      </Sheet>
    </div>
  );
}
