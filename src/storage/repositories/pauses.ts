import type { DateKey } from '../../core/dates';
import type { PausePeriodRecord } from '../../core/model';
import { STORES } from '../db';
import { createRepository } from './base';

const pauses = createRepository<PausePeriodRecord>(STORES.pausePeriods);

/** Pause periods (D116): something the user declared about a stretch of days, stored and never derived. */
export const pausePeriodsRepository = {
  getAll: () => pauses.getAll(),

  /** Every pause that overlaps the range, including one still open-ended. */
  async listOverlapping(from: DateKey, to: DateKey): Promise<PausePeriodRecord[]> {
    const all = await pauses.getAll();
    return all.filter((pause) => pause.from <= to && (pause.to === null || pause.to >= from));
  },

  put: (record: PausePeriodRecord) => pauses.put(record),
  remove: (id: string) => pauses.remove(id),

  replaceAll: async (records: PausePeriodRecord[]) => {
    await pauses.clear();
    await pauses.putMany(records);
  },
};
