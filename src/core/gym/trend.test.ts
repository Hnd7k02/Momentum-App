import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../config/constants';
import { addDays } from '../dates';
import type { MuscleShare } from '../model';
import type { ExerciseDay } from './performance';
import { comparedSessions, exerciseTrends, trendAsOf, trendOfValues } from './trend';

/**
 * K3 (O2, O9, D221): the trend of an exercise — its last three sessions
 * against the three before.
 */

const CHEST: MuscleShare[] = [{ muscle: 'chest', share: 100 }];
const START = '2026-09-07';

/** Sessions of one exercise, a week apart, with the values given. */
function sessions(exerciseId: string, values: readonly number[], shares: MuscleShare[] = CHEST, every = 7): ExerciseDay[] {
  return values.map((value, index) => ({
    date: addDays(START, index * every),
    exerciseId,
    shares,
    value,
    counted: 3,
    best: { score: value, set: { id: `${exerciseId}-${index}`, reps: 8, weightGrams: 60000, order: 0 } },
  }));
}

describe('how many sessions a trend compares', () => {
  it('is three against three from six sessions', () => {
    expect(GYM_TREND.SESSIONS).toBe(3);
    expect(comparedSessions(6)).toBe(3);
    expect(comparedSessions(7)).toBe(3);
    expect(comparedSessions(40)).toBe(3);
  });

  it('is two against two with four or five', () => {
    expect(GYM_TREND.MIN_SESSIONS).toBe(4);
    expect(comparedSessions(4)).toBe(2);
    expect(comparedSessions(5)).toBe(2);
  });

  it('is nothing with fewer than four', () => {
    for (const count of [0, 1, 2, 3]) expect(comparedSessions(count)).toBe(0);
  });
});

describe('the trend over a list of session values', () => {
  it('sets the median of the last three against the median of the three before', () => {
    // before: 100, 104, 102 → 102; recent: 108, 110, 106 → 108.
    const trend = trendOfValues([100, 104, 102, 108, 110, 106]);
    expect(trend).toEqual({ compared: 3, before: 102, recent: 108, ratio: 108 / 102 });
  });

  it('reads only the last six: what came before them rests', () => {
    const six = [100, 104, 102, 108, 110, 106];
    expect(trendOfValues([999, 1, 500, ...six]).ratio).toBe(trendOfValues(six).ratio);
  });

  it('is not moved by one light day among three', () => {
    // The median: one bad session does not make a decline.
    expect(trendOfValues([100, 100, 100, 100, 60, 100]).ratio).toBe(1);
    // A whole light week stays the decline it was.
    expect(trendOfValues([100, 100, 100, 100, 90, 90]).ratio).toBe(0.9);
  });

  it('compares two against two with four sessions: the mean of each pair', () => {
    expect(trendOfValues([100, 102, 104, 110])).toEqual({ compared: 2, before: 101, recent: 107, ratio: 107 / 101 });
  });

  it('lets the oldest of five rest', () => {
    expect(trendOfValues([999, 100, 102, 104, 110])).toEqual(trendOfValues([100, 102, 104, 110]));
  });

  it('states nothing with fewer than four sessions', () => {
    for (const values of [[], [100], [100, 110], [100, 110, 120]]) {
      expect(trendOfValues(values)).toEqual({ compared: 0, before: null, recent: null, ratio: null });
    }
  });
});

describe('the trend of every exercise in a history', () => {
  it('is one per exercise, by exercise id', () => {
    const days = [...sessions('ex_b', [100, 100, 100, 100]), ...sessions('ex_a', [100, 110])];
    expect(exerciseTrends(days).map((trend) => trend.exerciseId)).toEqual(['ex_a', 'ex_b']);
  });

  it('does not depend on the order the days arrive in', () => {
    const days = [...sessions('ex_a', [100, 104, 102, 108, 110, 106]), ...sessions('ex_b', [50, 50, 49, 48])];
    const shuffled = [days[7]!, days[2]!, days[9]!, days[0]!, days[5]!, days[3]!, days[8]!, days[1]!, days[6]!, days[4]!];
    expect(exerciseTrends(shuffled)).toEqual(exerciseTrends(days));
  });

  it('knows no window of time: the same sessions give the same trend whenever they were', () => {
    const weekly = exerciseTrends(sessions('ex_a', [100, 104, 102, 108, 110, 106], CHEST, 7))[0]!;
    const rare = exerciseTrends(sessions('ex_a', [100, 104, 102, 108, 110, 106], CHEST, 45))[0]!;
    expect(rare.ratio).toBe(weekly.ratio);
    expect(rare.compared).toBe(3);
  });

  it('carries the sessions, the first and the last day and the latest best set', () => {
    const days = sessions('ex_a', [100, 104, 102, 108]);
    const [trend] = exerciseTrends(days);
    expect(trend).toMatchObject({ sessions: 4, firstDate: START, lastDate: addDays(START, 21) });
    expect(trend?.latestBest).toBe(days[3]?.best);
  });

  it('belongs to the groups of its latest session', () => {
    const early: MuscleShare[] = [{ muscle: 'chest', share: 100 }];
    const late: MuscleShare[] = [
      { muscle: 'chest', share: 70 },
      { muscle: 'triceps', share: 30 },
    ];
    const days = [...sessions('ex_a', [100, 100, 100], early), ...sessions('ex_a', [100], late).map((day) => ({ ...day, date: addDays(START, 60) }))];
    expect(exerciseTrends(days)[0]?.shares).toBe(late);
  });

  it('matches full historical prefixes at every point of a long mixed series', () => {
    const values = Array.from({ length: 500 }, (_, i) => 50 + (i * 37) % 139);
    const [trend] = exerciseTrends(sessions('ex_a', values));
    expect(trend!.series.map(p => p.ratio)).toEqual(
      values.map((_, i) => trendOfValues(values.slice(0, i + 1)).ratio),
    );
  });

  it('gives every session the trend as of it: null before the fourth', () => {
    const [trend] = exerciseTrends(sessions('ex_a', [100, 104, 102, 108, 110, 106]));
    expect(trend!.series.map((point) => point.ratio)).toEqual([
      null,
      null,
      null,
      trendOfValues([100, 104, 102, 108]).ratio,
      trendOfValues([100, 104, 102, 108, 110]).ratio,
      trendOfValues([100, 104, 102, 108, 110, 106]).ratio,
    ]);
    // The last point is the exercise's one figure.
    expect(trend!.series[5]!.ratio).toBe(trend!.ratio);
  });
});

describe('a trend as of a day', () => {
  const [trend] = exerciseTrends(sessions('ex_a', [100, 104, 102, 108, 110, 106]));

  it('is the trend with the last session on or before that day as the last', () => {
    expect(trendAsOf(trend!, addDays(START, 21))).toBe(trend!.series[3]!.ratio);
    expect(trendAsOf(trend!, addDays(START, 27))).toBe(trend!.series[3]!.ratio);
    expect(trendAsOf(trend!, addDays(START, 28))).toBe(trend!.series[4]!.ratio);
    expect(trendAsOf(trend!, addDays(START, 400))).toBe(trend!.ratio);
  });

  it('is null before the exercise had four sessions, and before its first', () => {
    expect(trendAsOf(trend!, addDays(START, 20))).toBeNull();
    expect(trendAsOf(trend!, addDays(START, -1))).toBeNull();
  });
});
