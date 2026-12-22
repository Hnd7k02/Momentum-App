import { GYM_TREND, MUSCLE_CHART_RANGES } from '../../core/config/constants';
import { addDays, diffInDays, type DateKey } from '../../core/dates';
import type { BestSet } from '../../core/gym/performance';
import type { MuscleGroup } from '../../core/model';
import { Button, Figure, Segmented } from '../../components';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { ChevronRightIcon, PlayIcon } from '../../components/Icons';
import { formatDayAndMonth, formatNumber, formatWeekdayShort } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { NBSP } from '../../i18n/typography';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { GRAMS_PER_POUND, type WeightUnit } from '../../core/gym/weight';
import { identityToken } from '../body/tokens';
import { sessionsText } from './muscleGap';
import type { MuscleSheetView, SheetWeek } from './muscleSheet';
import { comparedText, shownChangeText, shownTrendOfChange, type ShownTrend } from './muscleState';
import { scoredSetText } from './setText';
import { SPARK_WIDTH, SPARK_WIDTH_NARROW, Sparkline } from './Sparkline';
import { TrendChart } from './TrendChart';
import { useMediaQuery } from '../../app/useMediaQuery';
import './muscleSheet.css';

/**
 * The muscle detail's content (block 2b, contract §9, `final-muskel`): one
 * group, in the order the contract names — the figure in its state's
 * colour with the chip, what the figure compares, the chart under the range
 * it shows, the exercises with their line and their figure, and the work
 * volume week by week.
 *
 * **It shows the row's number and computes none.** Everything arrives in
 * `view` (`muscleSheet.ts`); this file chooses words, sizes and places.
 *
 * Four cases, kept apart as everywhere (contract §7, §11):
 *
 * - **A figure**: the chart, the exercises, the volume.
 * - **«neu»**: no chart. A sentence says how many sessions there are and
 *   from when a trend appears; "Erfasst" lists what was recorded — each
 *   session leading to its exercise; the volume follows.
 * - **Overdue**: since when it was not trained and from when that counts,
 *   «Training starten», and its exercises with what they last said — none
 *   of them speaks for the group now, so each stands as one that rests.
 * - **Not trained**: a sentence says when the group was last trained, or
 *   that it never was, and «Training starten».
 *
 * **The range is the chart's and the volume's** (K3, contract §6): 4 weeks,
 * 3 months or a year. The figure, the chip, the body and the exercises'
 * figures are the same whatever it is — so it stands over the charts and
 * not beside the figure.
 *
 * **Two colours, never mixed** (contract §2.1): the dot, the lines and the
 * bars are the muscle's own; the figure, the chip and the chart's end
 * point are the state's. An exercise that rests (D224) keeps its figure
 * without a colour, under the word «ruht».
 */

/** From how many weeks on the bars stand on an axis instead of each carrying its value. */
export const VOLUME_AXIS_FROM_WEEKS = 6;
/** From this many weeks — a year is fifty-three — the bars stand close: a bar keeps its width, the room between them goes. */
export const VOLUME_DENSE_FROM_WEEKS = 27;

/** The words of a range on its switch, short, and in full for whoever hears it. */
const RANGE_KEYS = {
  28: { short: 'range.short.weeks4', full: 'range.full.weeks4' },
  91: { short: 'range.short.months3', full: 'range.full.months3' },
  365: { short: 'range.short.year1', full: 'range.full.year1' },
} as const;

