import { useCallback, useRef, useState } from 'react';
import { MUSCLE_TREND_RANGES } from '../../core/config/constants';
import { LoadFailure, LoadingBlocks } from '../../components';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { ListIcon, PlayIcon, SlidersIcon, TrophyIcon } from '../../components/Icons';
import { StageBand } from '../../components/Stage';
import { useToastLift } from '../../components/Toast';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { loadTrainingWeek } from '../../storage/services/checkInService';
import { existingSessionForDay } from '../../storage/services/gymService';
import { BodyStage } from '../gym/BodyStage';
import { MuscleDot, MuscleRows } from '../gym/MuscleRows';
import { strongestOf } from '../gym/MuscleStrip';
import { muscleGap, muscleGapText } from '../gym/muscleGap';
import { shownChangeText } from '../gym/muscleState';
import { useGymHistoryState } from '../gym/useGymHistory';
import { useMuscleLayers } from '../gym/useMuscleLayers';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import bodyStill from '../gym/assets/body-stage.webp';
import { BodyReadout, bodyMeasure, isMeasuring } from '../measure';
import { homeRows } from './homeRows';
import '../../components/stage.css';
import '../gym/muscleModule.css';
import './home.css';

/**
 * Home (WP4 block 1a, contract §8, §15): where the app opens, and the one
 * place every other is reached from.
 *
 * ```
 *   the stage: «Momentum», the settings, the figures, the body
 *   the card «Muskelgruppen»: the four groups that changed most, «Alle 10»
 *   the dock: Pläne · Training starten · Erfolge
 * ```
 *
 * **The stage runs behind the status bar** (K13). It is the icon's violet
 * from the top of the display to a rounded foot; the status bar's text is
 * white on it, and once the page has moved the band behind the status bar
 * keeps it on violet (`StageBand`).
 *
 * **It shows today's data by today's rules.** The figures and the rows are
 * the ones Muskelgruppen shows for its default range — `shownPerformance()`
 * over 30 days, the band and the state from `muscleState.ts` — and the week
 * is read as Heute read it (`loadTrainingWeek`). The figures of the
 * contract that need the new core (the streak, K4) come with block 2.
 *
 * **The body is there before its history** (D182): the stage stands from
 * the first render with the still in the body's box, and the viewer's code
 * and the model load beside the history. «Training starten» is a plain
 * button in the dock and can be tapped before any of it has arrived.
 *
 * A tap on a muscle or on a row opens the group's sheet over the body, as
 * it did in Muskelgruppen (`useMuscleLayers`, D185); Back closes it.
 */
