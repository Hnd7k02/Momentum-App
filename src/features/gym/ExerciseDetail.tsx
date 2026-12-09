import { useEffect, useRef } from 'react';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { Card, EmptyState, Section } from '../../components';
import { ChevronLeftIcon, ProgressIcon } from '../../components/Icons';
import type { ExerciseDay } from '../../core/gym/performance';
import { groupsOf } from '../../core/gym/distribution';
import { exerciseLine } from '../../core/gym/state';
import type { MuscleGroup } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import type { ExerciseTrend } from '../../core/gym/trend';
import { GYM_TREND } from '../../core/config/constants';
import { formatDayAndMonth, formatWeekday } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useWeights } from '../../app/useWeights';
import { ExerciseLineChart } from './ExerciseLineChart';
import { sessionsText } from './muscleGap';
import { shownChangeText, shownTrendOfChange } from './muscleState';
import { scoredSetText } from './setText';
import './gym.css';

/**
 * One exercise, over time.
 *
 * The series is the **value of each session** (K1) — the mean of the best
 * three working sets of the day — and not every raw set. Plotting every set
 * would draw the shape of a session's warm-up ramp rather than the shape of
 * progress. Each session is named by its best working set, which is what a
 * person remembers of it.
 *
 * **One exercise has one change** (D176): its trend, the last three
 * sessions against the three before (K3) — the comparison its muscle
 * groups' figures are the weighted mean of, and the very number its row in
 * the muscle sheet carries (`exerciseChanges`). It stands at the head with
 * its state and with what it is a change of. "Zuletzt" and "Davor" are two
 * sets and no percentage stands between them. The line is that one change
 * session by session, so it ends on the figure at the head
 * (`exerciseLine`), and an exercise without four sessions draws no chart
 * but a sentence.
 *
 * It lies **on top of** the screen it was opened from rather than in its
 * place: the body beneath stays as it stood, held, and the sheet is there
 * again when this goes. Focus comes here when it opens and returns to where
 * it was.
 */

