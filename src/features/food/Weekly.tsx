import { useEffect, useState } from 'react';
import { native } from '../../ios/bridge';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { LoadFailure } from '../../components';
import type { DateKey } from '../../core/dates';
import { confirmation, confirmed } from '../../core/food/weekly';
import { formatDayAndMonth } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { setWeekly, setComplete, loadWeeks } from '../../storage/services/foodService';
import { useFlow } from './context';
import { SevenDays } from './SevenDays';
import './week.css';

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
  const logged = weeks.some((week) => week.days || week.weighed);
  return (
    <section className="card week-report">
      {native && state.value.healthEmpty && <p role="status">{language === 'de'
        ? 'Keine Messwerte aus Apple Health verfügbar. Manuell eintragen unter Einstellungen → Körpergewicht.'
        : 'No Apple Health measurements available. Enter manually in Settings → Body weight.'}</p>}
      {trend !== null ? (
        <div className="week-trend">
          <small>
            {count} {w('weekWindow')}
          </small>
          <p>
            <b>
              {trend > 0 ? '+' : trend < 0 ? '−' : ''}
              {formatBodyweight(Math.abs(trend))}
            </b>{' '}
            {unit} / {w('perWeek')}
          </p>
          {meanKcal !== null && (
            <small>
              Ø {n(meanKcal, 0)} kcal · {days} {w('confirmedDays')}
            </small>
          )}
        </div>
      ) : (
        <p>{w(recurring ? 'repeatedGaps' : 'minWeeks')}</p>
      )}
      {logged ? <h2>{w('closedWeeks')}</h2> : <p>{w('confirmHow')}</p>}
      {(logged ? weeks : [])
        .slice()
        .reverse()
        .map((week) => (
          <div className="week-row" key={week.date}>
            <span>
              {formatDayAndMonth(language, week.date, today)}
              <small>
                <span>{`${week.days}/7 ${w('diaryDays')} ·`}</span>{' '}
                <span>{`${week.weighed}/7 ${w('weightDays')}`}</span>
              </small>
            </span>
            <span>
              {week.average === null ? '–' : n(week.average, 0) + ' kcal'}
              <small>{week.kg === null ? '–' : formatBodyweight(week.kg) + ' ' + unit}</small>
            </span>
          </div>
        ))}
      {logged && <p>{w('weeklyExplain')}</p>}
    </section>
  );
}

/** The last days as they were entered, and beneath them what the weight did meanwhile, for whoever wants to know. */
export function WeekPage({ show }: { show: (day: DateKey) => void }) {
  const {
    data: { weekly },
    write,
  } = useFlow();
  const { w } = useWords();
  return (
    <>
      <SevenDays show={show} />
      <section className="card week-switch">
        <label className="food-row">
          <b>{w('weeklyCompare')}</b>
          <input type="checkbox" checked={weekly} onChange={() => write(() => setWeekly(!weekly))} />
        </label>
        {!weekly && <p>{w('weeklyOptIn')}</p>}
      </section>
      {weekly && <Summary />}
    </>
  );
}
