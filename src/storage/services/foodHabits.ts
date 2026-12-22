import { addDays } from '../../core/dates';
import { habits } from '../../core/food/habits';
import type { Entry } from '../../core/model/v5';
import { createRepository } from '../repositories/base';

const entries = createRepository<Entry>('foodEntries');

/** What was eaten again and again at each meal in the thirty days up to this one. */
export async function loadHabits(day: string) {
  return habits(await entries.queryIndex('by_date', IDBKeyRange.bound(addDays(day, -29), day)));
}
