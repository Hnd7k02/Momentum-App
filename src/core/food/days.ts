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
