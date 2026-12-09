import { describe, expect, it } from 'vitest';
import { GYM_METRIC } from '../config/constants';
import { buildConfigSnapshot } from '../config/snapshot';
import type { AppConfigSnapshot } from '../model';
import { gymMetricOf } from './metric';

/**
 * The one reader of a snapshot's `gymMetric` (K1, D219).
 */

describe('the metric a snapshot carries', () => {
  it('is the mean of the best three working sets, with the divisor 30', () => {
    expect(GYM_METRIC).toEqual({ id: 'meanTopSets', repsDivisor: 30, topSets: 3 });
    expect(gymMetricOf(buildConfigSnapshot(3))).toEqual({ repsDivisor: 30, topSets: 3 });
  });

  it('is in every snapshot the app writes, as a copy of its own', () => {
    const a = buildConfigSnapshot(3);
    const b = buildConfigSnapshot(4);
    expect(a.gymMetric).toEqual({ ...GYM_METRIC });
    expect(a.gymMetric).not.toBe(b.gymMetric);
    expect(a.gymMetric).not.toBe(GYM_METRIC);
  });

  it('is read from the snapshot, never from today’s constants', () => {
    const snapshot: AppConfigSnapshot = {
      ...buildConfigSnapshot(3),
      gymMetric: { id: 'meanTopSets', repsDivisor: 40, topSets: 2 },
    };
    expect(gymMetricOf(snapshot)).toEqual({ repsDivisor: 40, topSets: 2 });
  });

  it('is no metric before the app is set up', () => {
    expect(gymMetricOf(null)).toBeNull();
    expect(gymMetricOf(undefined)).toBeNull();
  });

  it('is no metric where the snapshot names one this build does not know', () => {
    // A metric is a name, so that a later one can be an era of its own: a
    // snapshot under another name is never read as this one.
    const later = { ...buildConfigSnapshot(3), gymMetric: { id: 'somethingLater', repsDivisor: 30, topSets: 3 } };
    expect(gymMetricOf(later as unknown as AppConfigSnapshot)).toBeNull();
    const without = { weeklyTarget: 3, sessionWindowDays: 1 };
    expect(gymMetricOf(without as unknown as AppConfigSnapshot)).toBeNull();
  });

  it('does not trust a restored file with its numbers', () => {
    const broken = (gymMetric: unknown) => gymMetricOf({ ...buildConfigSnapshot(3), gymMetric } as unknown as AppConfigSnapshot);
    expect(broken({ id: 'meanTopSets', repsDivisor: 0, topSets: 3 })).toEqual({ repsDivisor: 30, topSets: 3 });
    expect(broken({ id: 'meanTopSets', repsDivisor: Number.NaN, topSets: 3 })).toEqual({ repsDivisor: 30, topSets: 3 });
    expect(broken({ id: 'meanTopSets', repsDivisor: 30, topSets: 0 })).toEqual({ repsDivisor: 30, topSets: 3 });
    expect(broken({ id: 'meanTopSets', repsDivisor: 30, topSets: 2.5 })).toEqual({ repsDivisor: 30, topSets: 3 });
    expect(broken({ id: 'meanTopSets', repsDivisor: '30', topSets: '3' })).toEqual({ repsDivisor: 30, topSets: 3 });
  });
});
