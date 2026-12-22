import { ChevronRightIcon, PlusIcon } from '../../components/Icons';
import { earlierMeal, foodNames, inOrder } from '../../core/food/day';
import { macroShares } from '../../core/food/macros';
import { labelsOf, type Label } from '../../core/food/names';
import { sum } from '../../core/food/nutrition';
import type { Entry } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { useAmountText } from './amountText';
import { useFlow } from './context';
import { MACROS, MacroDot, MacroSplit } from './macros';
import { useAgain } from './useAgain';
import { useDayWord } from './useDayName';
import { useFigures } from './useFigures';
import './slot.css';

/** One meal of the day: what it came to, what is in it, and what it held last time. */
export function SlotPage() {
  const { page, open, data } = useFlow(),
    { w } = useWords();
  const slot = page.slot!,
    items = inOrder(data.rows.filter((r) => r.slot === slot)),
    labels = labelsOf(items.map(({ food }) => food)),
    // Only what is not in the meal yet: nothing is offered a second time.
    missing = earlierMeal(data.before, slot).filter(({ food }) => !items.some((r) => r.food.id === food.id));
  return (
    <>
      {items.length ? (
        <>
          <MealSum items={items} />
          <section className="card">
            {items.map((row, i) => (
              <FoodRow key={row.id} row={row} label={labels[i]!} />
            ))}
          </section>
        </>
      ) : (
        <p className="slot-empty">{w('empty')}</p>
      )}
      <button className="primary" onClick={() => open({ kind: 'search', slot })}>
        <PlusIcon size={18} />
        {w('food')}
      </button>
      {missing.length > 0 && <Again meal={missing} more={items.length > 0} />}
      {items.length > 0 && (
        <button className="link" onClick={() => open({ kind: 'recipe', slot })}>
          {w('asMeal')}
        </button>
      )}
    </>
  );
}

function MealSum({ items }: { items: Entry[] }) {
  const { w } = useWords(),
    { total } = useFigures();
  return (
    <section className="card meal-sum">
      <p>
        <b>{total(items, 'kcal')}</b> kcal
      </p>
      {macroShares(items).known && (
        <MacroSplit grams={Object.fromEntries(MACROS.map((m) => [m, sum(items, m).value]))} />
      )}
      <div className="meal-sum__macros">
        {MACROS.map((m) => (
          <span key={m}>
            <span>
              <MacroDot macro={m} />
              {w(m)}
            </span>
            <b>{total(items, m)} g</b>
          </span>
        ))}
      </div>
    </section>
  );
}

function FoodRow({ row, label }: { row: Entry; label: Label }) {
  const { open } = useFlow(),
    amounts = useAmountText(),
    { total } = useFigures();
  const { food, amount } = row;
  return (
    <button className="eaten-row" onClick={() => open({ kind: 'product', food, row })}>
      <span className="eaten-row__text">
        <b>{label.title}</b>
        <small>{[amounts.full(food, amount), label.detail].filter(Boolean).join(' · ')}</small>
      </span>
      <span className="eaten-row__kcal">
        <b>{total([row], 'kcal')}</b> kcal
      </span>
      <ChevronRightIcon size={16} />
    </button>
  );
}

/** The meal of an earlier day, or what of it is still missing: one tap enters it. */
function Again({ meal, more }: { meal: Entry[]; more: boolean }) {
  const { w } = useWords(),
    { total } = useFigures(),
    dayWord = useDayWord(),
    again = useAgain(meal);
  return (
    <button className="card slot-again" onClick={again}>
      <span>
        <b>
          {w(more ? 'takeFrom' : 'likeDay').replace('{day}', dayWord(meal[0]!.date))} · {total(meal, 'kcal')} kcal
        </b>
        <small>{foodNames(meal)}</small>
      </span>
      <PlusIcon />
    </button>
  );
}
