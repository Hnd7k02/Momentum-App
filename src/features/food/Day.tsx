import { AdaptiveHint } from './Adaptive';
import { FinishDay } from './Weekly';
import { useToday } from '../../app/useToday';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../../components/Icons';
import { adaptiveLab } from '../../core/food/adaptive';
import { addDays } from '../../core/dates';
import { earlierMeal, foodNames } from '../../core/food/day';
import { macroShares } from '../../core/food/macros';
import { sum } from '../../core/food/nutrition';
import { slots, type Slot } from '../../core/model/v5';
import { percentText } from '../../i18n/typography';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { AreaHeader } from '../home/AreaHeader';
import { useFlow, type Page } from './context';
import { SymbolIcon, type SymbolName } from './icons';
import { MACROS, MacroArcs, MacroDot, Meter } from './macros';
import { suggested } from './Result';
import { useAgain } from './useAgain';
import { useDayName, useDayWord } from './useDayName';
import { useFigures } from './useFigures';
import './day.css';

export type DayProps = {
  /** The day that was asked for, `null` for today. What is shown is `data.day`. */
  day: string | null;
  setDay: (day: string | null) => void;
  gym: () => void;
  settings: () => void;
};

/**
 * The Gym's dock (`home.css`), to the pixel: a side keeps the room of the
 * widest word of both areas, so the button in the middle stands still when
 * one changes between Gym and Food.
 */
