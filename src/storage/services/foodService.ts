import { createRepository } from '../repositories/base';
import { weightEntriesRepository } from '../repositories/weight';
import { runTransaction, toPromise } from '../db';
import { addDays } from '../../core/dates';
import { nowIso, today } from '../../core/clock';
import { createId } from '../../core/ids';
import type { Goals, Food, Entry, SavedFood } from '../../core/model/v5';
import { checks } from '../../core/backup/v5';
const foods = createRepository<SavedFood>('foods');
const entries = createRepository<Entry>('foodEntries');
const goals = createRepository<Goals>('foodGoals');
export async function loadDiary(day: string) {
  const [library, rows, yesterday, history, weight] = await Promise.all([
    foods.getAll(),
    entries.queryIndex('by_date', day),
    entries.queryIndex('by_date', addDays(day, -1)),
    goals.getAll(),
    weightEntriesRepository.latestOnOrBefore(today()),
  ]);
  return {
    day,
    library: library.sort((a, b) => (b.used ?? '').localeCompare(a.used ?? '')),
    rows,
    yesterday,
    goal: history.filter((g) => g.id <= day).pop(),
    kg: weight?.kg,
  };
}
export type Diary = Awaited<ReturnType<typeof loadDiary>>;
export const removeFood = foods.remove;
export async function saveGoal(goal: Goals) {
  if (!checks.foodGoals({ ...goal })) throw Error();
  await goals.put(goal);
}
export function remember(food: Food, toggle = false, previousId = food.id) {
  return runTransaction(['foods'], 'readwrite', async (tx) => {
    const store = tx.objectStore('foods');
    const old = await toPromise<SavedFood | undefined>(store.get(previousId));
    const item = {
      ...old,
      id: food.id,
      food: toggle && old ? old.food : food,
      favorite: toggle ? !old?.favorite : !!old?.favorite,
    };
    if (item.food.unit !== old?.food.unit) {
      delete item.last;
      delete item.used;
    }
    if (!checks.foods(item)) throw Error();
    if (previousId !== food.id) store.delete(previousId);
    store.put(item);
  });
}
export function entry(fields: Omit<Entry, 'id' | 'createdAt'>): Entry {
  return { ...fields, id: createId('entry'), createdAt: nowIso() };
}
export function changeEntries(put: Entry[], remove: Entry[] = [], recent = false) {
  return runTransaction(['foodEntries', 'foods'], 'readwrite', async (tx) => {
    const rows = tx.objectStore('foodEntries'),
      library = tx.objectStore('foods');
    for (const row of remove) rows.delete(row.id);
    for (const row of put) {
      if (!checks.foodEntries({ ...row })) throw Error();
      rows.put(row);
      if (recent) {
        const { food, amount } = row;
        const old = await toPromise<SavedFood | undefined>(library.get(food.id));
        // A copied snapshot must not resurrect a removed recipe.
        if (!old && food.source === 'meal') continue;
        if (old && old.food.unit !== food.unit) continue;
        library.put({
          id: food.id,
          food: old?.food ?? food,
          favorite: old?.favorite ?? false,
          last: amount,
          used: nowIso(),
        });
      }
    }
  });
}
