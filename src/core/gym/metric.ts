import type { AppConfigSnapshot, GymWindowComparison } from '../model';

/**
 * Which exercise-day metric a day was lived under (D150).
 *
 * This module is the one reader of a snapshot's `gymMetric`.
 * `gymMetricOf()` is what the pure pipeline in `performance.ts` takes: the
 * Gym history asks it with the snapshot of the day its range ends on. No
 * screen and no service decides the metric for itself, so a day cannot be
 * read by two.
 */

/**
 * The metric as the pipeline takes it: the best working set by
 * `load × (1 + reps ÷ repsDivisor)`, and how a window compares an
 * exercise's days. **`null` is the metric of a day without a snapshot**:
 * the pipeline's oldest arithmetic (D84), the best set by `reps × load`
 * over every set and the last day against the first. No day of this
 * database is read by it — a set needs a snapshot on its day — and it
 * leaves the pipeline with K1 (block 2a).
 */
export interface GymMetric {
  repsDivisor: number;
  comparison: GymWindowComparison;
}

/**
 * The metric a snapshot carries, or `null` where there is no snapshot.
 *
 * Read from the day's snapshot, never from today's constants (`CLAUDE.md`,
 * "Configuration is historical"). Nothing here trusts a restored file: a
 * divisor that is not a positive number reads as 30, a comparison that is
 * not `firstLast` reads as `median`, and a field that is not an object at
 * all reads as no metric.
 */
export function gymMetricOf(config: AppConfigSnapshot | null | undefined): GymMetric | null {
  const raw: unknown = (config as { gymMetric?: unknown } | null | undefined)?.gymMetric;
  if (raw === null || typeof raw !== 'object') return null;
  const { repsDivisor, comparison } = raw as { repsDivisor?: unknown; comparison?: unknown };
  return {
    repsDivisor:
      typeof repsDivisor === 'number' && Number.isFinite(repsDivisor) && repsDivisor > 0
        ? repsDivisor
        : DEFAULT_REPS_DIVISOR,
    comparison: comparison === 'firstLast' ? 'firstLast' : 'median',
  };
}

/** What an unreadable divisor is read as: the value of the era's first build. */
const DEFAULT_REPS_DIVISOR = 30;

/** One string per distinct metric, for a cache that must never mix two. */
export function gymMetricKey(metric: GymMetric | null): string {
  return metric === null ? 'legacy' : `strength:${metric.repsDivisor}:${metric.comparison}`;
}
