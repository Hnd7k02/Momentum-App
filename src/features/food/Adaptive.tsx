import { useState } from 'react';
import { useWeights } from '../../app/useWeights';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToast } from '../../components/Toast';
import { LoadFailure } from '../../components';
import type { AdaptivePlan } from '../../core/model/reviews';
import type { Reason } from '../../core/food/adaptive';
import { useWords } from '../../i18n/v5';
import { formatDayAndMonth } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import {
  configureAdaptive,
  decideGoals,
  reviewGoals,
  undoGoals,
  type ReviewState,
} from '../../storage/services/adaptiveGoals';
import { Choices, Field, numeric } from './GoalFields';
import { useFlow } from './context';

function useReview() {
  const {
    data: { day },
  } = useFlow();
  const version = useDataVersion();
  return useLoadable(() => reviewGoals(day), [day], [version]);
}

export function AdaptiveHint() {
  const { state } = useReview();
  const { open } = useFlow();
  const { language } = useWords();
  if (state.status !== 'ready' || state.refreshFailed || state.value?.result.kind !== 'change') return null;
  return (
    <button className="adaptive-hint" onClick={() => open({ kind: 'goals', adaptive: true })}>
      {language === 'de' ? 'Testprofil · Ziel überprüfen' : 'Test profile · Review goal'} ›
    </button>
  );
}

export function AdaptivePanel() {
  const { state, reload } = useReview();
  const t = useT();
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  if (state.status !== 'ready') return <p aria-busy="true">…</p>;
  return state.value ? <Decision key={JSON.stringify(state.value)} shown={state.value} /> : <Setup />;
}

function Setup() {
  const { language, w } = useWords();
  const { formatBodyweight, unit } = useWeights();
  const de = language === 'de';
  const { write } = useFlow();
  const [age, setAge] = useState('30');
  const [height, setHeight] = useState('180');
  const [eligible, setEligible] = useState(false);
  const [pace, setPace] = useState<AdaptivePlan['pace']>(0);
  const cm = numeric(height);
  const years = numeric(age);
  const valid = Number.isInteger(years) && years >= 18 && years <= 64 && cm >= 140 && cm <= 215;
  return (
    <>
      <section className="card">
        <h2>{de ? 'Testprofil · 4 Wochen' : 'Test profile · 4 weeks'}</h2>
        <p>
          {de
            ? 'Einmal pro Woche den Trend prüfen. Änderungen gelten erst nach deiner Bestätigung.'
            : 'Review the trend once a week. Only changes you confirm will take effect.'}
        </p>
        <Choices<number>
          label={de ? 'Gewicht' : 'Weight'}
          value={Math.sign(pace)}
          options={[
            [-1, de ? 'Senken' : 'Lose'],
            [0, de ? 'Halten' : 'Maintain'],
            [1, de ? 'Erhöhen' : 'Gain'],
          ]}
          change={(v) => setPace(v === 0 ? 0 : v < 0 ? -200 : 200)}
        />
        {pace !== 0 && (
          <Choices<number>
            label={unit + ' / ' + w('perWeek')}
            value={Math.abs(pace)}
            options={[
              [200, formatBodyweight(0.2)],
              [300, formatBodyweight(0.3)],
            ]}
            change={(v) => setPace((Math.sign(pace) * v) as AdaptivePlan['pace'])}
          />
        )}
      </section>
      <section className="card">
        <div className="goal-numbers">
          <Field label={w('age')} value={age} change={setAge} unit={w('years')} />
          <Field label={w('height')} value={height} change={setHeight} unit="cm" />
        </div>
        {!valid && (
          <p role="alert">
            {de ? 'Testbereich 18–64 Jahre und 140–215 cm.' : 'Test range 18–64 years and 140–215 cm.'}
          </p>
        )}
        <label className="food-row">
          <span>
            {de
              ? 'Gesunde Testperson, weder schwanger noch stillend'
              : 'Healthy test participant, neither pregnant nor nursing'}
          </span>
          <input type="checkbox" checked={eligible} onChange={(e) => setEligible(e.target.checked)} />
        </label>
      </section>
      <p>
        {de
          ? 'Nur für das Beispielprofil. Die Rechenregeln sind noch nicht fachlich geprüft.'
          : 'Example data only. These rules have not been clinically reviewed.'}
      </p>
      <button
        className="primary"
        disabled={!eligible || !valid}
        onClick={() => write(() => configureAdaptive({ age: years, cm, pace, eligible }))}
      >
        {de ? 'Wochen auswerten' : 'Review weeks'}
      </button>
    </>
  );
}

