import type { Comparison } from '../../core/gym/comparable';
import { percentChange } from '../../core/gym/performance';
import { ContextPicker, DayOrder, TrendTabs } from './TrainingOrder';
import { useEffect, useRef, useState } from 'react';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { Card, EmptyState } from '../../components';
import { ProgressIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { isWorkingSet, type ExerciseDay, type ExerciseDayInput, type SetInput } from '../../core/gym/performance';
import type { StandingRecord } from '../../core/gym/records';
import { groupsOf } from '../../core/gym/distribution';
import { exerciseLine } from '../../core/gym/state';
import type { MuscleGroup } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import type { ExerciseTrend } from '../../core/gym/trend';
import { GYM_TREND } from '../../core/config/constants';
import { formatDayAndMonth, formatWeekday } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { standOver } from '../../app/beneath';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { ExerciseLineChart } from './ExerciseLineChart';
import { sessionsText } from './muscleGap';
import { comparedText, shownChangeText, shownTrendOfChange } from './muscleState';
import { scoredSetText } from './setText';
import './gym.css';

/**
 * One exercise, over time (its new form: WP4 block 3b).
 *
 * ```
 *   the stage:  back, the exercise's name, the groups it belongs to
 *   a card:     its one change with its state; «Zuletzt» and «Davor»
 *   «Rekord»:   its best set of all time and the day it was set (K1)
 *   «Verlauf»:  the line of its trend, session by session
 *   the days:   each of the last sessions with every working set
 * ```
 *
 * The series is the **value of each session** (K1) — the mean of the best
 * three working sets of the day — and not every raw set. Plotting every set
 * would draw the shape of a session's warm-up ramp rather than the shape of
 * progress.
 *
 * **One exercise has one change** (D176): its trend, the last two
 * sessions against the four before — the comparison its muscle groups'
 * figures are the weighted mean of, and the very number its row in the
 * muscle sheet carries (`exerciseChanges`). It stands at the head with its
 * state and with what it is a change of — and «mehr Gewicht» where the bar
 * decided it and not the sets' value. "Zuletzt" and "Davor" are two sets
 * and no percentage stands between them. The line is that one change
 * session by session, so it ends on the figure at the head
 * (`exerciseLine`), and an exercise that has said nothing yet draws no
 * chart but a sentence.
 *
 * **The record is the core's** (`recordOf`, handed in): the best set of all
 * time and the earlier of two days that reached it — said from the second
 * session on; the first sets the mark (A7). Nothing here compares a set.
 *
 * **Every set stands in its own unit** (K7, D238): a set typed in pounds
 * reads in pounds beside one typed in kilograms — what is printed is the
 * load the set was scored with, in the unit it was typed in (`unitOf`); a
 * set without one reads in the exercise's.
 *
 * It lies **on top of** the screen it was opened from rather than in its
 * place: the body beneath stays as it stood, held, and the sheet is there
 * again when this goes. Focus comes here when it opens and returns to where
 * it was.
 */

/** How many of an exercise's sessions the detail lists set by set. */
const DAYS_LISTED = 8;

export function ExerciseDetail({
  name,
  days,
  trend: currentTrend,
  comparison,
  exerciseName,
  change: currentChange,
  unit,
  muscle,
  record = null,
  sets = [],
  unitOf,
  onClose,
}: {
  name: string;
  comparison?: Comparison;
  exerciseName?: (key:string) => string;
  /** Its sessions, newest first. */
  days: ExerciseDay[];
  /** Its trend over all of them; absent before its first session. */
  trend: ExerciseTrend | undefined;
  /** The exercise's one change, raw; `null` while it says nothing. */
  change: number | null;
  /** The exercise's unit: the one its latest set was typed in (K7); absent, the setting's. */
  unit?: WeightUnit;
  /** The group the detail was opened from: its line takes that group's colour. */
  muscle?: MuscleGroup;
  /** Its record over all time (K1); `null` before its first session. */
  record?: StandingRecord | null;
  /** Every day of it with all of its sets, each as it was scored. */
  sets?: readonly ExerciseDayInput[];
  /** The unit a set was typed in (K7); absent, the exercise's. */
  unitOf?: (setId: string) => WeightUnit | undefined;
  onClose(): void;
}) {
  const [all, setAll] = useState(false);
  const [expanded,setExpanded]=useState(false);
  const exerciseTrend = all && comparison ? comparison.original : currentTrend;
  const change = all && comparison ? percentChange(comparison.original.ratio) : currentChange;
  const byDay = new Map(comparison?.days.map(item=>[item.date,item]));
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  // A session of another year than the running one is said with its year (D247).
  const today = useToday();
  /**
   * The day's score, rendered as the set that produced it — the load first
   * (question 20), in the exercise's unit, or the seconds of a hold.
   */
  const setText = (set: SetInput): string => scoredSetText(set, unitOf?.(set.id) ?? unit ?? weights.unit, { t, weights });
  const scoreText = (day: ExerciseDay): string => setText(day.best.set);
  const score = scoreText;
  /** The sets of each day, by day. */
  const setsOn = new Map(sets.map((day) => [day.date, day.sets]));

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
    // The screen and the sheet beneath take no input meanwhile (D244).
    const leave = standOver(() => root.current);
    root.current?.focus({ preventScroll: true });
    return () => {
      leave();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  /*
   * What the line draws, for the table that says the same in words: at each
   * session the exercise's trend as of it, where it said anything.
   */
  const asOf = new Map((exerciseTrend ? exerciseLine(exerciseTrend) : []).map((point) => [point.date, point.value]));
  const hasLine = asOf.size > 0;
  /** What the figure compares, and whether more weight on the bar decided it. */
  const caption = exerciseTrend
    ? [
        comparedText(
          { early: exerciseTrend.basis < GYM_TREND.MIN_SESSIONS, against: exerciseTrend.against, sessions: exerciseTrend.sessions },
          t,
        ),
        exerciseTrend.raised ? t('muscleSheet.raised') : null,
      ]
        .filter((part) => part !== null)
        .join(' · ')
    : null;

  const groups = latest ? groupsOf(latest.shares).map((group) => t(MUSCLE_LABEL_KEYS[group])).join(' · ') : undefined;

  return (
    <div className="gym-detail" ref={root} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1}>
      <PlaceScreen title={name} subtitle={groups} onBack={onClose}>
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
            <section className="place__section">
              <Card>
                {comparison && <TrendTabs all={all} onChange={setAll} />}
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
                {/* What the figure compares — and nothing where there is no
                    figure: «neu» compared nothing with anything (D241). */}
                {figure !== null && trend !== null ? (
                  <p className="gym-detail__caption">{caption}</p>
                ) : null}
                {comparison && !all && exerciseName && <ContextPicker comparison={comparison} name={exerciseName} />}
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
            </section>

            {/* The record (K1): from the second session on — the first sets
                the mark (A7). */}
            <section className="place__section">
              <h2 className="place__label">{t('gym.detail.record')}</h2>
              <Card>
                {record !== null && days.length > 1 ? (
                  <div className="gym-detail__record">
                    <span className="gym-detail__recordSet">{setText(record.best.set)}</span>
                    <span className="gym-detail__recordDay">{formatDayAndMonth(language, record.date, today)}</span>
                  </div>
                ) : (
                  <p className="gym-detail__lineNote gym-detail__lineNote--one">{t('gym.detail.recordFirst')}</p>
                )}
              </Card>
            </section>

            <section className="place__section">
              <h2 className="place__label">{t('gym.detail.line')}</h2>
              <Card>
                {/*
                  The line is decorative and the table below carries the
                  same sessions in words — each with its best working set
                  and the trend as of it, which is what the line draws. One
                  picture, one semantic alternative. Without a trend there
                  is no chart: a sentence says how many sessions there are
                  and when something will be said.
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
                          <th scope="row">{formatDayAndMonth(language, day.date, today)}</th>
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
            </section>

            {/* The last sessions, each with every working set — a set in
                the unit it was typed in (K7). A day whose sets were not
                handed in is named by its best set, as before. */}
            <section className="place__section">
              <h2 className="place__label">{t('gym.detail.recentDays')}</h2>
              <Card>
                {days.slice(0, expanded ? days.length : DAYS_LISTED).map((day) => {
                  const all = setsOn.get(day.date) ?? [];
                  const working = all.filter((set) => isWorkingSet(set));
                  const warmUps = all.filter((set) => set.warmUp === true).length;
                  const holdsRecord = record !== null && days.length > 1 && record.date === day.date;
                  return (
                    <div key={day.date} className="gym-detail__day">
                      <span className="gym-detail__dayName">
                        {formatWeekday(language, day.date)} · {formatDayAndMonth(language, day.date, today)}
                        {holdsRecord ? <span className="gym-detail__dayRecord">{t('gym.detail.record')}</span> : null}
                      </span>
                      <span className="gym-detail__daySets">
                        {working.length > 0 ? (
                          working.map((set) => (
                            <span key={set.id} className="gym-detail__daySet">
                              {setText(set)}
                            </span>
                          ))
                        ) : (
                          <span className="gym-detail__daySet">{score(day)}</span>
                        )}
                      </span>
                      {exerciseName && byDay.has(day.date) && <DayOrder day={byDay.get(day.date)!} name={exerciseName} />}
                      {warmUps > 0 ? (
                        <span className="gym-detail__dayNote">
                          {t(warmUps === 1 ? 'gym.detail.warmUps.one' : 'gym.detail.warmUps.many', { count: warmUps })}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
                {comparison && days.length > DAYS_LISTED && !expanded &&
                  <button className="order-more" onClick={()=>setExpanded(true)}>{language==='de'?'Alle Tage anzeigen':'Show all days'}</button>}
              </Card>
            </section>
          </>
        )}
      </PlaceScreen>
    </div>
  );
}
