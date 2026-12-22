import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useBackLayer } from '../../app/backLayer';
import { useDataVersion } from '../../app/useDataVersion';
import { useKeyboardFit } from '../../app/useKeyboardFit';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useToast, useToastLift } from '../../components/Toast';
import { StageBand } from '../../components/Stage';
import { ChevronLeftIcon } from '../../components/Icons';
import { LoadFailure } from '../../components';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { sum } from '../../core/food/nutrition';
import type { Entry } from '../../core/model/v5';
import { changeEntries, loadDiary } from '../../storage/services/foodService';
import { Context, useFlow, type Flow, type Page } from './context';
import './food.css';
import { Day, Dock, type DayProps } from './Day';
import { GoalsPage } from './Goals';
import { Library } from './Search';
import { Manual } from './Manual';
import { MealChoice } from './MealChoice';
import { Nutrients } from './Nutrients';
import { OwnMeals, RecipePage } from './Meals';
import { validAmount } from './AmountField';
import { ProductPage } from './Product';
import { suggested } from './Result';
import { Scanner } from './Scanner';
import { SlotPage } from './Slot';
import { useDayName } from './useDayName';
import { WeekPage } from './Weekly';
type Props = DayProps & {
  openScanner?: boolean;
  openGoals?: boolean;
  day: string | null;
  position: number;
};
/** Where a food is chosen from, and where the screen returns to once it is stored. */
const lists: readonly Page['kind'][] = ['day', 'slot', 'meals', 'search', 'favorites'];
/** Several foods are chosen one after the other: the bar says what there is by now. */
const collects = (page?: Page) => !!page?.added || (page?.kind === 'search' && !!page.basket?.items.length);
/** Where a food is looked for, whichever way led from one to the other. */
const looks: readonly Page['kind'][] = ['search', 'favorites', 'scan'];
/** The button of these pages stands at the foot: a message keeps clear of it. */
const footed: readonly Page['kind'][] = ['product', 'manual', 'recipe'];
export default function FoodScreen(props: Props) {
  const today = useToday(),
    version = useDataVersion(),
    t = useT(),
    toast = useToast(),
    { w } = useWords();
  // Pin an open form to its original day even across midnight.
  const [stack, set] = useState<(Page & { day?: string })[]>(() =>
    props.openScanner
      ? [{ kind: 'day' }, { kind: 'scan', slot: suggested(), day: today }]
      : props.openGoals
        ? [{ kind: 'day' }, { kind: 'goals', day: today }]
        : [{ kind: 'day' }],
  );
  const day = stack[1]?.day ?? props.day ?? today;
  const { state, reload } = useLoadable(() => loadDiary(day), [day], [version]);
  const queue = useRef<Promise<unknown>>(Promise.resolve()),
    pending = useRef(0);
  const top = stack.length - 1;
  useToastLift(
    top === 0
      ? 'calc(var(--dock-offset) + var(--dock-height))'
      : collects(stack[top]) || footed.includes(stack[top]!.kind)
        ? 'calc(var(--workout-bar-height) + var(--keyboard, 0px))'
        : null,
  );
  const write: Flow['write'] = (fn, after, waits = false) => {
    if (pending.current && !waits) return;
    pending.current++;
    queue.current = queue.current
      .then(fn)
      .then(after)
      .catch(() => toast({ message: t('error.action') }))
      .finally(() => {
        pending.current--;
      });
  };
  const home = () => set([{ kind: 'day' }]);
  const back = () => set((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const done = () =>
    set((s) => {
      let at = s.length - 1;
      while (at > 1 && looks.includes(s[at - 1]!.kind)) at--;
      return s.slice(0, at);
    });
  const open = (p: Page) => set((s) => [...s, { ...p, added: undefined, day }]);
  const book = (next: Entry[], previous: Entry[] = [], message?: string) => {
    let undo = async () => {};
    write(
      async () => {
        undo = await changeEntries(next, previous, true);
      },
      () => {
        // The page is gone before the next tap is taken.
        flushSync(() =>
          set((s) => {
            let at = s.length - 1;
            while (at > 0 && !lists.includes(s[at]!.kind)) at--;
            const page = s[at]!;
            const adds = !previous.length && !!next.length && (page.kind === 'search' || page.kind === 'favorites');
            return [...s.slice(0, at), adds ? { ...page, added: (page.added ?? 0) + 1 } : page];
          }),
        );
        toast({
          message: message ?? w(next.length ? (previous.length ? 'changed' : 'added') : 'removed'),
          action: { label: w('undo'), run: () => write(undo, undefined, true) },
        });
      },
      // One plus after the other: each is entered. A page that goes with its tap enters once.
      !previous.length && lists.includes(stack[top]!.kind),
    );
  };
  // The last day stays on the screen until the next one is there.
  const shown = useRef<Awaited<ReturnType<typeof loadDiary>>>();
  if (state.status === 'ready') shown.current = state.value;
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  const data = shown.current;
  if (!data || (top > 0 && data.day !== day))
    return (
      <div className="stage-placeholder" aria-busy="true">
        {w('loading')}
      </div>
    );
  return (
    <div className="place food" aria-busy={data.day !== day}>
      {stack.map((page, i) => (
        <Context.Provider
          key={i}
          value={{
            data,
            page,
            open,
            change: (p) => set((s) => s.map((old, at) => (at === i ? { ...old, ...p } : old))),
            back,
            done,
            home,
            write,
            book,
            above: (p, only) =>
              set((s) => (only ? s.slice(0, i + 2) : s).map((old, at) => (at === i + 1 ? { ...old, ...p } : old))),
          }}
        >
          <Layer {...props} active={i === top} />
        </Context.Provider>
      ))}
    </div>
  );
}
function Layer({ active, ...props }: Props & { active: boolean }) {
  const { back, home, page, data } = useFlow(),
    { w } = useWords(),
    today = useToday(),
    dayName = useDayName();
  const layer = useRef<HTMLDivElement>(null),
    ref = useRef<HTMLDivElement>(null);
  const kind = page.kind;
  useBackLayer(kind !== 'day', back);
  useKeyboardFit(layer, active && kind !== 'day');
  useLayoutEffect(() => {
    if (kind === 'day' && ref.current) ref.current.scrollTop = props.position;
    // A page that put the focus into its own field keeps it.
    else if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
  }, []);
  const titles = {
    day: 'today',
    search: 'food',
    scan: 'scan',
    manual: page.food ? 'adjustValues' : 'ownProduct',
    product: page.ingredient ? 'ingredientOne' : 'entry',
    recipe: 'newMeal',
    favorites: 'favorites',
    slot: page.slot ?? 'breakfast',
    meals: 'mine',
    goals: 'daily',
    macros: 'macros',
    nutrients: 'nutrients',
    week: 'weeklyReport',
  } as const;
  return (
    <div className="food-layer" hidden={!active} ref={layer}>
      <div ref={ref} className="place__scroll" data-scroll-port={kind === 'day' ? '' : undefined} tabIndex={-1}>
        <div className="place__ground" data-page={kind}>
          {kind === 'day' ? (
            <Day {...props} />
          ) : kind === 'goals' ? (
            <GoalsPage />
          ) : (
            <>
              <header className="food-head">
                <button className="stage-button" aria-label={w('prev')} onClick={back}>
                  <ChevronLeftIcon size={22} />
                </button>
                <div>
                  {page.slot && !page.ingredient && ['search', 'favorites'].includes(kind) ? (
                    <MealChoice />
                  ) : (
                    <h1>
                      {kind === 'recipe' && page.meal
                        ? page.meal.name
                        : w(page.ingredient && kind === 'search' ? 'ingredient' : titles[kind])}
                    </h1>
                  )}
                  {/* The week names its own days, and a meal of one's own belongs to none. */}
                  {kind !== 'week' && kind !== 'recipe' && !page.ingredient && (
                    <small>{kind === 'favorites' ? w('favorites') + ' · ' : ''}{dayName(data.day)}</small>
                  )}
                </div>
              </header>
              <div className="food-body">
                {kind === 'week' ? (
                  <WeekPage
                    show={(day) => {
                      props.setDay(day === today ? null : day);
                      home();
                    }}
                  />
                ) : kind === 'nutrients' || kind === 'macros' ? (
                  <Nutrients />
                ) : kind === 'slot' ? (
                  <SlotPage />
                ) : kind === 'meals' ? (
                  <OwnMeals />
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
      {collects(page) && <MealBar />}
    </div>
  );
}
/** What the meal holds by now, and the way out: several foods are entered in one go. */
function MealBar() {
  const { page, data, done } = useFlow(),
    { w, n } = useWords();
  const slot = page.slot ?? 'snacks',
    { basket } = page,
    rows = basket?.items ?? data.rows.filter((row) => row.slot === slot),
    [one, many] = basket ? (['ingredientCount', 'ingredientCounts'] as const) : (['oneFood', 'foods'] as const);
  return (
    <div className="food-bar">
      <p aria-live="polite">
        <b>{basket?.name ?? w(slot)}</b>
        <span>
          {rows.length} {w(rows.length === 1 ? one : many)} · {n(sum(rows.filter(({ amount }) => validAmount(amount)), 'kcal').value, 0)} kcal
        </span>
      </p>
      <button onClick={done}>{w('done')}</button>
    </div>
  );
}