const reasons: Record<Reason, [string, string]> = {
  coverage: [
    'Mindestens drei volle Wochen seit dem letzten Zielwechsel nötig. Je Woche sechs bestätigte Tage und drei Wiegetage.',
    'Wait for three full weeks with six confirmed days and three weigh-ins each since the last change.',
  ],
  eligibility: [
    'Nur mit geeignetem Testprofil und aktueller Bestätigung verfügbar.',
    'Requires an eligible test profile with recent confirmation.',
  ],
  gaps: ['Wiederkehrende Lücken im Tagebuch. Das Ziel bleibt gleich.', 'Recurring diary gaps. Goal unchanged.'],
  intake: [
    'Die erfassten Kalorien weichen zu stark vom Ziel ab. Überprüfe die Einträge.',
    'Logged intake differs too much from the goal. Check the diary.',
  ],
  volatile: [
    'Die Gewichte schwanken stark. Eine weitere Woche abwarten.',
    'Weights vary too much. Wait another week.',
  ],
  wait: [
    'Der Trend ist noch uneindeutig. Eine weitere Woche abwarten.',
    'The trend is not consistent yet. Wait another week.',
  ],
  kept: ['Ziel beibehalten. Nächste Prüfung kommende Woche.', 'Goal kept. Next review is next week.'],
  limit: [
    'Kein passendes Ziel im Testbereich. Die Werte bleiben unverändert.',
    'No suitable goal in the test range. Values unchanged.',
  ],
  onTrack: ['Der Verlauf passt zum Ziel. Keine Änderung nötig.', 'On track. No change needed.'],
};

function Decision({ shown }: { shown: ReviewState }) {
  const { result, history, plan, day } = shown;
  const { language, n, w } = useWords();
  const de = language === 'de';
  const { home, write } = useFlow();
  const toast = useToast();
  const [confirmed, setConfirmed] = useState(false);
  const change = result.kind === 'change' ? result : null;
  const { formatBodyweight, unit } = useWeights();
  const rate = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + formatBodyweight(Math.abs(v)) + ' ' + unit;
  function apply() {
    if (!change) return;
    write(async () => {
      const applied = await decideGoals(shown, change.carbs === null ? 'apply' : 'adjustCarbs');
      if (!applied) return;
      home();
      toast({
        message: de ? 'Testziel gespeichert' : 'Test goal saved',
        action: { label: w('undo'), run: () => write(() => undoGoals(applied)) },
      });
    });
  }
  return (
    <>
      {change && (
        <div className="goal-result">
          <div>
            {de ? 'Ab' : 'From'} {formatDayAndMonth(language, day, day)}
            <b>{n(change.kcal, 0)} kcal</b>
          </div>
          <div>
            {de ? 'Bisher' : 'Previous'}
            <b>{n(change.from.targets.kcal!, 0)} kcal</b>
          </div>
        </div>
      )}
      <section className="card" role="status">
        <h2>
          {de ? 'Testprofil' : 'Test profile'}
          {history.count > 0 && (
            <>
              {' '}
              · {history.count}{' '}
              {de ? (history.count === 1 ? 'Woche' : 'Wochen') : history.count === 1 ? 'week' : 'weeks'}
            </>
          )}
        </h2>
        {result.kind !== 'change' && <p>{reasons[result.kind][de ? 0 : 1]}</p>}
        {history.trend !== null && history.meanKcal !== null && (
          <>
            <div className="food-row">
              <span>
                {de ? 'Ziel' : 'Goal'} / {w('perWeek')}
              </span>
              <b>{rate(plan.pace / 1000)}</b>
            </div>
            <div className="food-row">
              <span>Trend / {w('perWeek')}</span>
              <b>{rate(history.trend)}</b>
            </div>
            <div className="food-row">
              <span>
                {history.days} {w('confirmedDays')}
              </span>
              <b>Ø {n(history.meanKcal, 0)} kcal</b>
            </div>
          </>
        )}
        {change && (
          <p>
            {de
              ? 'Der Trend liegt wiederholt ' +
                (change.kcal < change.from.targets.kcal! ? 'über' : 'unter') +
                ' dem Ziel. Daher im Beispiel 100 kcal pro Tag ' +
                (change.kcal < change.from.targets.kcal! ? 'weniger.' : 'mehr.')
              : 'The trend repeatedly missed the goal. This example tests a step of 100 kcal per day.'}
          </p>
        )}
      </section>
      {change && (
        <>
          {change.carbs !== null && (
            <section className="card">
              <h2>{de ? 'Makros abstimmen' : 'Match macros'}</h2>
              <p>
                {de ? 'Die bisherigen Makros ergeben ' : 'Existing macros add up to '}
                {n(Math.abs(change.difference), 1)} kcal{' '}
                {change.difference < 0 ? (de ? 'zu viel.' : 'too much.') : de ? 'zu wenig.' : 'too little.'}{' '}
                {de ? 'Protein und Fett bleiben gleich.' : 'Protein and fat stay the same.'}
              </p>
              <label className="food-row">
                <span>
                  {w('carbs')} · {n(change.from.targets.carbs!, 2)} → {n(change.carbs, 2)} g
                </span>
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              </label>
            </section>
          )}
          <button className="primary" disabled={change.carbs !== null && !confirmed} onClick={apply}>
            {de ? 'Übernehmen' : 'Apply'}
          </button>
          <button
            onClick={() =>
              write(async () => {
                await decideGoals(shown, 'keep');
              })
            }
          >
            {de ? 'Beibehalten' : 'Keep current goal'}
          </button>
        </>
      )}
      <button className="link" onClick={() => write(() => configureAdaptive(null), home)}>
        {de ? 'Manuell fortfahren' : 'Switch to manual'}
      </button>
    </>
  );
}