export function MuscleSheet({
  view,
  rangeDays,
  onRange,
  exerciseName,
  onOpenExercise,
  onStartTraining,
  exerciseUnit,
  setUnit,
}: {
  view: MuscleSheetView;
  rangeDays: number;
  onRange(days: number): void;
  /** An exercise's name as the app shows it. */
  exerciseName(id: string): string;
  onOpenExercise(id: string): void;
  /** Starts a workout from the detail of a group that is not trained; absent, no button. */
  onStartTraining?: () => void;
  /** The unit an exercise is shown in: the one its latest set was typed in (K7). */
  exerciseUnit?: (exerciseId: string) => WeightUnit;
  /** The unit a set was typed in (K7, D238); absent, its exercise's. */
  setUnit?: (setId: string) => WeightUnit | undefined;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  const today = useToday();
  const narrow = useMediaQuery('(max-width: 374px)');
  const group = t(MUSCLE_LABEL_KEYS[view.muscle]);
  const change = shownChangeText(view.change, language);
  const rated = change !== null;
  const overdue = view.state === 'overdue';

  /** A record's set, the load first, in the unit it was typed in (K7, D238) — or the seconds of a hold. */
  const setText = (exerciseId: string, set: BestSet['set']): string =>
    scoredSetText(set, setUnit?.(set.id) ?? exerciseUnit?.(exerciseId) ?? weights.unit, { t, weights });
  const dayText = (day: DateKey): string => `${formatWeekdayShort(language, day)}, ${formatDayAndMonth(language, day, today)}`;

  const range = (
    <Segmented<string>
      label={t('range.label')}
      value={String(rangeDays)}
      onChange={(next) => onRange(Number(next))}
      options={MUSCLE_CHART_RANGES.map((days) => ({
        value: String(days),
        label: t(RANGE_KEYS[days].short),
        name: t(RANGE_KEYS[days].full),
      }))}
    />
  );

  // What the chart says in words: the observations of the range.
  const first = view.trend[0];
  const last = view.trend[view.trend.length - 1];
  const chartLabel =
    !rated || !first || !last
      ? t('muscleSheet.chartNone', { group })
      : view.trend.length === 1
        ? t('muscleSheet.chartOne', { group, date: formatDayAndMonth(language, last.date, today), value: change })
        : t('muscleSheet.chart', {
            group,
            first: formatDayAndMonth(language, first.date, today),
            last: formatDayAndMonth(language, last.date, today),
            count: view.trend.length,
            value: change,
          });

  // The exercises that speak for the group first, the heaviest share
  // leading; the ones that rest after them. By name within each.
  const exercises = [...view.exercises]
    .map((exercise) => ({ ...exercise, name: exerciseName(exercise.id) }))
    .sort((a, b) => Number(a.resting) - Number(b.resting) || b.share - a.share || a.name.localeCompare(b.name));

  return (
    <div className="muscle-sheet" data-muscle={view.muscle} data-state={view.state}>
      {/* The figure and its state; or the state alone, where there is no figure. */}
      <div className="muscle-sheet__head">
        <div className="muscle-sheet__headline">
          {rated ? (
            <span className={`muscle-sheet__change muscle-sheet__change--${view.state}`} data-figure>
              {change}
            </span>
          ) : null}
          <span className={`state-chip state-chip--${view.state}`} data-chip>
            {t(MUSCLE_STATE_KEYS[view.state])}
          </span>
          {/* A word beside the chip, and no state (contract §7): it colours nothing. */}
          {view.uneven ? <span className="muscle-sheet__aside">{t('muscleSheet.uneven')}</span> : null}
        </div>
        {rated ? (
          <p className="muscle-sheet__caption">
            {comparedText({ early: view.early, sessions: view.exerciseDays }, t)}
            {view.exercises.length > 1 && <> · {t('muscleSheet.contributing', { count: view.contributing, total: view.exercises.length }).replace(/ /g, NBSP)}</>}
          </p>
        ) : view.state === 'new' ? (
          <p className="muscle-sheet__sentence" role="status">
            {view.bodyweightMissing ? t('gym.bodyweight.needed') : sessionsText(view.exerciseDays, { t })}
          </p>
        ) : (
          <p className="muscle-sheet__sentence" role="status">
            {!view.lastTrained
              ? t('muscleSheet.untrainedNever')
              : overdue
                ? `${t('muscleSheet.overdue', { count: diffInDays(view.lastTrained, today), days: GYM_TREND.OVERDUE_AFTER_DAY + 1 })} ${t('muscleSheet.overduePause')}`
                : t('muscleSheet.untrainedLast', { date: dayText(view.lastTrained), count: diffInDays(view.lastTrained, today) })}
          </p>
        )}
      </div>

      {(overdue || view.state === 'untrained') && onStartTraining ? (
        <Button variant="primary" block onClick={onStartTraining}>
          <PlayIcon size={16} />
          {t('home.start')}
        </Button>
      ) : null}

      {/* No figure, no chart (contract §6): a line here would state the
          trend the chip says is not there. A range that holds no training
          day says so instead of drawing an empty plot. */}
      {rated ? (
        <div className="muscle-sheet__chart">
          {range}
          {view.line.length > 1 ? (
            <TrendChart
              line={view.line}
              from={addDays(today, -(rangeDays - 1))}
              to={today}
              muscle={view.muscle}
              endState={view.state as ShownTrend}
              label={chartLabel}
            />
          ) : (
            <p className="muscle-sheet__sentence muscle-sheet__sentence--card">{t('muscleSheet.chartEmpty')}</p>
          )}
        </div>
      ) : null}

      {(rated || overdue) && exercises.length > 0 ? (
        <section className="muscle-sheet__section" aria-label={t('gym.progress.exercises')}>
          <h3 className="place__label">{t('gym.progress.exercises')}</h3>
          {/* What the word beside the figure means, where it stands. */}
          {view.uneven ? <p className="muscle-sheet__note">{t('muscleSheet.unevenHint')}</p> : null}
          <ul className="muscle-sheet__list">
            {exercises.map((exercise) => {
              const figure = shownChangeText(exercise.change, language);
              const trend = shownTrendOfChange(exercise.change);
              const resting = exercise.resting || overdue;
              return (
                <li key={exercise.id}>
                  <button
                    type="button"
                    className="muscle-sheet__exercise"
                    data-exercise={exercise.id}
                    data-resting={resting ? '' : undefined}
                    onClick={() => onOpenExercise(exercise.id)}
                  >
                    {/* The name and nothing under it (`final-muskel`): the
                        exercise's best set stands in its own detail. */}
                    <span className="muscle-sheet__exerciseText">
                      <span className="muscle-sheet__exerciseName">{exercise.name}</span>
                    </span>
                    {/* Its line, in the muscle's colour like the group's
                        own — and none for one that rests or has no trend. */}
                    <span className="muscle-row__chart" aria-hidden="true">
                      {!resting && exercise.line.length > 1 ? (
                        <Sparkline trend={exercise.line.slice(-12)} muscle={view.muscle} width={narrow ? SPARK_WIDTH_NARROW : SPARK_WIDTH} />
                      ) : null}
                    </span>
                    {/* The exercise's one figure (D176), the one that
                        enters the group's while the exercise speaks. */}
                    {resting ? (
                      <span className="muscle-sheet__exerciseRight muscle-sheet__exerciseRight--resting">
                        {figure !== null ? <span className="muscle-sheet__exerciseChange">{figure}</span> : null}
                        <span className="muscle-sheet__exerciseState">{t('muscleSheet.resting')}</span>
                      </span>
                    ) : figure !== null && trend !== null ? (
                      <span className={`muscle-sheet__exerciseRight muscle-sheet__exerciseRight--${trend}`}>
                        <span className="muscle-sheet__exerciseChange">{figure}</span>
                        {trend === 'holding' ? (
                          <span className="muscle-sheet__exerciseState">{t(MUSCLE_STATE_KEYS[trend])}</span>
                        ) : (
                          <span className="visually-hidden">{t(MUSCLE_STATE_KEYS[trend])}</span>
                        )}
                      </span>
                    ) : (
                      <span className="muscle-sheet__exerciseRight muscle-sheet__exerciseRight--none">
                        <span className="muscle-sheet__exerciseState">
                          {t(exercise.days === 1 ? 'muscle.sessions.shortOne' : 'muscle.sessions.short', { count: exercise.days })}
                        </span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {view.state === 'new' && view.records.length > 0 ? (
        <section className="muscle-sheet__section" aria-label={t('muscleSheet.recorded')}>
          <h3 className="place__label">{t('muscleSheet.recorded')}</h3>
          <ul className="muscle-sheet__list">
            {view.records.map((record) => (
              <li key={`${record.exerciseId}-${record.date}`}>
                {/* A day of an exercise leads to that exercise, like a row
                    of the list it stands in for: its days are there. */}
                <button
                  type="button"
                  className="muscle-sheet__exercise muscle-sheet__exercise--record"
                  data-exercise={record.exerciseId}
                  onClick={() => onOpenExercise(record.exerciseId)}
                >
                  <span className="muscle-sheet__exerciseText">
                    <span className="muscle-sheet__exerciseName">{exerciseName(record.exerciseId)}</span>
                    <span className="muscle-sheet__exerciseSet">{dayText(record.date)}</span>
                  </span>
                  <span className="muscle-sheet__recordSet">
                    {setText(record.exerciseId, record.set)}
                  </span>
                  <ChevronRightIcon size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {overdue || view.state === 'untrained' ? null : <VolumeBars weeks={view.weeks} muscle={view.muscle} />}
    </div>
  );
}

/**
 * Work volume per week (D152, contract §6): bars from zero in the muscle's
 * own colour — the running week strong, the earlier ones at 28 % — shown
 * and never scored, so **no bar carries a state's colour, not even the
 * last**. A week without a working set of the group is a gap, never a bar
 * of no height with a nought above it.
 *
 * With few weeks each bar carries its value and its calendar week, as in
 * the mock-up. From six on — 90 days are twelve or thirteen — the values no
 * longer fit above the bars, and the bars stand on the contract's axis: the
 * nought and the largest value on the left, each on its line, the first and
 * the last week beneath. Either way the same weeks stand in words for a
 * screen reader.
 */
export function VolumeBars({ weeks, muscle }: { weeks: readonly SheetWeek[]; muscle: MuscleGroup }) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  /** Gram-reps as a whole number in the user's unit: "3’980". */
  const amount = (volume: number): string =>
    formatNumber(language, Math.round(volume / (weights.unit === 'lb' ? GRAMS_PER_POUND : 1000)));
  const largest = weeks.reduce((max, week) => Math.max(max, week.volume ?? 0), 0);
  const share = (volume: number): string => `${((volume / largest) * 100).toFixed(2)}%`;
  const axis = weeks.length >= VOLUME_AXIS_FROM_WEEKS;
  const firstWeek = weeks[0];
  const lastWeek = weeks[weeks.length - 1];

  return (
    <section
      className="muscle-volume"
      aria-label={t('muscleSheet.volume')}
      style={{ color: `var(${identityToken(muscle)})` }}
    >
      <h3 className="muscle-volume__title">{t('muscleSheet.volume')}</h3>
      <p className="muscle-volume__note">{t('muscleSheet.volumeNote')}</p>

      {largest === 0 ? (
        <p className="muscle-sheet__sentence">{t('muscleSheet.volumeNone')}</p>
      ) : (
        <>
          {/* The picture; the list beneath says the same in words. */}
          {axis ? (
            <div className="muscle-volume__chart muscle-volume__chart--axis" aria-hidden="true">
              <div className="muscle-volume__axis">
                <span className="muscle-volume__axisLabel muscle-volume__axisLabel--top">
                  <Figure text={`${amount(largest)} ${weights.unitLabel}`} unit={weights.unitLabel} />
                </span>
                <span className="muscle-volume__axisLabel muscle-volume__axisLabel--zero">0</span>
              </div>
              <div className="muscle-volume__plotColumn">
                <div className="muscle-volume__plot" data-dense={weeks.length >= VOLUME_DENSE_FROM_WEEKS ? '' : undefined}>
                  <span className="muscle-volume__bound" />
                  {weeks.map((week) => (
                    <span key={week.week} className="muscle-volume__slot">
                      {week.volume !== null ? (
                        <span className="muscle-volume__bar" data-running={week === lastWeek ? '' : undefined} style={{ height: share(week.volume) }} />
                      ) : null}
                    </span>
                  ))}
                </div>
                {firstWeek && lastWeek ? (
                  <div className="muscle-volume__weeks">
                    <span>{t('muscleSheet.week', { week: firstWeek.number })}</span>
                    <span>{t('muscleSheet.week', { week: lastWeek.number })}</span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="muscle-volume__chart" aria-hidden="true">
              {weeks.map((week) => (
                <div key={week.week} className="muscle-volume__column">
                  <div className="muscle-volume__track">
                    {week.volume !== null ? (
                      <>
                        <span className="muscle-volume__value" data-running={week === lastWeek ? '' : undefined}>
                          <Figure text={`${amount(week.volume)} ${weights.unitLabel}`} unit={weights.unitLabel} />
                        </span>
                        <span className="muscle-volume__bar" data-running={week === lastWeek ? '' : undefined} style={{ height: share(week.volume) }} />
                      </>
                    ) : null}
                  </div>
                  <span className="muscle-volume__week">{t('muscleSheet.week', { week: week.number })}</span>
                </div>
              ))}
            </div>
          )}
          <ul className="visually-hidden">
            {weeks.map((week) => (
              <li key={week.week}>
                {week.volume === null
                  ? t('muscleSheet.volumeGap', { week: week.number })
                  : t('muscleSheet.volumeWeek', { week: week.number, value: amount(week.volume), unit: weights.unitLabel })}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