export function ExerciseDetail({
  name,
  days,
  trend: exerciseTrend,
  change,
  unit,
  muscle,
  onClose,
}: {
  name: string;
  /** Its sessions, newest first. */
  days: ExerciseDay[];
  /** Its trend over all of them; absent before its first session. */
  trend: ExerciseTrend | undefined;
  /** The exercise's one change, raw; `null` with fewer than four sessions. */
  change: number | null;
  /** The exercise's unit: the one its latest set was typed in (K7); absent, the setting's. */
  unit?: WeightUnit;
  /** The group the detail was opened from: its line takes that group's colour. */
  muscle?: MuscleGroup;
  onClose(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  /**
   * The day's score, rendered as the set that produced it — the load first
   * (question 20), in the exercise's unit, or the seconds of a hold.
   */
  const scoreText = (day: ExerciseDay): string => scoredSetText(day.best.set, unit ?? weights.unit, { t, weights });
  const score = scoreText;

  const latest = days[0] ?? null;
  // Figure, word and colour from the one rule (`core/gym/state.ts`): an
  // exercise's change reads by the same rounding and the same band as its
  // group's.
  const figure = shownChangeText(change, language);
  const trend = shownTrendOfChange(change);

  // A screen of its own, on top of the one it was opened from.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  /*
   * What the line draws, for the table that says the same in words: at each
   * session the exercise's trend as of it. A session before the fourth has
   * none.
   */
  const asOf = new Map((exerciseTrend ? exerciseLine(exerciseTrend) : []).map((point) => [point.date, point.value]));
  const hasLine = asOf.size > 0;
  /** How many sessions each side of the figure rests on: three, or two with four or five. */
  const compared = exerciseTrend && exerciseTrend.compared > 0 ? exerciseTrend.compared : GYM_TREND.SESSIONS;

  return (
    <div className="screen gym-detail" ref={root} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1}>
      <header className="screen__header gym-session__header">
        <button
          type="button"
          className="button button--quiet gym-session__back"
          onClick={onClose}
          aria-label={t('common.back')}
        >
          <ChevronLeftIcon />
        </button>
        <div>
          <h1 className="screen__title gym-detail__title">{name}</h1>
          {latest ? (
            <p className="gym-session__date">
              {groupsOf(latest.shares).map((muscle) => t(MUSCLE_LABEL_KEYS[muscle])).join(' · ')}
            </p>
          ) : null}
        </div>
      </header>

      <div className="gym-session__scroll">
        {days.length === 0 ? (
          <Card>
            <EmptyState
              icon={<ProgressIcon size={26} />}
              title={t('gym.detail.history')}
              body={t('gym.progress.noData')}
            />
          </Card>
        ) : (
          <>
            <Card>
              {/* The exercise's one change (D176): figure, state and what it
                  is a change of — the sheet's own head, in the sheet's own
                  words. */}
              <div className="gym-detail__head">
                {figure !== null && trend !== null ? (
                  <>
                    <span className={`gym-detail__change gym-detail__change--${trend}`}>{figure}</span>
                    <span className={`state-chip state-chip--${trend}`}>{t(MUSCLE_STATE_KEYS[trend])}</span>
                  </>
                ) : (
                  <span className="state-chip state-chip--new">{t(MUSCLE_STATE_KEYS.new)}</span>
                )}
              </div>
              <p className="gym-detail__caption">{t('muscleSheet.caption', { count: compared })}</p>
              {/* Two sets, and no percentage between them. */}
              <div className="gym-detail__figures">
                <div className="gym-detail__figure">
                  <span className="gym-detail__label">{t('gym.detail.latest')}</span>
                  <span className="gym-detail__value">{latest ? score(latest) : '–'}</span>
                </div>
                <div className="gym-detail__figure gym-detail__figure--muted">
                  <span className="gym-detail__label">{t('gym.detail.previous')}</span>
                  <span className="gym-detail__value">{days[1] ? score(days[1]) : '–'}</span>
                </div>
              </div>
              <p className="gym-detail__note">{t('gym.progress.explainMetric')}</p>
            </Card>

            <Section label={t('gym.detail.history')}>
              <Card>
                {/*
                  The line is decorative and the table below carries the
                  same sessions in words — each with its best working set
                  and the trend as of it, which is what the line draws. One
                  picture, one semantic alternative. Without a trend there
                  is no chart (K3): a sentence says how many sessions there
                  are and from when the line begins.
                */}
                {hasLine ? (
                  <>
                    <ExerciseLineChart trend={exerciseTrend} state={trend} muscle={muscle} />
                    {/* What the line draws — and that it ends on the figure above. */}
                    <p className="gym-detail__lineNote">{t('gym.detail.lineNote')}</p>
                  </>
                ) : (
                  <p className="gym-detail__lineNote gym-detail__lineNote--one">{sessionsText(days.length, { t })}</p>
                )}

                <div className="visually-hidden">
                  <table>
                    <caption>{t('gym.detail.tableCaption')}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('gym.detail.day')}</th>
                        <th scope="col">{t('gym.detail.value')}</th>
                        <th scope="col">{t('gym.detail.sinceFirst')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {days.map((day, index) => (
                        <tr key={day.date}>
                          <th scope="row">{formatDayAndMonth(language, day.date)}</th>
                          <td>{scoreText(day)}</td>
                          <td>
                            {index === days.length - 1
                              ? t('gym.detail.firstDay')
                              : (shownChangeText(asOf.get(day.date) ?? null, language) ?? '–')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </Section>

            {/* The heading says what the list is: the last days, each with
                its best set — not the sets of one day. */}
            <Section label={t('gym.detail.recentDays')}>
              <Card>
                {days.slice(0, 8).map((day) => (
                  <div key={day.date} className="gym-detail__row">
                    <span className="gym-detail__rowDay">
                      {formatWeekday(language, day.date)} ·{' '}
                      {formatDayAndMonth(language, day.date)}
                    </span>
                    <span className="gym-detail__rowValue">{score(day)}</span>
                  </div>
                ))}
              </Card>
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
