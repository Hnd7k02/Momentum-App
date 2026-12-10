import { describe, expect, it } from 'vitest';
import type { AppConfigSnapshot, ConfigSnapshotRecord } from '../model';
import {
  sessionWindowOf,
  sessionWritable,
  snapshotOn,
  weekSnapshot,
  weekTargetOn,
  weeklyTargetOf,
} from './closure';
import { SESSION_WINDOW_DAYS } from './constants';
import { buildConfigSnapshot, configSnapshotsEqual } from './snapshot';

/**
 * The one write rule and the Monday rule (D127, D132, D133): read from the
 * snapshots, per day and per week.
 */

const record = (effectiveFrom: string, config: AppConfigSnapshot): ConfigSnapshotRecord => ({
  id: `cfg-${effectiveFrom}`,
  effectiveFrom,
  createdAt: `${effectiveFrom}T08:00:00.000Z`,
  config,
});

/** A snapshot with another write window: what K11 will write (block 5). */
const withWindow = (days: number): AppConfigSnapshot => ({ ...buildConfigSnapshot(3), sessionWindowDays: days });

describe('a snapshot this build writes', () => {
  it('carries the weekly target, the write window and the metric, in one order', () => {
    expect(buildConfigSnapshot(4)).toEqual({
      weeklyTarget: 4,
      sessionWindowDays: SESSION_WINDOW_DAYS,
      gymMetric: { id: 'meanTopSets', repsDivisor: 30, topSets: 3 },
    });
    expect(Object.keys(buildConfigSnapshot(4))).toEqual(['weeklyTarget', 'sessionWindowDays', 'gymMetric']);
    // K11: seven days back, from the first day (D240).
    expect(SESSION_WINDOW_DAYS).toBe(7);
  });

  it('equals another only when nothing differs', () => {
    expect(configSnapshotsEqual(buildConfigSnapshot(3), buildConfigSnapshot(3))).toBe(true);
    expect(configSnapshotsEqual(buildConfigSnapshot(3), buildConfigSnapshot(4))).toBe(false);
    expect(configSnapshotsEqual(buildConfigSnapshot(3), withWindow(1))).toBe(false);
  });
});

describe('the snapshot in force on a day', () => {
  // Set up on a Wednesday; the target raised on the following Wednesday.
  const snapshots = [record('2026-12-09', buildConfigSnapshot(3)), record('2026-12-16', buildConfigSnapshot(5))];

  it('is the latest one on or before it', () => {
    expect(snapshotOn(snapshots, '2026-12-09')?.weeklyTarget).toBe(3);
    expect(snapshotOn(snapshots, '2026-12-15')?.weeklyTarget).toBe(3);
    expect(snapshotOn(snapshots, '2026-12-16')?.weeklyTarget).toBe(5);
    expect(snapshotOn(snapshots, '2027-03-01')?.weeklyTarget).toBe(5);
  });

  it('is none before the app was set up: that day has no configuration', () => {
    expect(snapshotOn(snapshots, '2026-12-08')).toBeNull();
    expect(snapshotOn([], '2026-12-09')).toBeNull();
  });
});

describe('what may still be written (D133)', () => {
  const config = buildConfigSnapshot(3);

  it('is today and the seven days before it, and nothing older (K11)', () => {
    expect(sessionWritable('2026-12-09', '2026-12-09', config)).toBe(true);
    expect(sessionWritable('2026-12-08', '2026-12-09', config)).toBe(true);
    expect(sessionWritable('2026-12-02', '2026-12-09', config)).toBe(true);
    expect(sessionWritable('2026-12-01', '2026-12-09', config)).toBe(false);
  });

  it('is never a day ahead', () => {
    expect(sessionWritable('2026-12-10', '2026-12-09', config)).toBe(false);
  });

  it('reaches across a week boundary and a month end like any other day', () => {
    // Monday writes Sunday; the first of a month writes the last of the one before.
    expect(sessionWritable('2026-12-13', '2026-12-14', config)).toBe(true);
    expect(sessionWritable('2026-11-30', '2026-12-01', config)).toBe(true);
  });

  it('is nothing on a day without a snapshot: before the app was set up', () => {
    expect(sessionWritable('2026-12-08', '2026-12-09', null)).toBe(false);
    expect(sessionWritable('2026-12-09', '2026-12-09', undefined)).toBe(false);
  });

  it('is as far back as the day\'s own snapshot says, not as today\'s constant says', () => {
    // A day lived under the window of one, as every day was before block 5.
    const one = withWindow(1);
    expect(sessionWritable('2026-12-08', '2026-12-09', one)).toBe(true);
    expect(sessionWritable('2026-12-07', '2026-12-09', one)).toBe(false);
    expect(sessionWritable('2026-12-08', '2026-12-09', withWindow(0))).toBe(false);
    expect(sessionWritable('2026-12-09', '2026-12-09', withWindow(0))).toBe(true);
  });

  it('reads a window it cannot read as no window, and never throws', () => {
    for (const junk of [-1, 1.5, Number.NaN, '1', null, undefined, {}]) {
      const config = { ...buildConfigSnapshot(3), sessionWindowDays: junk } as unknown as AppConfigSnapshot;
      expect(sessionWindowOf(config), String(junk)).toBeNull();
      expect(sessionWritable('2026-12-09', '2026-12-09', config)).toBe(false);
    }
  });
});

describe('the weekly target of a week (D127)', () => {
  // Set up on Wednesday 9 December with three; raised to five on Wednesday
  // 16 December; lowered to two on Monday 28 December.
  const snapshots = [
    record('2026-12-09', buildConfigSnapshot(3)),
    record('2026-12-16', buildConfigSnapshot(5)),
    record('2026-12-28', buildConfigSnapshot(2)),
  ];

  it('comes from the snapshot in force on its Monday', () => {
    // The week of 14 December began with three, and keeps it after the change on its Wednesday.
    expect(weekTargetOn(snapshots, '2026-12-14')).toBe(3);
    expect(weekTargetOn(snapshots, '2026-12-20')).toBe(3);
    // The change applies from the next week.
    expect(weekTargetOn(snapshots, '2026-12-21')).toBe(5);
    expect(weekTargetOn(snapshots, '2026-12-27')).toBe(5);
  });

  it('follows a change made on a Monday in that very week', () => {
    expect(weekTargetOn(snapshots, '2026-12-28')).toBe(2);
    expect(weekTargetOn(snapshots, '2027-01-03')).toBe(2);
  });

  it('is the first snapshot\'s in the week the app was set up in, whose Monday has none', () => {
    expect(weekSnapshot(snapshots, '2026-12-07')?.weeklyTarget).toBe(3);
    expect(weekTargetOn(snapshots, '2026-12-13')).toBe(3);
  });

  it('is no data for a week that ended before the app was set up, never a zero', () => {
    expect(weekTargetOn(snapshots, '2026-12-06')).toBeNull();
    expect(weekTargetOn([], '2026-12-09')).toBeNull();
  });

  it('reads a target it cannot read as none', () => {
    for (const junk of [0, 8, 2.5, '3', null, undefined]) {
      expect(weeklyTargetOf({ ...buildConfigSnapshot(3), weeklyTarget: junk } as unknown as AppConfigSnapshot), String(junk)).toBeNull();
    }
    expect(weeklyTargetOf(buildConfigSnapshot(7))).toBe(7);
  });
});
