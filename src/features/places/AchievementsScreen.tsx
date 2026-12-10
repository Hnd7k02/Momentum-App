import { useCallback } from 'react';
import { PlaceScreen } from '../../components/Stage';
import { LoadFailure, LoadingBlocks } from '../../components';
import { CalendarCheckIcon, LockIcon, PlayIcon, TrophyIcon } from '../../components/Icons';
import { needOf, type Milestone, type MilestoneSeries } from '../../core/gym/milestones';
import { formatWeight, type WeightUnit } from '../../core/gym/weight';
import type { StreakWeek } from '../../core/streaks';
import { addDays, startOfWeek, weekKeyOf, type DateKey } from '../../core/dates';
import { formatShortDate } from '../../i18n/format';
import { decimalMark } from '../../i18n/typography';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { loadAchievements } from '../../storage/services/achievementsService';
import type { RecordDay } from '../../storage/services/gymService';
import { useExerciseNamer } from '../gym/exerciseNames';
import { milestoneMarkText, milestoneSeriesText, repsText } from '../gym/milestoneText';
import { enteredSetText } from '../gym/setText';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { useStepText } from '../workout/SetRows';
import './achievements.css';

/**
 * «Erfolge» (block 5, K4, K5, contract §6, §15, mockup 06): one tap from
 * Home's dock.
 *
 * ```
 *   the stage: the streak in weeks, its last twelve weeks as tiles with
 *              their legend, the full weeks and the running week
 *   a card:    the milestone the user is closest to, with what is missing
 *   a grid:    one tile a row of milestones — its highest mark, or veiled
 *   a card:    the latest records
 * ```
 *
 * **Nothing here is stored and nothing is counted here.** The streak and
 * its weeks are `core/streaks`', the milestones `core/gym/milestones`', the
 * records the days on which a best set beat everything before it — all
 * read from the sets by `loadAchievements` whenever the screen loads, and
 * again after every committed write. Delete a set and its milestone is
 * open again.
 *
 * **Collecting is the accent's, not a state's** (contract §2.1): what is
 * reached is violet, and white on the stage; no milestone is green.
 * A week's tile says its standing in its shape — whole, half, hatched,
 * empty, framed — and the legend says it in words.
 *
 * **An open milestone is veiled without a blur** (contract §2.5): a bar
 * stands where its mark would, and a lock in its disc.
 */

/** The weeks the stage shows (contract §6). */
const WEEKS_SHOWN = 12;

const weekNumber = (weekKey: string): number => Number(weekKey.slice(weekKey.indexOf('W') + 1));

type Tile = { key: string; week: StreakWeek | null };

/**
 * The rows as tiles (mockup 06): what is collected first, what is open
 * after it — each part in the list's own order.
 */
function tilesOf(series: readonly MilestoneSeries[]): MilestoneSeries[] {
  return [...series.filter((row) => row.highest !== null), ...series.filter((row) => row.highest === null)];
}

/** How a week's tile is drawn, and what it is called. */
function tileState(week: StreakWeek): 'full' | 'held' | 'paused' | 'open' {
  if (week.standing !== 'open') return week.standing;
  return week.paused ? 'paused' : 'open';
}

