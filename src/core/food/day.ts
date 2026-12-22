import type { Entry, Nutrient, Slot } from '../model/v5';
import { expand, type Portion } from './nutrition';

/**
 * A name in two parts: what it is and which kind of it, «Poulet» and
 * «Brust, ohne Haut, roh». For lists only: the whole name stands on the
 * food's own page and is what a screen reader says.
 */
export function splitName(name: string): readonly [name: string, kind: string] {
  const at = name.search(/, | \(/);
  return at > 0 ? [name.slice(0, at), name.slice(at).replace(/^, | /, '')] : [name, ''];
}

/** In the order they were entered: storage hands entries out by their random ids. */
export function inOrder(rows: Entry[]): Entry[] {
  return [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** What a meal holds, in a few words: «Poulet, Reis parboiled, Broccoli». */
export function foodNames(rows: Entry[]): string {
  return [...new Set(inOrder(rows).map(({ food }) => splitName(food.name)[0]))].join(', ');
}

/** The same meal on the latest of the days before that has one, or nothing. */
export function earlierMeal(before: Entry[], slot: Slot): Entry[] {
  const meals = before.filter((row) => row.slot === slot);
  const last = meals.reduce((day, row) => (row.date > day ? row.date : day), '');
  return inOrder(meals.filter((row) => row.date === last));
}

/**
 * What a nutrient comes from: every food once with all it brings, the most
 * first. A food that holds none of it is no source; one whose value is not
 * known may be one, and stands last without a figure.
 */
export function sources(items: Portion[], key: Nutrient) {
  const found = new Map<string, { id: string; name: string; value?: number }>();
  for (const { food, amount } of items.flatMap(expand)) {
    const { id, name } = food,
      each = food.values[key],
      old = found.get(id)?.value;
    found.set(id, { id, name, value: each === undefined ? old : (old ?? 0) + (amount / food.base) * each });
  }
  return [...found.values()]
    .filter(({ value }) => value !== 0)
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.name.localeCompare(b.name));
}
