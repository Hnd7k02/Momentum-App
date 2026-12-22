import { useState } from 'react';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { LoadFailure } from '../../components';
import { ChevronLeftIcon, ChevronRightIcon } from '../../components/Icons';
import { addDays, diffInDays, type DateKey } from '../../core/dates';
import { chartTop, countedDays, goalStretches, type FoodDay } from '../../core/food/days';
import { macroShares } from '../../core/food/macros';
import { sum } from '../../core/food/nutrition';
import { formatDayAndMonth, formatWeekdayShort } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { loadDays } from '../../storage/services/foodService';
import { useFlow } from './context';
import { MACROS, MacroDot } from './macros';
import { useDayName } from './useDayName';
import { useFigures } from './useFigures';

/**
 * Seven days at a glance: how much, of what, and against which goal. The
 * figures above the chart are the average of its days, or the day that was
 * tapped.
 */
export function SevenDays({ show }: { show: (day: DateKey) => void }) {
  const { data } = useFlow(),
    { w, language } = useWords(),
    t = useT(),
    today = useToday(),
    version = useDataVersion();
  // It opens on the seven days that hold the day it was opened from; the last ones end today.
  const [weeks, setWeeks] = useState(() => Math.max(0, Math.floor(diffInDays(data.day, today) / 7))),
    [picked, setPicked] = useState<DateKey | null>(null);
  const last = addDays(today, -7 * weeks);
  const { state, reload } = useLoadable(() => loadDays(last), [last], [version]);
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  const move = (by: number) => {
    setPicked(null);
    setWeeks(weeks + by);
  };
  const days = state.status === 'ready' ? state.value : null;
  return (
    <section className="card seven" aria-busy={days?.[6]?.day !== last}>
      <div className="seven__range">
        <button aria-label={w('sevenBefore')} onClick={() => move(1)}>
          <ChevronLeftIcon />
        </button>
        <h2 aria-live="polite">
          {weeks === 0
            ? w('sevenDays')
            : `${formatDayAndMonth(language, addDays(last, -6), today)} – ${formatDayAndMonth(language, last, today)}`}
        </h2>
        <button aria-label={w('sevenAfter')} disabled={weeks === 0} onClick={() => move(-1)}>
          <ChevronRightIcon />
        </button>
      </div>
      {days ? <Chart days={days} picked={picked} pick={setPicked} show={show} /> : <div className="seven__wait" />}
    </section>
  );
}

function Chart({
  days,
  picked,
  pick,
  show,
}: {
  days: FoodDay[];
  picked: DateKey | null;
  pick: (day: DateKey | null) => void;
  show: (day: DateKey) => void;
}) {
  const { w, n, language } = useWords(),
    { total } = useFigures(),
    dayName = useDayName(),
    today = useToday();
  const chosen = days.find(({ day }) => day === picked),
    counted = countedDays(days, today),
    top = chartTop(days),
    stretches = goalStretches(days);
  const rows = chosen ? chosen.rows : counted.flatMap((day) => day.rows),
    count = chosen ? 1 : counted.length,
    mean = (value: number) => n(value / Math.max(1, count), 0),
    targets = (chosen ?? days[days.length - 1])?.goal?.targets,
    goal = targets?.kcal,
    empty = !rows.length;
  return (
    <>
      <div className="seven__head">
        <p>
          <b>{empty ? '–' : total(rows, 'kcal', mean)}</b> kcal
          <small>
            {chosen
              ? dayName(chosen.day)
              : count
                ? `${w('perDay')} · ${w(count === 1 ? 'dayWith' : 'daysWith').replace('{n}', String(count))}`
                : w(days.some((day) => day.rows.length) ? 'noFullDay' : 'noneInSeven')}
          </small>
        </p>
        {chosen ? (
          <button className="seven__open" onClick={() => show(chosen.day)}>
            {w('openDay')}
            <ChevronRightIcon size={16} />
          </button>
        ) : (
          !!goal && (
            <span className="seven__goal">
              <i aria-hidden="true" />
              {w('goalOf')} {n(goal, 0)}
            </span>
          )
        )}
      </div>
      <div className="seven__chart" data-picked={chosen ? '' : undefined}>
        {days.map(({ day, rows: eaten }) => {
          const kcal = sum(eaten, 'kcal').value,
            { parts, rest } = macroShares(eaten);
          return (
            <button
              key={day}
              className="seven__day"
              aria-pressed={day === picked}
              aria-label={`${dayName(day)}: ${eaten.length ? `${total(eaten, 'kcal')} kcal` : w('noEntries')}`}
              onClick={() => pick(day === picked ? null : day)}
            >
              <span className="seven__plot">
                {kcal > 0 && (
                  <span className="seven__bar" style={{ height: `${(kcal / top) * 100}%` }}>
                    {rest > 0.004 && <i data-macro="rest" style={{ flexGrow: rest }} />}
                    {[...MACROS].reverse().map((m) => parts[m] > 0.004 && <i key={m} data-macro={m} style={{ flexGrow: parts[m] }} />)}
                  </span>
                )}
              </span>
              <span className="seven__name">{day === today ? w('today') : formatWeekdayShort(language, day)}</span>
            </button>
          );
        })}
        {top > 0 && (
          <span className="seven__goals" aria-hidden="true">
            {stretches.map(({ from, days: length, kcal }) => (
              <i
                key={from}
                style={{ left: `${(from / 7) * 100}%`, width: `${(length / 7) * 100}%`, bottom: `${(kcal / top) * 100}%` }}
              />
            ))}
          </span>
        )}
      </div>
      <div className="seven__macros">
        {MACROS.map((m) => {
          const target = targets?.[m];
          return (
            <span key={m}>
              <span>
                <MacroDot macro={m} />
                {w(m)}
              </span>
              <span>
                <b>{empty ? '–' : total(rows, m, mean)}</b>
                {target ? ` / ${n(target, 0)}` : ''} g
              </span>
            </span>
          );
        })}
      </div>
    </>
  );
}
