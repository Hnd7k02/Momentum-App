import { useEffect, useState } from 'react';
import { foodsOf } from '../../core/food/catalogue';
import { starters } from '../../core/food/everyday';
import type { SavedFood, Slot } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { loadHabits } from '../../storage/services/foodHabits';
import { useFlow } from './context';
import { FoodList } from './FoodList';
import { suggested } from './Result';

/** With fewer foods of one's own than this, everyday ones stand beneath them. */
const FEW = 5;
const none: Record<Slot, string[]> = { breakfast: [], lunch: [], dinner: [], snacks: [] };

export function useHabits(): Record<Slot, string[]> | undefined {
  const { data } = useFlow();
  const [often, setOften] = useState<Record<Slot, string[]>>();
  useEffect(() => {
    let gone = false;
    const set = (found: Record<Slot, string[]>) => !gone && setOften(found);
    loadHabits(data.day).then(set, () => set(none));
    return () => {
      gone = true;
    };
  }, [data.day]);
  return often;
}

/** The search before anything is typed: what is eaten at this meal, and what was eaten last. */
export function Start({
  library,
  often,
  now,
}: {
  /** As it was when the search opened: nothing moves under the finger. */
  library: SavedFood[];
  often: Record<Slot, string[]>;
  /** The same food as it is by now. */
  now: (row: SavedFood) => SavedFood;
}) {
  const { page } = useFlow(),
    { w, language } = useWords();
  const slot = page.slot ?? suggested();
  const usual = page.ingredient ? [] : often[slot].flatMap((id) => library.find((row) => row.id === id) ?? []);
  const used = library.filter(({ used, food }) => used && food.source !== 'meal');
  const unused = library.filter(({ used, food }) => !used && food.source !== 'meal');
  const common =
    used.length < FEW
      ? foodsOf(starters[slot], language)
          .filter(({ id }) => !used.some((row) => row.id === id))
          .map((food): SavedFood => ({ id: food.id, food, favorite: false }))
      : [];
  return (
    <>
      <FoodList title={w(`often_${slot}`)} rows={usual.map(now)} />
      <FoodList
        title={w('recent')}
        rows={used.filter((row) => !usual.includes(row)).map(now)}
        first={8}
        more={w('showAll')}
      />
      <FoodList
        title={w('mine')}
        rows={library.filter(({ food }) => food.source === 'meal').map(now)}
        first={5}
        more={w('showAll')}
      />
      <FoodList title={w('savedProducts')} rows={unused.map(now)} first={5} more={w('showAll')} />
      <FoodList title={w('starters')} rows={common} />
    </>
  );
}
