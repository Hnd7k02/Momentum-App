import type { DateKey } from '../dates';
import type { Entry, Goals } from '../model/v5';
import { sum } from './nutrition';

/** One day of the week's chart: what was entered, and the goal that was in force on it. */
export type FoodDay = { day: DateKey; rows: Entry[]; goal?: Goals };

/**
 * The days an average is made of: those that hold something. A day without an
 * entry is no zero, and today is still running, so it waits.
 */
export const countedDays = (days: FoodDay[], today: DateKey) => days.filter(({ day, rows }) => rows.length > 0 && day < today);

const sameTargets = (a: Goals['targets'], b: Goals['targets']) =>
  (['kcal', 'protein', 'fat', 'carbs'] as const).every((name) => a[name] === b[name]);
/**
 * The day the targets in force on `day` began. Another comparison for the
 * vitamins is a row of its own and no new goal. `goals` by their day, as they
 * are stored.
 */
export function targetsSince(goals: Goals[], day: DateKey): DateKey | undefined {
  const known = goals.filter(({ id }) => id <= day);
  let at = known.length - 1;
  while (at > 0 && sameTargets(known[at - 1]!.targets, known[at]!.targets)) at--;
  return known[at]?.id;
}

/** The energy the chart is as high as: the largest day or goal, with a little air above it. */
export function chartTop(days: FoodDay[]) {
  const top = Math.max(0, ...days.flatMap(({ rows, goal }) => [sum(rows, 'kcal').value, goal?.targets.kcal ?? 0]));
  return top * 1.06;
}

/** The goal as it stood over the days: one stretch for as long as it stayed the same. */
export function goalStretches(days: FoodDay[]) {
  const stretches: { from: number; days: number; kcal: number }[] = [];
  days.forEach(({ goal }, at) => {
    const kcal = goal?.targets.kcal;
    if (!kcal) return;
    const last = stretches[stretches.length - 1];
    if (last && last.kcal === kcal && last.from + last.days === at) last.days++;
    else stretches.push({ from: at, days: 1, kcal });
  });
  return stretches;
}
