import { access, native, send, weeklyWeights } from '../../ios/bridge';
import { startOfWeek } from '../../core/dates';
import { reviews } from './reviews';
import { weeklySummary, type confirmation } from '../../core/food/weekly';
import { createRepository } from '../repositories/base';
import { weightEntriesRepository } from '../repositories/weight';
import { runTransaction, toPromise } from '../db';
import { addDays, lastNDays, type DateKey } from '../../core/dates';
import { now, nowIso, today } from '../../core/clock';
import { createId } from '../../core/ids';
import type { Goals, Food, Entry, SavedFood } from '../../core/model/v5';
import { checks } from '../../core/backup/v5';
import { targetsSince, type FoodDay } from '../../core/food/days';
const foods = createRepository<SavedFood>('foods');
const entries = createRepository<Entry>('foodEntries');
const goals = createRepository<Goals>('foodGoals');
export async function loadWidgetFood(day: string) {
  const [rows, current] = await runTransaction(['foodEntries', 'foodGoals'], 'readonly', tx =>
    Promise.all([
      toPromise<Entry[]>(tx.objectStore('foodEntries').index('by_date').getAll(day)),
      toPromise(tx.objectStore('foodGoals').openCursor(IDBKeyRange.upperBound(day), 'prev')),
    ]),
  );
  return { rows, goal: (current?.value as Goals | undefined)?.targets.kcal };
}
export async function loadDiary(day: string) {
  const [library, rows, before, history, weight, weekly, mark] = await Promise.all([
    foods.getAll(),
    entries.queryIndex('by_date', day),
    entries.queryIndex('by_date', IDBKeyRange.bound(addDays(day, -7), addDays(day, -1))),
    goals.getAll(),
    weightEntriesRepository.latestOnOrBefore(today()),
    reviews.get('weekly'),
    reviews.get(day),
  ]);
  return {
    day,
    library: library.sort((a, b) => (b.used ?? '').localeCompare(a.used ?? '')),
    rows,
    /** What the seven days before hold: a meal can be entered again. */
    before,
    goal: history.filter((g) => g.id <= day).pop(),
    kg: weight?.kg,
    weekly: weekly?.kind === 'weekly',
    mark,
  };
}
export type Diary = Awaited<ReturnType<typeof loadDiary>>;
/** The seven days that end with `last`, each with the goal that was in force on it. */
export async function loadDays(last: DateKey): Promise<FoodDay[]> {
  const days = lastNDays(last, 7);
  const [rows, history] = await Promise.all([
    entries.queryIndex('by_date', IDBKeyRange.bound(days[0], last)),
    goals.getAll(),
  ]);
  return days.map((day) => ({
    day,
    rows: rows.filter((row) => row.date === day),
    goal: history.filter((goal) => goal.id <= day).pop(),
  }));
}
export const removeFood = foods.remove;
/** «Rückgängig» after a removal: the same row, with its heart and its last amount. */
export async function restoreFood(row: SavedFood) {
  await foods.put(row);
}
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
/** Several foods entered with one tap: they stay in the order they stand in. */
export function entriesOf(rows: Parameters<typeof entry>[0][]): Entry[] {
  const start = now().getTime();
  return rows.map((row, i) => ({ ...entry(row), createdAt: new Date(start + i).toISOString() }));
}
/**
 * Stores entries, takes others away, and with `recent` keeps the amount of
 * each food for the next time. What it returns puts all of that back: an
 * amount that was a mistake is not what the food was last used with.
 */
export async function changeEntries(put: Entry[], remove: Entry[] = [], recent = false): Promise<() => Promise<void>> {
  const known = new Map<string, { before?: SavedFood; used: string }>();
  await runTransaction(['foodEntries', 'foods'], 'readwrite', async (tx) => {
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
        const used = nowIso();
        known.set(food.id, { before: known.has(food.id) ? known.get(food.id)!.before : old, used });
        library.put({
          id: food.id,
          food: old?.food ?? food,
          favorite: old?.favorite ?? false,
          last: amount,
          used,
        });
      }
    }
  });
  return () =>
    runTransaction(['foodEntries', 'foods'], 'readwrite', async (tx) => {
      const rows = tx.objectStore('foodEntries'),
        library = tx.objectStore('foods');
      for (const row of put) rows.delete(row.id);
      for (const row of remove) rows.put(row);
      for (const [id, { before, used }] of known) {
        const now = await toPromise<SavedFood | undefined>(library.get(id));
        // Used again since, or removed: that stands.
        if (now?.used !== used) continue;
        if (!before && !now.favorite) library.delete(id);
        else library.put({ id, food: now.food, favorite: now.favorite, ...(before?.used && { last: before.last, used: before.used }) });
      }
    });
}

export async function setWeekly(enabled: boolean) {
  if (enabled) await reviews.put({ id: 'weekly', kind: 'weekly' });
  else await runTransaction(['reviews'], 'readwrite', tx => {
    tx.objectStore('reviews').delete('weekly');
    tx.objectStore('reviews').delete('adaptive');
  });
}
export async function setComplete(day: string, mark: ReturnType<typeof confirmation>) {
  if (mark && day <= today() && mark.day === day) await reviews.put(mark);
  else if (!mark) await reviews.remove(day);
  else throw new Error('Invalid diary day');
}

export async function loadWeeks(day: string) {
  const from = addDays(startOfWeek(day), -28);
  const to = addDays(startOfWeek(day), -1);
  const [food, weights, history, notes] = await Promise.all([
    entries.queryIndex('by_date', IDBKeyRange.bound(from, to)),
    weightEntriesRepository.listByDateRange(from, to),
    goals.getAll(),
    reviews.getAll(),
  ]);
  const since = targetsSince(history, day);
  let healthEmpty = false;
  if (native && access(await send({ action: 'status' }).catch(() => null)).weights) {
    const samples = await send({ action: 'weights' }).catch(() => []);
    const merged = weeklyWeights(weights, samples, from, to);
    healthEmpty = !Array.isArray(samples) || !samples.length;
    return { ...weeklySummary(day, since, food, merged, notes), healthEmpty };
  }
  return { ...weeklySummary(day, since, food, weights, notes), healthEmpty };
}
