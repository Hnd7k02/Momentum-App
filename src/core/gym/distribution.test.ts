import { describe, expect, it } from 'vitest';
import { MUSCLE_SHARE_THRESHOLD } from '../config/constants';
import {
  CUSTOM_GROUPS_MAX,
  belongsTo,
  customDistribution,
  distributionFromRoles,
  groupsOf,
  isDistribution,
  shareOf,
  sharesEnough,
  totalShare,
} from './distribution';

/**
 * K2 (D220): the distribution of an exercise over the muscle groups.
 */

const BENCH = [
  { muscle: 'chest' as const, share: 70 },
  { muscle: 'triceps' as const, share: 20 },
  { muscle: 'shoulders' as const, share: 10 },
];

describe('a distribution', () => {
  it('is whole percents over distinct known groups, adding up to 100', () => {
    expect(isDistribution(BENCH)).toBe(true);
    expect(isDistribution([{ muscle: 'chest', share: 100 }])).toBe(true);
  });

  it('is refused in every other shape', () => {
    expect(isDistribution([])).toBe(false);
    expect(isDistribution(null)).toBe(false);
    expect(isDistribution('chest')).toBe(false);
    expect(isDistribution([{ muscle: 'chest', share: 90 }])).toBe(false);
    expect(isDistribution([{ muscle: 'chest', share: 60 }, { muscle: 'chest', share: 40 }])).toBe(false);
    expect(isDistribution([{ muscle: 'neck', share: 100 }])).toBe(false);
    expect(isDistribution([{ muscle: 'chest', share: 99.5 }, { muscle: 'back', share: 0.5 }])).toBe(false);
    expect(isDistribution([{ muscle: 'chest', share: 100 }, { muscle: 'back', share: 0 }])).toBe(false);
    expect(isDistribution([{ muscle: 'chest', share: 120 }, { muscle: 'back', share: -20 }])).toBe(false);
    expect(isDistribution([{ muscle: 'chest' }])).toBe(false);
  });

  it('says a group’s share, and nought for a group it does not name', () => {
    expect(shareOf(BENCH, 'chest')).toBe(70);
    expect(shareOf(BENCH, 'shoulders')).toBe(10);
    expect(shareOf(BENCH, 'calves')).toBe(0);
    expect(totalShare(BENCH)).toBe(100);
  });
});

describe('belonging to a group (question 17)', () => {
  it('begins at a share of 20', () => {
    expect(MUSCLE_SHARE_THRESHOLD).toBe(20);
    expect(sharesEnough(20)).toBe(true);
    expect(sharesEnough(19)).toBe(false);
    expect(sharesEnough(0)).toBe(false);
  });

  it('makes the bench press an exercise of chest and triceps, not of the shoulders', () => {
    expect(belongsTo(BENCH, 'chest')).toBe(true);
    expect(belongsTo(BENCH, 'triceps')).toBe(true);
    expect(belongsTo(BENCH, 'shoulders')).toBe(false);
    expect(groupsOf(BENCH)).toEqual(['chest', 'triceps']);
  });
});

describe('an exercise of the user’s own (O4)', () => {
  it('is one primary group and at most two more', () => {
    expect(CUSTOM_GROUPS_MAX).toBe(3);
    expect(customDistribution('chest')).toEqual([{ muscle: 'chest', share: 100 }]);
    expect(customDistribution('chest', ['triceps'])).toEqual([
      { muscle: 'chest', share: 70 },
      { muscle: 'triceps', share: 30 },
    ]);
    expect(customDistribution('chest', ['triceps', 'shoulders'])).toEqual([
      { muscle: 'chest', share: 60 },
      { muscle: 'triceps', share: 20 },
      { muscle: 'shoulders', share: 20 },
    ]);
  });

  it('makes every chosen group belong', () => {
    for (const others of [[], ['triceps'], ['triceps', 'shoulders']] as const) {
      const distribution = customDistribution('chest', [...others])!;
      expect(isDistribution(distribution)).toBe(true);
      expect(groupsOf(distribution)).toEqual(['chest', ...others]);
    }
  });

  it('has no answer for a choice the rule does not cover', () => {
    expect(customDistribution('chest', ['triceps', 'shoulders', 'core'])).toBeNull();
    expect(customDistribution('chest', ['chest'])).toBeNull();
    expect(customDistribution('chest', ['triceps', 'triceps'])).toBeNull();
  });

  it('follows from the roles an exercise stores', () => {
    expect(distributionFromRoles(['chest', 'triceps'], ['chest'])).toEqual([
      { muscle: 'chest', share: 70 },
      { muscle: 'triceps', share: 30 },
    ]);
    // The primary group leads, wherever it stands among the groups.
    expect(distributionFromRoles(['triceps', 'chest'], ['chest'])).toEqual([
      { muscle: 'chest', share: 70 },
      { muscle: 'triceps', share: 30 },
    ]);
    expect(distributionFromRoles(['chest'], ['chest'])).toEqual([{ muscle: 'chest', share: 100 }]);
  });

  it('has none for roles outside the rule: no primary, two of them, one that is no group of the exercise, four groups', () => {
    expect(distributionFromRoles(['chest', 'triceps'], [])).toBeNull();
    expect(distributionFromRoles(['chest', 'triceps'], ['chest', 'triceps'])).toBeNull();
    expect(distributionFromRoles(['chest'], ['back'])).toBeNull();
    expect(distributionFromRoles(['chest', 'triceps', 'shoulders', 'core'], ['chest'])).toBeNull();
    expect(distributionFromRoles([], [])).toBeNull();
  });
});
