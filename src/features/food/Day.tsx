import { AdaptiveHint } from './Adaptive';
import { FinishDay } from './Weekly';
import { useToday } from '../../app/useToday';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { adaptiveLab } from '../../core/food/adaptive';
import { addDays } from '../../core/dates';
import { sum } from '../../core/food/nutrition';
import { slots } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { AreaHeader } from '../home/AreaHeader';
import { useFlow } from './context';
import { SymbolIcon } from './icons';
import { MACROS, MacroArcs, Meter } from './macros';
import { suggested } from './Result';
import { useDayName } from './useDayName';
import './day.css';

export type DayProps = {
  setDay: (day: string | null) => void;
  gym: () => void;
  settings: () => void;
};
export function Dock() {
  const { w } = useWords(),
    { open } = useFlow();
  return (
    <div className="dock-anchor">
      <nav className="dock" aria-label="Food">
        <button className="dock__item" onClick={() => open({ kind: 'search', slot: suggested(), typing: true })}>
          <SearchIcon />
          <span className="dock__label">{w('search')}</span>
        </button>
        <button className="start-button dock__start" onClick={() => open({ kind: 'scan', slot: suggested() })}>
          <SymbolIcon name="scan" />
          {w('scan')}
        </button>
        <button className="dock__item" onClick={() => open({ kind: 'favorites', slot: suggested() })}>
          <SymbolIcon name="heart" />
          <span className="dock__label">{w('favorites')}</span>
        </button>
      </nav>
    </div>
  );
}
export function Day({ setDay, gym, settings }: DayProps) {
  const {
      data: { day, rows, goal },
      open,
    } = useFlow(),
    today = useToday(),
    dayName = useDayName(),
    { w, n } = useWords();
  const kcal = sum(rows, 'kcal').value,
    target = goal?.targets.kcal;
  const delta = target ? target - kcal : kcal;
  const goals = () => open({ kind: 'goals' });
  const shift = (days: number) => {
    const date = addDays(day, days);
    setDay(date === today ? null : date);
  };
  return (
    <>
      <section className="food-stage">
        <AreaHeader food change={gym} settings={settings} />
        <div className="food-date">
          <button aria-label={w('prev')} onClick={() => shift(-1)}>
            <ChevronLeftIcon />
          </button>
          <button onClick={() => setDay(null)}>{dayName(day)}</button>
          <button aria-label={w('next')} onClick={() => shift(1)}>
            <ChevronRightIcon />
          </button>
        </div>
        <button className="food-ring" onClick={goals}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" />
            <MacroArcs items={rows} length={target ? Math.min(1, kcal / target) : 0} r={46} gap={2} />
          </svg>
          <strong>{n(Math.abs(delta), 0)}</strong>kcal {target ? (delta < 0 ? w('over') : w('left')) : ''}
        </button>
        <button className="energy" onClick={goals}>
          {target ? n(kcal, 0) + ' ' + w('of') + ' ' + n(target, 0) + ' kcal' : w('set')}
        </button>
        {adaptiveLab && day === today && <AdaptiveHint />}
        <div className="macro-cols">
          {MACROS.map((m) => {
            const { value, known, partial } = sum(rows, m),
              limit = goal?.targets[m];
            return (
              <button key={m} onClick={() => open({ kind: 'macros', macro: m })}>
                <b>{w(m)}</b>
                <span>
                  {known ? (partial ? '≥ ' : '') + n(value, 0) : rows.length ? '–' : '0'}
                  {limit ? ' / ' + n(limit, 0) : ''} g
                </span>
                <Meter value={limit ? value / limit : 0} macro={m} />
              </button>
            );
          })}
        </div>
        <div className="food-links">
          <button onClick={() => open({ kind: 'nutrients' })}>
            <SymbolIcon name="leaf" />
            {w('vitamins')} &amp; {w('minerals')}
            <ChevronRightIcon size={15} />
          </button>
          <button onClick={goals}>
            <SymbolIcon name="goal" />
            {w('goals')}
            <ChevronRightIcon size={15} />
          </button>
        </div>
      </section>
      <div className="food-body">
        <section className="card">
          <h2>{w('meals')}</h2>
          {slots.map((slot) => {
            const items = rows.filter((r) => r.slot === slot);
            return (
              <div className="food-row" key={slot}>
                <SymbolIcon name={slot} />
                <button className="stretch" onClick={() => open({ kind: 'slot', slot })}>
                  {w(slot)}
                </button>
                <span>{items.length ? n(sum(items, 'kcal').value, 0) + ' kcal' : '–'}</span>
                <button
                  className="food-plus"
                  aria-label={w(slot) + ' +'}
                  onClick={() => open({ kind: 'search', slot })}
                >
                  <PlusIcon />
                </button>
              </div>
            );
          })}
        </section>
        <FinishDay />
        <button className="card food-row" onClick={() => open({ kind: 'meals' })}>
          <SymbolIcon name="meals" />
          <b className="stretch">{w('mine')}</b>
          <ChevronRightIcon />
        </button>
      </div>
    </>
  );
}
