import { useRef } from 'react';
import type { Entry } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { entriesOf, type Diary } from '../../storage/services/foodService';
import { useFlow } from './context';

/**
 * Enter foods of an earlier day again, in the same amounts and the same
 * order. A second tap before the day has been read anew stores the same
 * entries once more, not two of each.
 */
export function useAgain(meal: Entry[]) {
  const { data, book } = useFlow(),
    { w } = useWords();
  const made = useRef<{ from: Diary; rows: Entry[] }>();
  return () => {
    if (!meal.length) return;
    if (made.current?.from !== data)
      made.current = { from: data, rows: entriesOf(meal.map((row) => ({ ...row, date: data.day }))) };
    book(made.current.rows, [], w('mealAdded').replace('{meal}', w(meal[0]!.slot)));
  };
}
