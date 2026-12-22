import { FirstName, useGreeting } from '../../app/firstName';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import type { StreakWeek } from '../../core/streaks';
import { remainingDaysInWeek, weekKeyOf } from '../../core/dates';
import type { AgainstLast } from '../../core/gym/marks';
import type { MuscleGroup } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import { Button, LoadFailure, LoadingBlocks, Sheet, SHEET_INITIAL_FOCUS } from '../../components';
import { ChevronLeftIcon } from '../../components/Icons';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { StageBand } from '../../components/Stage';
import { useBackLayer } from '../../app/backLayer';
import { standOver } from '../../app/beneath';
import { keepDraft, takeDraft } from '../../components/sheetDraft';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { loadGymOverview, loadWorkoutSummary, type WorkoutSummary } from '../../storage/services/gymService';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';
import { loadWeekStreak } from '../../storage/services/trainingWeekService';
import { BodyPicture, litOf, sideShowing, type BodySide, type LitGroup } from '../body/BodyPicture';
import { bodyTone, gainTone } from '../body/tokens';
import { useExerciseNamer } from '../gym/exerciseNames';
import { shownChangeText, shownPerformance, type ShownMuscle } from '../gym/muscleState';
import { suggestPlanName } from '../plans/planSummary';
import { lastSetText, setsText } from './lastTime';
import { useStepText } from './SetRows';
import '../../components/stage.css';
import './workout.css';

/**
 * The workout, once it is finished (block 3b, contract §10,
 * `07-abschluss`): what was done, and whether it was more than last time.
 *
 * ```
 *   the stage: back to the workout, «Training beendet», its name; duration
 *              and sets; «Besser als zuletzt 3 / 4»; the trend of the two
 *              groups that did most of the work; the body with what was trained
 *   a card:    «Heute gegen letztes Mal», one row an exercise: its best set
 *              and one mark
 *   a card:    the week against its target, with one sentence
 *   the bar:   «Als Plan speichern» after a free workout, and «Fertig»
 * ```
 *
 * **Everything here is read when it is shown, and nothing of it is
 * stored**: how an exercise went is the core's to say (`againstLast`), the
 * week and its sentence are `loadWeekStreak()`'s, and the trends are the
 * figures Home shows a moment later, from the same place.
 *
 * **Green stands where something was better, and nothing else has a
 * colour** — in the rows and on the body alike. «weniger» is said in the
 * words' own grey: one weak evening is no finding (D259), and no figure is
 * printed for it.
 *
 * **The body shows this workout, and Home's the trend** (D273): a group is
 * green where one of its exercises went better than last time, all of it
 * where the exercise is chiefly the group's own (`gainTone`); what was
 * trained beside is the figure's own surface, and the rest steps back. The
 * two can differ — a good evening is no rise yet — so the lines that say
 * how the groups stand are headed «Trend».
 *
 * **It is a picture** (D235, D238): the still, and over it each group cut
 * from the body itself — no second 3D body over the held one of the screen
 * beneath. From the side that shows more of what was better, and where
 * nothing was, more of the day's sets (`sideShowing`, D241).
 *
 * **Back leads to the workout again** — the button at its top and the
 * browser's alike: «Beenden» is tapped by accident too. Nothing is undone
 * by that; the next set opens the workout again, as it always did (D137).
 */

interface DoneView {
  summary: WorkoutSummary;
  /** The groups something went better in than last time. */
  better: MuscleGroup[];
  lit: LitGroup[];
  side: BodySide;
  /** The two groups that did most of the work, of those the ones that state a figure. */
  most: ShownMuscle[];
  /** The running week, where the workout lies in it. */
  week: StreakWeek | null;
  /** The streak counts this week alone: it begins, and goes on from nothing. */
  begins: boolean;
  /** Days that can still become training days this week; today is none once it holds a workout (D250). */
  daysLeft: number;
}

