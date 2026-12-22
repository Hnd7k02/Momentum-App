import { useRef } from 'react';
import { PlusIcon } from '../../components/Icons';
import { isKnownPortion, portionOf } from '../../core/food/amount';
import type { Group } from '../../core/food/catalogue';
import { labelOf } from '../../core/food/names';
import type { Entry } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { entriesOf } from '../../storage/services/foodService';
import { slotWords, useAmountText } from './amountText';
import { useFlow } from './context';
import { suggested } from './Result';
import { useFigures } from './useFigures';
import './slot.css';

/**
 * «Brot mit Butter und Konfi»: one tap enters the first row of every part,
 * and the line says which these are and how much. It stands only where every
 * part is what was typed and its amount known: what is merely similar is
 * chosen by hand, and so is what nobody here knows a portion of.
 */
export function Together({ groups, onAdd }: { groups: Group[]; onAdd: () => void }) {
  const { page, data, book } = useFlow(),
    { w } = useWords(),
    amounts = useAmountText(),
    { total } = useFigures();
  // The same entries, however often a finger taps before the list has gone.
  const made = useRef<Entry[]>();
  const items = groups.flatMap(({ rows: [first], amount, note }) => {
    if (!first || (note && note.kind !== 'meant')) return [];
    const { food, last } = first,
      portion = isKnownPortion(food, amount, last) && portionOf(food, amount, last);
    return portion ? [{ food, amount: portion.amount }] : [];
  });
  const different = new Set(items.map(({ food }) => food.id)).size;
  if (different < 2 || different < groups.length) return null;
  function add() {
    onAdd();
    if (page.ingredient) return page.ingredient(items);
    const slot = page.slot ?? suggested();
    made.current ??= entriesOf(items.map((item) => ({ ...item, date: data.day, slot })));
    book(made.current, [], `${items.length} ${w('foods')} ${w(slotWords[slot].said)}`);
  }
  return (
    <button
      className="card slot-again food-together"
      // As with a plus: the keyboard stays for the next food.
      onMouseDown={(event) => event.preventDefault()}
      onClick={add}
    >
      <span>
        <b>
          {w('together')} · {total(items, 'kcal')} kcal
        </b>
        <small>
          {items
            .map(({ food, amount }) => `${labelOf(food).title.split(', ')[0]}\u00a0${amounts.weighed(food, amount)}`)
            .join(' + ')}
        </small>
      </span>
      <i className="food-plus">
        <PlusIcon />
      </i>
    </button>
  );
}
