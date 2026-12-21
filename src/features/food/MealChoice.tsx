import { useState } from 'react';
import { Sheet } from '../../components';
import { CheckIcon, ChevronRightIcon } from '../../components/Icons';
import { sum } from '../../core/food/nutrition';
import { slots } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { SymbolIcon } from './icons';

/** The title of the search is the meal it adds to, and a tap on it chooses another. */
export function MealChoice() {
  const { page, change, data } = useFlow(),
    { w, n } = useWords();
  const [open, setOpen] = useState(false);
  const chosen = page.slot!;
  return (
    <>
      <h1>
        <button className="meal-choice" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          {w(chosen)}
          <ChevronRightIcon size={18} />
        </button>
      </h1>
      <Sheet open={open} title={w('move')} onClose={() => setOpen(false)}>
        <div className="card meal-list" role="radiogroup" aria-label={w('move')}>
          {slots.map((slot) => {
            const rows = data.rows.filter((row) => row.slot === slot);
            return (
              <button
                key={slot}
                role="radio"
                aria-checked={slot === chosen}
                onClick={() => {
                  change({ slot });
                  setOpen(false);
                }}
              >
                <SymbolIcon name={slot} />
                <span>{w(slot)}</span>
                <small>{rows.length ? n(sum(rows, 'kcal').value, 0) + ' kcal' : ''}</small>
                {slot === chosen ? <CheckIcon /> : <i />}
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