export function HomeScreen({
  onOpenSettings,
  onOpenPlans,
  onOpenAchievements,
  onOpenMuscles,
}: {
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

  // Muskelgruppen's default range; a group's sheet shows the same range
  // and can change it, as it did there.
  const [range, setRange] = useState<number>(MUSCLE_TREND_RANGES[0]);
  const { history, sets, lastTrained, latestSession, loading, failed, reload } = useGymHistoryState(range, {
    lastTrained: true,
  });

  // The week and whether today's workout is under way: two stored facts,
  // read again after every committed write.
  const loadFacts = useCallback(
    async () => ({
      week: await loadTrainingWeek('gym', today),
      todays: (await existingSessionForDay(today)) !== null,
    }),
    [today],
  );
  const { state: factsState } = useLoadable(loadFacts, [today], [version]);
  const facts = factsState.status === 'ready' ? factsState.value : null;

  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined, onManagePlans: onOpenPlans });

  const { shown, analytics, views, selected, open, layers } = useMuscleLayers({
    history,
    sets,
    lastTrained,
    rangeDays: range,
    onRange: setRange,
    onStartTraining: () => launcher.start(),
  });

  const stageRef = useRef<HTMLElement>(null);
  // The toast stands above the dock.
  useToastLift(launcher.open ? null : 'calc(var(--dock-height) + var(--space-4))');

  // The workout is a screen of its own, on top of this one.
  if (launcher.open) return <>{launcher.overlay}</>;

  const trend = shown && shown.trend !== null ? shown.trend : null;
  const trendText = shown ? shownChangeText(shown.change) : null;
  const strongest = shown ? strongestOf(shown.muscles) : null;
  const week = facts?.week ?? null;
  const gap = history ? muscleGap(history, latestSession, today, range) : null;
  const gapText = gap ? muscleGapText(gap, { t, language, rangeDays: range }) : null;
  const rows = analytics ? homeRows(analytics) : null;

  return (
    <div className="place home">
      <div className="place__scroll home__scroll" data-scroll-port aria-busy={loading || undefined}>
        <section className="home-stage" ref={stageRef} aria-label={t('app.name')}>
          <BodyStage
            className="home-stage__body"
            muscles={shown?.muscles ?? null}
            views={views}
            selected={selected}
            onSelect={open}
            still={bodyStill}
          />

          <div className="home-stage__top">
            <h1 className="home-stage__name">{t('app.name')}</h1>
            <button
              type="button"
              className="stage-button"
              aria-label={t('common.settings')}
              onClick={onOpenSettings}
            >
              <SlidersIcon size={20} />
            </button>
          </div>

          {/* The figures (contract §8): a label, the value and a line, parted
              by a fine line. A state's colour stands on the stage only in
              the large figure, in mint (addendum §2, rule 2); every small
              number is white, and every state is also a word. */}
          <div className="home-figures">
            <div className="home-figure home-figure--trend" data-figure="trend">
              <span className="home-figure__label">{t('gym.progress.overall')}</span>
              <span className="home-figure__hero" data-state={trend ?? undefined}>
                {trendText ?? '–'}
              </span>
              <span className="home-figure__line">{trend ? t(MUSCLE_STATE_KEYS[trend]) : ' '}</span>
            </div>

            <div className="home-figure" data-figure="week">
              <span className="home-figure__label">{t('home.week')}</span>
              {week ? (
                <>
                  <span className="home-figure__value">
                    {week.progress.completed}
                    <span className="home-figure__unit">{t('home.weekOf', { target: week.progress.target })}</span>
                  </span>
                  <span className="home-week" aria-hidden="true">
                    {Array.from({ length: week.progress.target }, (_, index) => (
                      <i key={index} className="home-week__mark" data-full={index < week.progress.completed ? '' : undefined} />
                    ))}
                  </span>
                </>
              ) : (
                <span className="home-figure__value">–</span>
              )}
            </div>

            <div className="home-figure" data-figure="strongest" data-strongest={strongest?.muscle ?? ''}>
              <span className="home-figure__label">{t('gym.strip.strongest')}</span>
              {strongest ? (
                <span className="home-strongest">
                  <MuscleDot id={strongest.muscle} />
                  <span className="home-strongest__name">{t(MUSCLE_LABEL_KEYS[strongest.muscle])}</span>
                  <span className="home-strongest__figure">{shownChangeText(strongest.change)}</span>
                </span>
              ) : (
                <span className="home-figure__value">–</span>
              )}
            </div>
          </div>
        </section>

        {/* The measuring display, where its user switched it on (D181):
            beside the canvas, never over it. */}
        <BodyReadout />

        <div className="place__body home__body">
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
                <span className="home-muscles__emptyTitle">{gapText.title}</span>{' '}
                <span>{gapText.hint}</span>
              </p>
            ) : loading ? (
              <LoadingBlocks heights={[54, 54, 54, 54]} />
            ) : failed ? (
              <LoadFailure title={t('error.muscles.title')} onRetry={reload} />
            ) : null}
          </section>
        </div>
      </div>

      <StageBand stage={stageRef} />

      {/* The dock (contract §5, K12): floating over the page, which scrolls
          beneath it. The start of a workout is its middle, and it is a
          plain button — there before the body and its model. */}
      <div className="dock-anchor">
        <nav className="dock" aria-label={t('home.dock')}>
          <button type="button" className="dock__item" onClick={onOpenPlans}>
            <ListIcon size={20} />
            <span className="dock__label">{t('home.plans')}</span>
          </button>
          <button type="button" className="start-button dock__start" onClick={() => launcher.start()}>
            <PlayIcon size={14} />
            {facts?.todays ? t('home.continue') : t('home.start')}
          </button>
          <button type="button" className="dock__item" onClick={onOpenAchievements}>
            <TrophyIcon size={20} />
            <span className="dock__label">{t('home.achievements')}</span>
          </button>
        </nav>
      </div>

      {layers}
      {launcher.overlay}
    </div>
  );
}
