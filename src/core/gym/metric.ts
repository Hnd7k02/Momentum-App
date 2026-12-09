import { GYM_METRIC } from '../config/constants';
import type { AppConfigSnapshot } from '../model';

/**
 * Which exercise-day metric the history is read under (K1, D219).
 *
 * This module is the one reader of a snapshot's `gymMetric`.
 * `gymMetricOf()` is what the pure pipeline in `performance.ts` takes: the
 * Gym overview asks it with the snapshot in force on the day it is read
 * for. No screen and no service decides the metric for itself.
 */

/**
 * The metric as the pipeline takes it: the set score
 * `load × (1 + reps ÷ repsDivisor)`, and the mean of a day's best `topSets`
 * working sets.
 */
export interface GymMetric {
  repsDivisor: number;
  topSets: number;
}

/**
 * The metric a snapshot carries, or `null` where there is none.
 *
 * **`null` is no metric, and nothing is derived under it**: a day before
 * the first snapshot has no configuration, and a snapshot naming a metric
 * this build does not know is not read as this one — a metric is a name
 * (`id`), so that a later one can be an era of its own. No set of this
 * database is without a snapshot on its day.
 *
 * Read from the snapshot, never from today's constants (`CLAUDE.md`,
 * "Configuration is historical"). Nothing here trusts a restored file: a
 * divisor that is not a positive number reads as 30, and a number of sets
 * that is not a whole number from 1 reads as 3.
 */
export function gymMetricOf(config: AppConfigSnapshot | null | undefined): GymMetric | null {
  const raw: unknown = (config as { gymMetric?: unknown } | null | undefined)?.gymMetric;
  if (raw === null || typeof raw !== 'object') return null;
  const { id, repsDivisor, topSets } = raw as { id?: unknown; repsDivisor?: unknown; topSets?: unknown };
  if (id !== GYM_METRIC.id) return null;
  return {
    repsDivisor:
      typeof repsDivisor === 'number' && Number.isFinite(repsDivisor) && repsDivisor > 0
        ? repsDivisor
        : GYM_METRIC.repsDivisor,
    topSets: typeof topSets === 'number' && Number.isInteger(topSets) && topSets >= 1 ? topSets : GYM_METRIC.topSets,
  };
}
