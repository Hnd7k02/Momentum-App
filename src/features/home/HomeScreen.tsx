import {AreaHeader} from './AreaHeader'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { LoadFailure, LoadingBlocks } from '../../components';
import { MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { BarbellIcon, ChevronLeftIcon, ChevronRightIcon, ListIcon, PlayIcon } from '../../components/Icons';
import { StageBand } from '../../components/Stage';
import { useToast, useToastLift } from '../../components/Toast';
import { formatDayAndMonth } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { loadWeekStreak } from '../../storage/services/trainingWeekService';
import { loadRunningWorkout } from '../../storage/services/gymService';
import { loadPauseSwitch, switchPauseOff, switchPauseOn } from '../../storage/services/pauseService';
import { BodyStage } from '../gym/BodyStage';
import { MuscleRows, lastTrainedText } from '../gym/MuscleRows';
import { muscleGap, muscleGapText } from '../gym/muscleGap';
import { shownChangeText } from '../gym/muscleState';
import { useGymOverview } from '../gym/useGymHistory';
import { useMuscleLayers } from '../gym/useMuscleLayers';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { BodyReadout, bodyMeasure, isMeasuring } from '../measure';
import { homeRows } from './homeRows';
import { muscleCounts, muscleCountText } from './muscleCounts';
import { HOME_STREAK_WEEKS, streakMarks } from './streakMarks';
import '../../components/stage.css';
import '../gym/muscles.css';
import './home.css';

/**
 * Home (WP4 blocks 1a and 2b, contract §8, §15, `final-home`): where the
 * app opens, and the one place every other is reached from.
 *
 * ```
 *   the stage: «Gym» and «Food», the settings, the figures, the body
 *   the card «Muskelgruppen»: what got better, fell back and is overdue
 *   the dock: Pläne · Training starten · Hall of Fame
 * ```
 *
 * **The stage runs behind the status bar** (K13). It is the icon's violet
 * from the top of the display to a rounded foot; the status bar's text is
 * white on it, and once the page has moved the band behind the status bar
 * keeps it on violet (`StageBand`).
 *
 * **It answers at a glance what got better, what fell back and what is
 * overdue**: the stage counts the groups of each state beside the body, in
 * the body's own tones, and the card has a row for each answer
 * (`homeRows`).
 *
 * **It shows today's data by the one rule.** The trend, the counts and the
 * rows are the core's (`core/gym/state.ts`), the very ones «Alle
 * Muskelgruppen» and a group's detail show. **The week is the week's own**
 * (K4, D127, block 2b): its workouts against the target in force on its
 * Monday, and the streak with its last weeks — both from `loadWeekStreak`,
 * derived on every load.
 *
 * **The body is there before its history** (D182): the stage stands from
 * the first render with the still where the body will stand, and the
 * viewer's code and the model load beside the history. «Training starten»
 * is a plain button in the dock and can be tapped before any of it has
 * arrived.
 *
 * **A tap on a muscle or on a row opens the group's detail** (D185,
 * contract §9): the camera brings the group to the middle of the stage,
 * the figures make room, and the sheet rises over it. The body's box is as
 * wide as the stage for that — at rest it stands shifted to the right, a
 * move of a finished picture that draws no frame.
 */
export function HomeScreen({
  resume = false,
  onFood,
  onOpenSettings,
  onOpenPlans,
  onOpenAchievements,
  onOpenMuscles,
}: {
  resume?: boolean;
  onFood(): void;
  onOpenSettings(): void;
  onOpenPlans(): void;
  onOpenAchievements(): void;
  /** «Alle 10»: Muskelgruppen with all ten rows. */
  onOpenMuscles(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const version = useDataVersion();
  // The measuring display counts from here (D181): the screen is open.
  // During the first render, before the body below is asked for.
  useState(() => {
    if (isMeasuring()) bodyMeasure.opened(performance.now());
    return null;
  });

  const { overview, latestSession, loading, failed, reload } = useGymOverview();

  // The weeks and whether a workout of today is running — it has a set and
  // was not ended (D129, block 3a). The dock's word (`loadRunningWorkout`)
  // is built on the function its tap reads (`runningSessionOn`, D250): read
  // again after every committed write, and derived from what is stored each
  // time.
  const loadFacts = useCallback(
    async () => ({
      streak: await loadWeekStreak(today),
      running: (await loadRunningWorkout(today))?.sessionId,
      // A pause that runs is said on Home, with since when (O10b, D240).
      pause: (await loadPauseSwitch(today)).running,
    }),
    [today],
  );
  // A widget that resumes a workout asks storage first, never what stood here before.
  const { state: factsState } = useLoadable(loadFacts, [today], [version], resume ? undefined : 'home.facts');
  const facts = factsState.status === 'ready' ? factsState.value : null;

  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined });

  const pendingResume = useRef(resume);
  useEffect(() => {
    if (!pendingResume.current || !facts) return;
    pendingResume.current = false;
    // Never use start() without an id here. That would create a new draft.
    if (facts.running && !launcher.open) launcher.start(facts.running);
  }, [facts, launcher.open, launcher.start]);

  // «Beenden» on the pause's card: the pause ends with yesterday, and the
  // same tap can be taken back — switched on again the same day, it is the
  // same pause (`pauseService`). The card follows what is stored.
  const toast = useToast();
  const endPause = () => {
    void switchPauseOff(today)
      .then(() =>
        toast({
          message: t('home.pause.ended'),
          action: { label: t('toast.undo'), run: () => void switchPauseOn('today', today).catch(() => undefined) },
        }),
      )
      .catch(() => undefined);
  };

  const { shown, analytics, views, selected, open, layers } = useMuscleLayers({
    overview,
    onStartTraining: () => launcher.start(),
  });

  // The toast stands above the dock.
  useToastLift(launcher.open ? null : 'calc(var(--dock-height) + var(--space-4))');

  const trend = shown && shown.trend !== null ? shown.trend : null;
  const trendText = shown ? shownChangeText(shown.change, language) : null;
  const counts = shown ? muscleCounts(shown.muscles).map((entry) => ({ ...entry, text: muscleCountText(entry, t) })) : [];
  const streak = facts?.streak ?? null;
  const week = streak?.thisWeek ?? null;
  // A streak has begun once a week was held: before, there is none to show.
  const marks = streak?.weeks.some((entry) => entry.standing !== 'open') ? streakMarks(streak) : null;
  const paused = marks ? marks.filter((mark) => mark.paused && mark.standing === 'open').length : 0;
  const detail = selected !== null;
  const rows = analytics ? homeRows(analytics) : null;
  // Where a group has a figure or waits, its row says it and nothing is missing.
  const gap = overview && !rows?.length ? muscleGap(overview, latestSession, today) : null;
  const gapText = gap ? muscleGapText(gap, { t, language, today }) : null;
  // Until the body has a first colour the stage says that — before the
  // first workout also what it takes; from then on the card does.
  const uncoloured = gap !== null && gap.kind !== 'longAgo';
  const first = gap?.kind === 'never';
  // «vor 28 Tagen» stays on one line of the narrow column.
  const lastWorkout = shown && !gap ? lastTrainedText(latestSession, today, t)?.replace(/ /g, '\u00A0') : null;

  return (
    <div className="place home">
      <div className="place__scroll home__scroll" data-scroll-port aria-busy={loading || undefined}>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <section
          className="muscle-stage home-stage"
          aria-label={t('app.name')}
          data-body-stage
          data-detail={detail ? '' : undefined}
        >
          {/* First in the document as on the screen: the title and the way
              to Food are what a keyboard and a screen reader meet before
              the buttons of the body. */}
          <AreaHeader change={onFood} settings={onOpenSettings}/>

          <BodyStage
            className="muscle-stage__body"
            risesInCloseUp
            muscles={shown?.muscles ?? null}
            views={views}
            selected={selected}
            onSelect={open}
          />

          {/* Under a group's detail the stage is the body's alone; the way
              back is drawn where the draft shows it (`muscles.css`). */}
          {detail ? (
            <span className="muscle-stage__back" aria-hidden="true">
              <ChevronLeftIcon size={22} />
            </span>
          ) : null}

          {/* The figures (contract §8): a label and the value, parted by a
              fine line. A state's colour stands on the stage only in the
              large figure, in mint (addendum §2, rule 2), and in the dots
              before the counts; every small word and number is white, and
              every state is also a word. */}
          <div className="home-figures">
            {uncoloured ? (
              <div className="home-figure" data-figure="trend">
                <span className="home-figure__first">{t('home.first.title')}</span>
                {first ? <span className="home-figure__line">{t('home.first.hint')}</span> : null}
              </div>
            ) : (
              <div className="home-figure" data-figure="trend">
                <span className="home-figure__label">{t('gym.progress.overall')}</span>
                <span className="home-figure__hero" data-state={trend ?? undefined}>
                  {trendText ?? '–'}
                </span>
                {/* Nothing states a figure where too long nobody trained: when it was says why. */}
                <span className="home-figure__line">
                  {trend ? t(MUSCLE_STATE_KEYS[trend]) : lastWorkout ? t('home.lastWorkout', { when: lastWorkout }) : '\u00A0'}
                </span>
              </div>
            )}

            <div className="home-figure" data-figure="week">
              <span className="home-figure__label">{t('home.week')}</span>
              {week ? (
                <>
                  <span className="home-figure__value">
                    {week.trainings}
                    <span className="home-figure__unit">{t('home.weekOf', { target: week.target })}</span>
                  </span>
                  {/* As many pieces as the week's own target (contract §6). */}
                  <span className="home-week" aria-hidden="true">
                    {Array.from({ length: week.target }, (_, index) => (
                      <i key={index} className="home-week__mark" data-full={index < week.trainings ? '' : undefined} />
                    ))}
                  </span>
                </>
              ) : (
                <span className="home-figure__value">–</span>
              )}
            </div>

            {streak && marks ? (
              <div className="home-figure" data-figure="streak">
                <span className="home-figure__label">{t('home.streak')}</span>
                <span className="home-figure__value">
                  {streak.current}
                  <span className="home-figure__unit">
                    {'\u00A0'}
                    {t(streak.current === 1 ? 'home.streakUnitOne' : 'home.streakUnit')}
                  </span>
                </span>
                {/* The last weeks, oldest first: full, held, open or paused —
                    in their shape, not only their colour — and in words for
                    whoever does not see them. */}
                <span className="home-streak" aria-hidden="true">
                  {marks.map((mark) => (
                    <i
                      key={mark.weekKey}
                      className="home-streak__mark"
                      data-standing={mark.standing}
                      data-paused={mark.paused ? '' : undefined}
                    />
                  ))}
                  {Array.from({ length: HOME_STREAK_WEEKS - marks.length }, (_, index) => (
                    <i key={index} className="home-streak__mark" data-standing="none" />
                  ))}
                </span>
                <span className="visually-hidden">
                  {t(marks.length === 1 ? 'home.streakWeeksOne' : 'home.streakWeeks', {
                    count: marks.length,
                    full: marks.filter((mark) => mark.standing === 'full').length,
                    held: marks.filter((mark) => mark.standing === 'held').length,
                    open: marks.filter((mark) => mark.standing === 'open').length - paused,
                  })}
                  {paused > 0 ? ` ${t('home.streakPaused', { count: paused })}` : null}
                </span>
              </div>
            ) : null}

            {/* What the body beside it says, counted: the legend of its
                colours, and the way to all ten groups. It comes with the
                streak above it, so that nothing pushes it down. */}
            {counts.length > 0 && factsState.status !== 'loading' ? (
              <button
                type="button"
                className="home-figure home-counts"
                data-figure="muscles"
                aria-label={t('home.muscles.named', { counts: counts.map((entry) => entry.text).join(', ') })}
                onClick={onOpenMuscles}
              >
                <span className="home-figure__label home-counts__label">
                  {t('home.muscles')}
                  <ChevronRightIcon size={12} />
                </span>
                {counts.map((entry) => (
                  <span
                    key={entry.state}
                    className="home-count"
                    data-state={entry.state}
                    style={{ '--heat': `${Math.round(entry.heat * 100)}%` } as CSSProperties}
                  >
                    {entry.text}
                  </span>
                ))}
              </button>
            ) : null}
          </div>
        </section>

        {/* The measuring display, where its user switched it on (D181):
            beside the canvas, never over it. */}
        <BodyReadout />

        <div className="place__body home__body">
          {facts?.pause ? (
            <section className="card home-pause" aria-label={t('settings.pause')} data-pause={facts.pause.from}>
              <span className="home-pause__text">
                <span className="home-pause__title">
                  {t('home.pause.since', { date: formatDayAndMonth(language, facts.pause.from, today) })}
                </span>
                <span className="home-pause__hint">{t('home.pause.hint')}</span>
              </span>
              <button type="button" className="home-pause__end" onClick={endPause}>
                {t('home.pause.end')}
              </button>
            </section>
          ) : null}
          <section className="card home-muscles" aria-labelledby="home-muscles-title">
            <div className="home-muscles__head">
              <h2 id="home-muscles-title" className="home-muscles__title">
                {t('gymHub.muscles.title')}
              </h2>
              <button
                type="button"
                className="home-muscles__all"
                aria-label={t('home.allMusclesLabel')}
                onClick={onOpenMuscles}
              >
                {t('home.allMuscles', { count: 10 })}
              </button>
            </div>
            {rows && rows.length > 0 ? (
              <MuscleRows views={rows} today={today} selected={selected} onSelect={open} />
            ) : gapText ? (
              <p className="home-muscles__empty" role="status">
                <span className="home-muscles__emptyTitle">{gapText.title}</span>
                {/* What the stage already says stands here once. */}
                {first ? t('home.first.start') : gapText.hint}
              </p>
            ) : loading ? (
              <LoadingBlocks heights={[54, 54, 54, 54]} />
            ) : failed ? (
              <LoadFailure title={t('error.muscles.title')} onRetry={reload} />
            ) : null}
          </section>
        </div>
        </div>
      </div>

      <StageBand />

      {/* The dock (contract §5, K12): floating over the page, which scrolls
          beneath it. The start of a workout is its middle, and it is a
          plain button — there before the body and its model. Each side
          holds the other side's word unseen, so both are as wide as the
          wider word and the start stays in the middle in every language:
          «Hall of Fame» is wider than the 64px a side has otherwise. A
          side's words are one piece (`dock__words`), shown whole or not at
          all: where the start needs a side's room for its own word, the
          sides stand with their symbols alone (`home.css`, «A side»). The
          start's word comes before its icon in the row, which shows the
          icon to the word's left where both fit on one line and drops it
          where they do not (`home.css`, «The start»). */}
      <div className="dock-anchor">
        <nav className="dock" aria-label={t('home.dock')}>
          <button type="button" className="dock__item" onClick={onOpenPlans}>
            <ListIcon size={22} />
            <span className="dock__label">
              <span className="dock__words">
                <span>{t('home.plans')}</span>
                <span className="dock__reserve" aria-hidden="true">
                  {t('home.achievements')}
                </span>
              </span>
            </span>
          </button>
          <button type="button" className="start-button dock__start" onClick={() => launcher.start()}>
            <span className="dock__startRow">
              <span className="dock__startWord">{facts?.running ? t('home.continue') : t('home.start')}</span>
              <PlayIcon size={14} className="dock__startIcon" />
            </span>
          </button>
          <button type="button" className="dock__item" onClick={onOpenAchievements}>
            <BarbellIcon size={22} />
            <span className="dock__label">
              <span className="dock__words">
                <span>{t('home.achievements')}</span>
                <span className="dock__reserve" aria-hidden="true">
                  {t('home.plans')}
                </span>
              </span>
            </span>
          </button>
        </nav>
      </div>

      {layers}
      {launcher.overlay}
    </div>
  );
}
