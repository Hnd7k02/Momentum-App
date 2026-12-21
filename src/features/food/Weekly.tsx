import { useEffect, useState } from 'react';
import { native } from '../../ios/bridge';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { LoadFailure } from '../../components';
import { confirmation, confirmed } from '../../core/food/weekly';
import { formatDayAndMonth } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { setWeekly, setComplete, loadWeeks } from '../../storage/services/foodService';
import { useFlow } from './context';

export function FinishDay() {
  const {
    data: { day, rows, weekly, mark },
    write,
  } = useFlow();
  const { w } = useWords();
  const today = useToday();
  if (!weekly || day > today || !rows.length) return null;
  const value = confirmation(day, rows);
  const complete = confirmed(mark, value);
  return (
    <section className="card">
      <label className="food-row">
        <span>{w('completeDay')}</span>
        <input
          type="checkbox"
          disabled={!value}
          checked={complete}
          onChange={() => write(() => setComplete(day, complete ? null : value))}
        />
      </label>
      {!value && <p>{w('missingKcal')}</p>}
    </section>
  );
}

function Summary() {
  const { language, w, n } = useWords();
  const t = useT();
  const today = useToday();
  const version = useDataVersion();
  const { unit, formatBodyweight } = useWeights();
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!native) return;
    const refresh = () => { if (!document.hidden) setActive(n => n + 1); };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  const { state, reload } = useLoadable(() => loadWeeks(today), [today], [version, active]);
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  if (state.status !== 'ready') return <p aria-busy="true">…</p>;
  const { weeks, trend, count, days, meanKcal, recurring } = state.value;
  return (
    <div className="weekly-report">
      <p>{w('closedWeeks')}</p>
      {native && state.value.healthEmpty && <p role="status">{language === 'de'
        ? 'Keine Messwerte aus Apple Health verfügbar. Manuell eintragen unter Einstellungen → Körpergewicht.'
        : 'No Apple Health measurements available. Enter manually in Settings → Body weight.'}</p>}
      {trend !== null ? (
        <div className="goal-result">
          <div>
            {count} {w('weekWindow')}
            <b>
              {trend > 0 ? '+' : trend < 0 ? '−' : ''}
              {formatBodyweight(Math.abs(trend))} {unit} / {w('perWeek')}
            </b>
            {meanKcal !== null && (
              <span>Ø {n(meanKcal, 0)} kcal · {days} {w('confirmedDays')}</span>
            )}
          </div>
        </div>
      ) : (
        <p>{w(recurring ? 'repeatedGaps' : 'minWeeks')}</p>
      )}
      {weeks
        .slice()
        .reverse()
        .map((week) => (
          <div className="food-row" key={week.date}>
            <div>
              <b>{formatDayAndMonth(language, week.date, today)}</b>
              <br />
              {week.days}/7 {w('diaryDays')}
              <br />
              {week.weighed}/7 {w('weightDays')}
            </div>
            <div>
              {week.average === null ? '–' : n(week.average, 0) + ' kcal'}
              <br />
              {week.kg === null ? '–' : formatBodyweight(week.kg) + ' ' + unit}
            </div>
          </div>
        ))}
      <p>{w('weeklyExplain')}</p>
    </div>
  );
}

/** The weekly history, switched on and read in one place. */
export function WeekPage() {
  const {
    data: { weekly },
    write,
  } = useFlow();
  const { w } = useWords();
  return (
    <section className="card weekly">
      <label className="food-row">
        <b>{w('weeklyReport')}</b>
        <input type="checkbox" checked={weekly} onChange={() => write(() => setWeekly(!weekly))} />
      </label>
      {weekly ? <Summary /> : <p>{w('weeklyOptIn')}</p>}
    </section>
  );
}
