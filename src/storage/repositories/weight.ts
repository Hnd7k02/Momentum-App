import type { DateKey } from '../../core/dates';
import type { WeightEntryRecord } from '../../core/model';
import { STORES } from '../db';
import { createRepository } from './base';

const weights = createRepository<WeightEntryRecord>(STORES.weightEntries);

/**
 * Body weight: dated entries in kilograms.
 *
 * A bodyweight exercise is loaded with the user's body, and the weight of a
 * past day is the entry in force on that day — replayed, never copied onto
 * the set, so a measurement taken next month cannot enter a workout already
 * done. The weight enters no state and no colour of its own.
 */
export const weightEntriesRepository = {
  get: (id: string) => weights.get(id),

  async getAll(): Promise<WeightEntryRecord[]> {
    return (await weights.getAll()).sort((a, b) => a.date.localeCompare(b.date));
  },

  listByDate: (date: DateKey) => weights.queryIndex('by_date', date),

  async listByDateRange(from: DateKey, to: DateKey): Promise<WeightEntryRecord[]> {
    if (to < from) return [];
    return weights.queryIndex('by_date', IDBKeyRange.bound(from, to));
  },

  /** The most recent weight on or before a day — what a bodyweight set of that day is loaded with. */
  async latestOnOrBefore(date: DateKey): Promise<WeightEntryRecord | undefined> {
    const all = await weightEntriesRepository.getAll();
    let match: WeightEntryRecord | undefined;
    for (const entry of all) {
      if (entry.date <= date) match = entry;
      else break;
    }
    return match;
  },

  put: (record: WeightEntryRecord) => weights.put(record),
  putMany: (records: WeightEntryRecord[]) => weights.putMany(records),
  remove: (id: string) => weights.remove(id),

  replaceAll: async (records: WeightEntryRecord[]) => {
    await weights.clear();
    await weights.putMany(records);
  },
};
