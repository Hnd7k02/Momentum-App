import type { Entry, Slot } from '../model/v5';

/** A food belongs to a meal from its second day on; two of them are no list yet. */
const DAYS = 2,
  LEAST = 3,
  MOST = 5;

/** What is eaten again and again at each meal: the food of the most days first, then the latest. */
export function habits(entries: Entry[]): Record<Slot, string[]> {
  const days = new Map<string, Set<string>>();
  for (const { slot, food, date } of entries) {
    const key = slot + '|' + food.id;
    days.set(key, (days.get(key) ?? new Set()).add(date));
  }
  const often = (slot: Slot) => {
    const foods = [...days]
      .filter(([key, dates]) => key.startsWith(slot + '|') && dates.size >= DAYS)
      .map(([key, dates]) => ({ id: key.slice(slot.length + 1), count: dates.size, last: [...dates].sort().pop()! }))
      .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
      .slice(0, MOST);
    return foods.length < LEAST ? [] : foods.map(({ id }) => id);
  };
  return { breakfast: often('breakfast'), lunch: often('lunch'), dinner: often('dinner'), snacks: often('snacks') };
}