export function Dock() {
  const { w } = useWords(),
    t = useT(),
    { open } = useFlow();
  const side = (kind: 'scan' | 'favorites', other: 'scan' | 'favorites') => (
    <button className="dock__item" onClick={() => open({ kind, slot: suggested() })}>
      <SymbolIcon name={kind === 'scan' ? 'scan' : 'heart'} />
      <span className="dock__label">
        <span className="dock__words">
          <span>{w(kind)}</span>
          {[w(other), t('home.achievements')].map((word) => (
            <span key={word} className="dock__reserve" aria-hidden="true">
              {word}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
  return (
    <div className="dock-anchor">
      <nav className="dock" aria-label="Food">
        {side('scan', 'favorites')}
        <button className="start-button dock__start" onClick={() => open({ kind: 'search', slot: suggested() })}>
          <span className="dock__startRow">
            <span className="dock__startWord">{w('enter')}</span>
            <PlusIcon size={18} className="dock__startIcon" />
          </span>
        </button>
        {side('favorites', 'scan')}
      </nav>
    </div>
  );
}

export function Day({ day: asked, setDay, gym, settings }: DayProps) {
  const {
      data: { day },
    } = useFlow(),
    today = useToday(),
    dayName = useDayName(),
    { w } = useWords();
  // From the day that was asked for: two quick taps are two days, whatever is loaded by then.
  const shift = (days: number) => {
    const date = addDays(asked ?? today, days);
    setDay(date === today ? null : date);
  };
  return (
    <>
      <section className="food-stage">
        <AreaHeader food change={gym} settings={settings} />
        <div className="food-date">
          <button aria-label={w('dayBefore')} onClick={() => shift(-1)}>
            <ChevronLeftIcon />
          </button>
          <button className="food-date__day" onClick={() => setDay(null)}>
            <span aria-live="polite">{dayName(day)}</span>
            {day !== today && <small>{w('toToday')}</small>}
          </button>
          <button aria-label={w('dayAfter')} onClick={() => shift(1)}>
            <ChevronRightIcon />
          </button>
        </div>
        <Energy />
        {adaptiveLab && day === today && <AdaptiveHint />}
        <Macros />
      </section>
      <div className="food-body">
        <section className="card meals-card">
          <h2>{w('meals')}</h2>
          {slots.map((slot) => (
            <MealRow key={slot} slot={slot} />
          ))}
        </section>
        <FinishDay />
        <More />
      </div>
    </>
  );
}

/** What is left of the day, and what the eaten part is made of. */
function Energy() {
  const {
      data: { rows, goal },
      open,
    } = useFlow(),
    { w, n } = useWords(),
    { total } = useFigures();
  const kcal = Math.round(sum(rows, 'kcal').value),
    target = goal?.targets.kcal,
    left = target ? Math.round(target) - kcal : 0,
    { parts } = macroShares(rows);
  return (
    <button className="food-ring" onClick={() => open({ kind: 'goals' })}>
      <span className="food-ring__dial">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="47" />
          {/* A cut of 1px either side, and round ends for the stroke of 6 (`day.css`). */}
          <MacroArcs items={rows} length={target ? Math.min(1, kcal / target) : 1} r={47} gap={0.7} cap={1.02} />
        </svg>
        <strong>{n(target ? Math.abs(left) : kcal, 0)}</strong>
        <span>kcal {w(target ? (left < 0 ? 'over' : 'left') : 'eaten')}</span>
      </span>
      <span className={target ? 'food-ring__of' : 'food-ring__set'}>
        {target ? `${total(rows, 'kcal')} ${w('of')} ${n(target, 0)} kcal` : w('set')}
      </span>
      {kcal > 0 && (
        <span className="visually-hidden">
          {w('energyFrom')} {MACROS.map((m) => `${w(m)} ${percentText(Math.round(parts[m] * 100))}`).join(', ')}
        </span>
      )}
    </button>
  );
}

function Macros() {
  const {
      data: { rows, goal },
      open,
    } = useFlow(),
    { w, n } = useWords(),
    { total } = useFigures();
  return (
    <div className="macro-cols">
      {MACROS.map((m) => {
        const limit = goal?.targets[m];
        return (
          <button key={m} onClick={() => open({ kind: 'macros', macro: m })}>
            <span className="macro-cols__name">
              <MacroDot macro={m} />
              {w(m)}
            </span>
            <span className="macro-cols__figure">
              <b>{total(rows, m)}</b>
              {limit ? ` / ${n(limit, 0)}` : ''} g
            </span>
            {limit ? <Meter value={sum(rows, m).value / limit} macro={m} /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** One meal: what was eaten and how much, or the same as last time with one tap. */
function MealRow({ slot }: { slot: Slot }) {
  const { data, open } = useFlow(),
    { w } = useWords(),
    { total } = useFigures(),
    dayWord = useDayWord();
  const eaten = data.rows.filter((row) => row.slot === slot),
    earlier = eaten.length ? [] : earlierMeal(data.before, slot),
    again = useAgain(earlier);
  const shown = eaten.length ? eaten : earlier,
    like = earlier[0] && w('likeDay').replace('{day}', dayWord(earlier[0].date));
  return (
    <div className="meal-row" data-empty={!eaten.length || undefined}>
      <button className="meal-row__open" onClick={() => open({ kind: 'slot', slot })}>
        <SymbolIcon name={slot} />
        <span className="meal-row__text">
          <span className="meal-row__name">{w(slot)}</span>
          {shown.length > 0 && (
            <small>
              {like && total(shown, 'kcal') + ' kcal · '}
              {foodNames(shown)}
            </small>
          )}
        </span>
        {eaten.length > 0 && (
          <span className="meal-row__kcal">
            <b>{total(eaten, 'kcal')}</b> kcal
          </span>
        )}
      </button>
      {like && (
        <button className="again" aria-label={w(slot) + ': ' + like} onClick={again}>
          <span>{like}</span>
        </button>
      )}
      <button className="food-plus" aria-label={w(slot) + ' +'} onClick={() => open({ kind: 'search', slot })}>
        <PlusIcon />
      </button>
    </div>
  );
}

/** The ways on from the day: rare enough to stand beneath the meals. */
function More() {
  const {
      data: { goal },
      open,
    } = useFlow(),
    { w, n } = useWords();
  const target = goal?.targets.kcal;
  const rows: { icon: SymbolName; name: string; to: Page['kind']; value?: string }[] = [
    { icon: 'leaf', name: `${w('vitamins')} & ${w('minerals')}`, to: 'nutrients' },
    { icon: 'meals', name: w('mine'), to: 'meals' },
    { icon: 'goal', name: w('goals'), to: 'goals', value: target ? n(target, 0) + ' kcal' : undefined },
    { icon: 'week', name: w('weeklyReport'), to: 'week' },
  ];
  return (
    <div className="card more-card">
      {rows.map(({ icon, name, to, value }) => (
        <button key={to} className="more-row" onClick={() => open({ kind: to })}>
          <SymbolIcon name={icon} />
          <span>{name}</span>
          {value && <small>{value}</small>}
          <ChevronRightIcon size={16} />
        </button>
      ))}
    </div>
  );
}