export function WorkoutDone({
  sessionId,
  name,
  free,
  onBack,
  onClose,
}: {
  sessionId: string;
  /** The workout's name: the plan's, or «Freies Training». */
  name: string;
  /** A free workout: it can be saved as a plan. */
  free: boolean;
  /** Back to the workout, as it was left. */
  onBack(): void;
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
    const { gained, work } = summary;
    const better = summary.trained.filter((id) => gained[id] !== undefined);
    const lit = summary.trained.flatMap((id) => litOf({ id, ...(gained[id] === undefined ? bodyTone('holding', null) : gainTone(gained[id])) }) ?? []);
    // What was better is to be seen: its side, where there is any.
    const side = sideShowing(better.length === 0 ? work : Object.fromEntries(better.map((id) => [id, work[id] ?? 0])));
    const most = shown
      .sort((a, b) => (summary.work[b.muscle] ?? 0) - (summary.work[a.muscle] ?? 0))
      .slice(0, 2)
      .filter((entry) => entry.change !== null);
    const week = streak.thisWeek;
    const trainedToday = overview.sixPackRating !== undefined || overview.sets.some(({ date }) => date === overview.today);
    return {
      summary,
      better,
      lit,
      side,
      most,
      week: week !== null && week.weekKey === weekKeyOf(summary.session.date) ? week : null,
      begins: streak.current === 1,
      daysLeft: remainingDaysInWeek(overview.today) - (trainedToday ? 1 : 0),
    };
  }, [sessionId]);
  const { state, reload } = useLoadable(load, [sessionId]);
  const view = state.status === 'ready' ? state.value : null;
  const now = useToday();

  useBackLayer(true, onBack);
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
  /** The one mark at the end of an exercise's row. */
  const saysText = (says: AgainstLast, unit: WeightUnit): string => {
    if (says.kind !== 'record' && says.kind !== 'better') return t(`done.says.${says.kind}`);
    const step = says.by === null ? null : stepText(says.by, unit);
    if (says.kind === 'better') return step ?? t('done.says.better');
    return step === null ? t('workout.mark.record') : t('workout.mark.recordBy', { step });
  };

  /** How many training days are left (D250: a day counts once), in a word as the draft writes it (mockup 07); a figure beyond six. */
  const leftWord = (left: number): string | number =>
    left >= 2 && left <= 6 ? t(`done.week.count.${left as 2 | 3 | 4 | 5 | 6}`) : left;
  /** One sentence, and it promises nothing the week has no days left for. */
  const weekSentence = ({ begins, daysLeft }: DoneView, week: StreakWeek): string => {
    const streak = t(begins ? 'done.streak.begins' : 'done.streak.goesOn');
    if (week.standing === 'full') {
      return greeting ? t('done.week.named', { name: greeting, streak }) : t('done.week.full', { streak });
    }
    if (week.standing === 'held') {
      const left = week.target - week.trainings;
      if (left > daysLeft) return t('done.week.held', { streak });
      return left === 1 ? t('done.week.heldOne', { streak }) : t('done.week.heldMany', { count: leftWord(left), streak });
    }
    if (week.paused) return t('done.week.paused');
    const left = week.heldFrom - week.trainings;
    if (left > daysLeft) return t('done.week.over');
    return left === 1 ? t('done.week.openOne') : t('done.week.openMany', { count: leftWord(left) });
  };

  const summary = view?.summary ?? null;
  const side = view?.side ?? 'front';
  const groups = (of: readonly MuscleGroup[] = []) => of.map((muscle) => t(MUSCLE_LABEL_KEYS[muscle])).join(', ');

  return (
    <div className="workout workout--done" ref={root} role="dialog" aria-modal="true" aria-label={t('done.label')} tabIndex={-1}>
      <div className="place__scroll workout__scroll" data-scroll-port aria-busy={state.status === 'loading'}>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <header className="done-stage">
          {/* What was better today is green, what was trained beside it plain,
              the rest steps back. In words, for whoever cannot see it. */}
          <div
            className="done-stage__body"
            role="img"
            aria-label={[
              t('done.body', { groups: groups(summary?.trained) }),
              ...(view && view.better.length > 0 ? [t('done.body.better', { groups: groups(view.better) })] : []),
            ].join(' ')}
            data-side={side}
          >
            <BodyPicture side={side} lit={view?.lit ?? []} rest />
          </div>
          <div className="done-stage__bar">
            <button type="button" className="stage-button" onClick={onBack} aria-label={t('done.back')}>
              <ChevronLeftIcon size={22} />
            </button>
            <p className="done-stage__label">{t('done.label')}</p>
          </div>
          <div className="done-stage__col">
            <h1 className="done-stage__name">{name}</h1>
            {summary === null ? null : (
              <dl className="done-metrics">
                {/* A duration nobody knows is left out, and so is a comparison without a last time. */}
                {summary.minutes === null ? null : (
                  <div className="done-metric" data-metric="duration">
                    <dt className="done-stage__label">{t('done.duration')}</dt>
                    <dd className="done-metric__figure">
                      {summary.minutes}
                      <small> {t('done.minutes')}</small>
                    </dd>
                  </div>
                )}
                <div className="done-metric" data-metric="sets">
                  <dt className="done-stage__label">{t('done.sets')}</dt>
                  <dd className="done-metric__figure">{summary.sets}</dd>
                </div>
                {summary.against.of > 0 ? (
                  <div className="done-metric" data-metric="better">
                    <dt className="done-stage__label">{t('done.better')}</dt>
                    <dd className="done-metric__figure" data-up={summary.against.better > 0 ? '' : undefined}>
                      <span aria-hidden="true">
                        {summary.against.better}
                        <small> / {summary.against.of}</small>
                      </span>
                      <span className="visually-hidden">
                        {t(summary.against.of === 1 ? 'done.betterOf.one' : 'done.betterOf', {
                          count: summary.against.better,
                          of: summary.against.of,
                        })}
                      </span>
                    </dd>
                  </div>
                ) : null}
              </dl>
            )}
            {view && view.most.length > 0 ? (
              <div className="done-stage__most">
                <h2 className="done-stage__label">{t('done.trend')}</h2>
                {view.most.map((entry) => (
                  <p key={entry.muscle} data-muscle={entry.muscle}>
                    {t(MUSCLE_LABEL_KEYS[entry.muscle])}{' '}
                    {entry.state === 'holding' ? t(MUSCLE_STATE_KEYS.holding) : shownChangeText(entry.change, language)}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </header>

        <div className="workout__body">
          {state.status === 'failed' ? (
            <LoadFailure title={t('error.workout.title')} onRetry={reload} />
          ) : view === null || summary === null ? (
            state.status === 'loading' ? <LoadingBlocks heights={[200, 110]} /> : null
          ) : (
            <>
              <section className="card done-against" aria-labelledby="done-against">
                <h2 className="done-against__title" id="done-against">
                  {/* Without a last time in any row there is nothing it was against. */}
                  {t(summary.against.of === 0 ? 'done.exercises' : summary.session.date === now ? 'done.against' : 'done.against.day')}
                </h2>
                <ul className="done-exercises">
                  {summary.exercises.map(({ exerciseId, name: known, sets, best, says }) => {
                    const unit = best?.set.weightUnit ?? weights.unit;
                    return (
                      <li key={exerciseId} className="done-exercise" data-exercise={exerciseId}>
                        <span className="done-exercise__name">{namer.name(exerciseId, known)}</span>
                        <span className="done-exercise__set">
                          {best === null ? setsText(sets, t) : lastSetText(best.loadType, best.set, unit, words)}
                        </span>
                        {says === null ? null : (
                          <span className="done-exercise__says" data-says={says.kind}>
                            {says.kind === 'better' && says.by !== null ? (
                              <span className="visually-hidden">{t('workout.mark.better')} </span>
                            ) : null}
                            {saysText(says, unit)}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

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
                  <p className="done-week__text">{weekSentence(view, view.week)}</p>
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