export function AchievementsScreen({ onBack }: { onBack(): void }) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const version = useDataVersion();
  const namer = useExerciseNamer();
  const weights = useWeights();
  const stepText = useStepText();
  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined });

  const load = useCallback(() => loadAchievements(today), [today]);
  const { state, reload } = useLoadable(load, [today], [version]);
  const view = state.status === 'ready' ? state.value : null;
  const streak = view?.streak ?? null;
  const week = streak?.thisWeek ?? null;
  const mark = decimalMark(language);

  const shown = streak ? streak.weeks.slice(-WEEKS_SHOWN) : [];
  const tiles: Tile[] = [
    ...Array.from({ length: WEEKS_SHOWN - shown.length }, (_, index): Tile => ({ key: `none-${index}`, week: null })),
    ...shown.map((entry): Tile => ({ key: entry.weekKey, week: entry })),
  ];
  // The first tile's week, whether the device has it or not: eleven weeks
  // before the running one.
  const firstWeek = weekNumber(weekKeyOf(addDays(startOfWeek(today), -7 * (WEEKS_SHOWN - 1))));
  const trained = streak !== null && streak.weeks.some((entry) => entry.trainings > 0);

  /* ── A milestone in words ─────────────────────────────────────────────── */

  const seriesName = (row: Pick<MilestoneSeries, 'kind' | 'exerciseId'>): string =>
    milestoneSeriesText(row, t, (id) => namer.name(id, view?.names.get(id) ?? id));
  const markText = (milestone: Pick<Milestone, 'kind' | 'mark' | 'series'>): string =>
    milestoneMarkText(milestone, t, mark);
  /** An amount in the measure a row is counted in (`MilestoneSeries.have`). */
  const amountText = (row: MilestoneSeries, amount: number): string => {
    if (row.kind === 'load') return `${formatWeight(amount, 'kg', mark)} ${t('unit.kg')}`;
    if (row.kind === 'relative') {
      const whole = Math.floor(amount / 100);
      const rest = String(amount % 100).padStart(2, '0');
      return `${whole}${mark}${rest}×`;
    }
    if (row.kind === 'reps') return repsText(amount, t);
    return t(amount === 1 ? 'milestones.mark.weekOne' : 'milestones.mark.weeks', { count: amount });
  };
  const dayText = (day: DateKey): string => (day === today ? t('milestones.today') : formatShortDate(language, day, today));

  const next = view?.milestones.nextUp ?? null;
  const nextNeed = next && next.next ? needOf(next.kind, next.next.mark) : null;

  const recordText = (record: RecordDay, unit: WeightUnit): string =>
    enteredSetText(
      {
        loadType: record.loadType,
        weightGrams: record.set.weightGrams,
        reps: record.set.reps,
        ...(record.set.seconds === undefined ? {} : { seconds: record.set.seconds }),
        unit,
      },
      { t, weights },
    );

  const stage = (
    <div className="ach-stage" data-streak={streak?.current ?? ''}>
      <p className="ach-label">{t('home.streak')}</p>
      <p className="ach-streak">
        {/* Nought weeks is a result and is said as one, as Home says it
            (question 50, D247); the dash stands only until the weeks are read. */}
        {streak !== null ? (
          <>
            <span className="ach-streak__figure">{streak.current}</span>
            <span className="ach-streak__unit">
              {' '}
              {t(streak.current === 1 ? 'achievements.streak.inARowOne' : 'achievements.streak.inARow')}
            </span>
          </>
        ) : (
          <span className="ach-streak__figure">–</span>
        )}
      </p>
      {/* The last twelve weeks, oldest first. Each tile's shape is its
          standing; its name says it for whoever does not see it. */}
      <ol className="ach-weeks" aria-label={t('achievements.weeks.label')}>
        {tiles.map(({ key, week: entry }) =>
          entry === null ? (
            <li key={key} className="ach-week" data-standing="none" aria-hidden="true" />
          ) : (
            <li
              key={key}
              className="ach-week"
              data-standing={tileState(entry)}
              data-running={entry.running ? '' : undefined}
              data-week={entry.weekKey}
            >
              <span className="visually-hidden">
                {t(entry.running ? 'achievements.week.saidRunning' : 'achievements.week.said', {
                  week: weekNumber(entry.weekKey),
                  standing: t(`achievements.week.${tileState(entry)}`),
                  count: entry.trainings,
                  target: entry.target,
                })}
              </span>
            </li>
          ),
        )}
      </ol>
      <p className="ach-weeks__ends" aria-hidden="true">
        <span>{t('achievements.weeks.first', { week: firstWeek })}</span>
        <span>{week ? t('achievements.weeks.now') : ''}</span>
      </p>
      <ul className="ach-legend" aria-hidden="true">
        {(['full', 'held', 'paused', 'open', 'running'] as const).map((kind) => (
          <li key={kind} className="ach-legend__item">
            <i
              className="ach-week ach-week--legend"
              data-standing={kind === 'running' ? 'held' : kind}
              data-running={kind === 'running' ? '' : undefined}
            />
            {t(`achievements.week.${kind}`)}
          </li>
        ))}
      </ul>
      <dl className="ach-pair">
        <div className="ach-pair__cell" data-figure="fullWeeks">
          <dt className="ach-label">{t('milestones.series.fullWeeks')}</dt>
          <dd className="ach-pair__figure">{streak !== null ? streak.fullWeeks : '–'}</dd>
        </div>
        <div className="ach-pair__cell" data-figure="week">
          <dt className="ach-label">{t('home.week')}</dt>
          <dd className="ach-pair__figure">
            {week ? (
              <>
                {week.trainings}
                <small>{t('home.weekOf', { target: week.target })}</small>
              </>
            ) : (
              '–'
            )}
          </dd>
        </div>
      </dl>
    </div>
  );

  return (
    <>
      <PlaceScreen className="achievements-place" title={t('home.achievements')} onBack={onBack} stage={stage}>
        {state.status === 'failed' ? (
          <LoadFailure title={t('error.achievements.title')} onRetry={reload} />
        ) : view === null ? (
          <LoadingBlocks heights={[96, 260, 160]} />
        ) : !trained ? (
          <>
            {/* Nothing trained yet: why it is empty, and the one action. */}
            <div className="place-empty" role="status">
              <p className="place-empty__title">{t('achievements.empty.title')}</p>
              <p className="place-empty__body">{t('achievements.empty.body')}</p>
            </div>
            <button
              type="button"
              className="start-button start-button--block place-empty__action"
              onClick={() => launcher.start()}
            >
              <PlayIcon size={14} />
              {t('home.start')}
            </button>
          </>
        ) : (
          <>
            {next && next.next && next.have !== null && nextNeed !== null ? (
              <section className="card ach-next" aria-label={t('achievements.next')} data-next={next.next.id}>
                <p className="ach-next__row ach-next__row--quiet">
                  <span>{t('achievements.next')}</span>
                  <span>{t('achievements.next.left', { amount: amountText(next, Math.max(0, nextNeed - next.have)) })}</span>
                </p>
                <p className="ach-next__row">
                  <span className="ach-next__name">
                    {seriesName(next)} {markText(next.next)}
                  </span>
                  <span className="ach-next__best">
                    {t(next.kind === 'streak' ? 'achievements.next.now' : 'achievements.next.best', {
                      amount: amountText(next, next.have),
                    })}
                  </span>
                </p>
                <span className="ach-next__bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, Math.round((next.have / nextNeed) * 100))}%` }} />
                </span>
              </section>
            ) : null}

            <section className="ach-section" aria-labelledby="ach-milestones-title">
              <div className="ach-section__head">
                <h2 id="ach-milestones-title" className="ach-section__title">
                  {t('milestones.title')}
                </h2>
                <p className="ach-section__count" data-reached={view.milestones.reached}>
                  {t('milestones.count', { reached: view.milestones.reached, total: view.milestones.total })}
                </p>
              </div>
              <ul className="ach-grid">
                {tilesOf(view.milestones.series).map((row) =>
                  row.highest ? (
                    <li key={row.id} className="card ach-tile" data-series={row.id} data-reached={row.highest.id}>
                      <span className="ach-tile__disc" aria-hidden="true">
                        {row.kind === 'streak' || row.kind === 'fullWeeks' ? <CalendarCheckIcon size={20} /> : <TrophyIcon size={20} />}
                      </span>
                      <span className="ach-tile__mark">{markText(row.highest)}</span>
                      <span className="ach-tile__name">{seriesName(row)}</span>
                      <span className="ach-tile__day">{dayText(row.highest.reachedOn ?? today)}</span>
                    </li>
                  ) : (
                    <li key={row.id} className="ach-tile ach-tile--open" data-series={row.id}>
                      <span className="ach-tile__disc" aria-hidden="true">
                        <LockIcon size={18} />
                      </span>
                      {/* The mark stays veiled: a bar where it would stand. */}
                      <span className="ach-tile__veil" aria-hidden="true" />
                      <span className="ach-tile__name">
                        {seriesName(row)}
                        {row.kind === 'relative' ? ` ${t('milestones.series.relative')}` : ''}
                      </span>
                      <span className="ach-tile__day">
                        {row.missing === 'bodyweight' ? t('milestones.missingBodyweight') : t('milestones.open')}
                      </span>
                    </li>
                  ),
                )}
              </ul>
              <p className="ach-note">{t('milestones.note')}</p>
            </section>

            {view.records.length > 0 ? (
              <section className="ach-section" aria-labelledby="ach-records-title">
                <h2 id="ach-records-title" className="ach-section__title">
                  {t('achievements.records')}
                </h2>
                <ul className="card ach-records">
                  {view.records.map((record) => {
                    const unit = record.set.weightUnit ?? weights.unit;
                    return (
                      <li key={`${record.exerciseId}:${record.date}`} className="ach-record" data-exercise={record.exerciseId}>
                        <span className="ach-record__text">
                          <span className="ach-record__name">{namer.name(record.exerciseId, record.name)}</span>
                          <span className="ach-record__meta">
                            {t('achievements.record.meta', { day: dayText(record.date), set: recordText(record, unit) })}
                          </span>
                        </span>
                        {record.by ? (
                          <span className="ach-record__by">
                            {record.by.what === 'reps'
                              ? t(record.by.reps === 1 ? 'workout.step.repsLongOne' : 'workout.step.repsLong', { count: record.by.reps })
                              : stepText(record.by, unit)}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </>
        )}
      </PlaceScreen>
      {launcher.overlay}
    </>
  );
}
