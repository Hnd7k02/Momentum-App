import { adaptiveLab } from '../../core/food/adaptive';
import { AdaptiveHint } from './Adaptive';
import { FinishDay } from './Weekly';
import { useLayoutEffect, useRef, useState } from 'react';
import { useBackLayer } from '../../app/backLayer';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useToast, useToastLift } from '../../components/Toast';
import { StageBand } from '../../components/Stage';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { LoadFailure } from '../../components';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { AreaHeader } from '../home/AreaHeader';
import { slots, type Entry } from '../../core/model/v5';
import { addDays } from '../../core/dates';
import { sum } from '../../core/food/nutrition';
import { changeEntries, loadDiary } from '../../storage/services/foodService';
import { Context, useFlow, type Page, type Flow } from './context';
import { SymbolIcon } from './icons';
import { GoalsPage, Nutrients } from './Goals';
import { Library, ProductPage, Manual, RecipePage, MealList } from './Library';
import { Scanner } from './Scanner';
import './food.css';
type Props = {
  openScanner?: boolean;
  openGoals?: boolean;
  day: string | null;
  position: number;
  setDay: (day: string | null) => void;
  gym: () => void;
  settings: () => void;
};
export default function FoodScreen(props: Props) {
  const today = useToday(),
    version = useDataVersion(),
    t = useT(),
    toast = useToast(),
    { w } = useWords();
  // Pin an open form to its original day even across midnight.
  const [stack, set] = useState<(Page & { day?: string })[]>(() =>
    props.openScanner
      ? [{ kind: 'day' }, { kind: 'scan', day: today }]
      : props.openGoals
        ? [{ kind: 'day' }, { kind: 'goals', day: today }]
        : [{ kind: 'day' }],
  );
  const day = stack[1]?.day ?? props.day ?? today;
  const { state, reload } = useLoadable(() => loadDiary(day), [day], [version]);
  const busy = useRef(false);
  const top = stack.length - 1;
  useToastLift(top === 0 ? 'calc(var(--dock-offset) + var(--dock-height))' : null);
  const write: Flow['write'] = (fn, after) => {
    if (busy.current) return;
    busy.current = true;
    void fn()
      .then(after)
      .catch(() => toast({ message: t('error.action') }))
      .finally(() => {
        busy.current = false;
      });
  };
  const home = () => set([{ kind: 'day' }]);
  const back = () => set((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const open = (p: Page) => set((s) => [...s, { ...p, day }]);
  const book = (rows: Entry[], previous: Entry[] = []) =>
    write(
      () => changeEntries(rows, previous, true),
      () => {
        home();
        toast({
          message: w(rows.length ? 'added' : 'removed'),
          action: { label: w('undo'), run: () => write(() => changeEntries(previous, rows)) },
        });
      },
    );
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  if (state.status !== 'ready' || state.value.day !== day)
    return (
      <div className="stage-placeholder" aria-busy="true">
        {w('loading')}
      </div>
    );
  const data = state.value;
  return (
    <div className="place food">
      {stack.map((page, i) => (
        <Context.Provider
          key={i}
          value={{ data, page, open, back, home, write, book, backToRecipe: () => set((s) => s.slice(0, i + 1)) }}
        >
          <Layer {...props} active={i === top} />
        </Context.Provider>
      ))}
    </div>
  );
}
function Layer({ active, ...props }: Props & { active: boolean }) {
  const { back, page, data } = useFlow(),
    { w } = useWords();
  const ref = useRef<HTMLDivElement>(null);
  const kind = page.kind;
  useBackLayer(kind !== 'day', back);
  useLayoutEffect(() => {
    if (kind === 'day' && ref.current) ref.current.scrollTop = props.position;
    else ref.current?.focus({ preventScroll: true });
  }, []);
  const titles = {
    day: 'today',
    search: 'food',
    scan: 'scan',
    manual: 'manual',
    product: 'entry',
    recipe: 'mine',
    favorites: 'favorites',
    slot: page.slot ?? 'breakfast',
    meals: 'mine',
    goals: 'daily',
    macros: 'macros',
    nutrients: 'nutrients',
  } as const;
  return (
    <div className="food-layer" hidden={!active}>
      <div ref={ref} className="place__scroll" data-scroll-port={kind === 'day' ? '' : undefined} tabIndex={-1}>
        <div className="place__ground">
          {kind === 'day' ? (
            <Day {...props} />
          ) : (
            <>
              <header className="food-head">
                <button className="stage-button" aria-label={w('prev')} onClick={back}>
                  <ChevronLeftIcon />
                </button>
                <div>
                  <h1>{w(titles[kind])}</h1>
                  <small>{dateLabel(data.day)}</small>
                </div>
              </header>
              <div className="food-body">
                {kind === 'goals' ? (
                  <GoalsPage />
                ) : kind === 'nutrients' || kind === 'macros' ? (
                  <Nutrients />
                ) : kind === 'slot' || kind === 'meals' ? (
                  <MealList />
                ) : kind === 'product' ? (
                  <ProductPage />
                ) : kind === 'manual' ? (
                  <Manual />
                ) : kind === 'recipe' ? (
                  <RecipePage />
                ) : kind === 'scan' ? (
                  active && <Scanner />
                ) : (
                  <Library active={active} />
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <StageBand />
      {kind === 'day' && <Dock />}
    </div>
  );
}
function dateLabel(day: string) {
  return day.split('-').reverse().join('.');
}
function Dock() {
  const { w } = useWords(),
    { open } = useFlow();
  return (
    <div className="dock-anchor">
      <nav className="dock" aria-label="Food">
        <button className="dock__item" onClick={() => open({ kind: 'search' })}>
          <SearchIcon />
          <span className="dock__label">{w('search')}</span>
        </button>
        <button className="start-button dock__start" onClick={() => open({ kind: 'scan' })}>
          <SymbolIcon name="scan" />
          {w('scan')}
        </button>
        <button className="dock__item" onClick={() => open({ kind: 'favorites' })}>
          <SymbolIcon name="heart" />
          <span className="dock__label">{w('favorites')}</span>
        </button>
      </nav>
    </div>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="food-meter">
      <i style={{ width: Math.min(100, value * 100) + '%' }} />
    </span>
  );
}
function Day({ setDay, gym, settings }: Props) {
  const {
      data: { day, rows, goal },
      open,
    } = useFlow(),
    today = useToday(),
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
          <button onClick={() => setDay(null)}>{day === today ? w('today') : dateLabel(day)}</button>
          <button aria-label={w('next')} onClick={() => shift(1)}>
            <ChevronRightIcon />
          </button>
        </div>
        <button className="food-ring" onClick={goals}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" />
            <circle
              cx="50"
              cy="50"
              r="46"
              pathLength="100"
              strokeDasharray={(target ? Math.min(100, (kcal / target) * 100) : 0) + ' 100'}
            />
          </svg>
          <strong>{n(Math.abs(delta), 0)}</strong>kcal {target ? (delta < 0 ? w('over') : w('left')) : ''}
        </button>
        <button className="energy" onClick={goals}>
          {target ? n(kcal, 0) + ' ' + w('of') + ' ' + n(target, 0) + ' kcal' : w('set')}
        </button>
        {adaptiveLab && day === today && <AdaptiveHint />}
        <div className="macro-cols">
          {(['protein', 'carbs', 'fat'] as const).map((m) => {
            const { value, known, partial } = sum(rows, m),
              limit = goal?.targets[m];
            return (
              <button key={m} onClick={() => open({ kind: 'macros', macro: m })}>
                <b>{w(m)}</b>
                <span>
                  {known ? (partial ? '≥ ' : '') + n(value, 0) : rows.length ? '–' : '0'}
                  {limit ? ' / ' + n(limit, 0) : ''} g
                </span>
                <Meter value={limit ? value / limit : 0} />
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
