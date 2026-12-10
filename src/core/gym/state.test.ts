import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../config/constants';
import { addDays } from '../dates';
import { MUSCLE_GROUPS, type MuscleGroup, type MuscleShare, type PausePeriodRecord } from '../model';
import type { ExerciseDay } from './performance';
import { percentChange } from './performance';
import {
  NO_STATUS,
  directionOf,
  directionOfTenths,
  exerciseLine,
  exercisesOf,
  fadeOf,
  firstTrained,
  groupLine,
  gymStatus,
  idleDays,
  isUneven,
  shownTenths,
  restingExercises,
  restsOn,
  stillTrained,
  type MuscleStatus,
} from './state';
import { exerciseTrends } from './trend';

/**
 * K3 (D221): the one place a number becomes a state.
 */

const TODAY = '2026-12-09';

const share = (muscle: MuscleGroup, value = 100): MuscleShare => ({ muscle, share: value });

/**
 * Sessions of one exercise ending `lastDaysAgo` days before today, a week
 * apart, with the values given, oldest first.
 */
function sessions(exerciseId: string, shares: MuscleShare[], values: readonly number[], lastDaysAgo = 0): ExerciseDay[] {
  return values.map((value, index) => ({
    date: addDays(TODAY, -lastDaysAgo - 7 * (values.length - 1 - index)),
    exerciseId,
    shares,
    value,
    counted: 3,
    best: { score: value, set: { id: `${exerciseId}-${index}`, reps: 8, weightGrams: 60000, order: 0 } },
  }));
}

/** Six sessions whose trend is exactly `percent`: three at 1000, three at 1000 + 10 × percent. */
const trending = (percent: number): number[] => [1000, 1000, 1000, 1000 + percent * 10, 1000 + percent * 10, 1000 + percent * 10];

const statusOf = (days: ExerciseDay[], pauses: PausePeriodRecord[] = [], today = TODAY) =>
  gymStatus(exerciseTrends(days), today, pauses);
const group = (days: ExerciseDay[], muscle: MuscleGroup, pauses: PausePeriodRecord[] = [], today = TODAY): MuscleStatus =>
  statusOf(days, pauses, today).muscles.find((entry) => entry.muscle === muscle)!;

const pause = (from: string, to: string | null, id = 'p'): PausePeriodRecord => ({
  id,
  from,
  to,
  reason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('a change as it is shown', () => {
  it('has one decimal, rounded half away from zero both ways', () => {
    expect(shownTenths(4.23)).toBe(42);
    expect(shownTenths(4.25)).toBe(43);
    expect(shownTenths(-4.25)).toBe(-43);
    expect(shownTenths(2.04)).toBe(20);
    expect(shownTenths(2.05)).toBe(21);
    expect(shownTenths(-2.05)).toBe(-21);
    expect(shownTenths(0)).toBe(0);
    expect(shownTenths(null)).toBeNull();
  });

  it('never shows a minus nought', () => {
    expect(Object.is(shownTenths(-0.04), 0)).toBe(true);
    expect(Object.is(shownTenths(-0), 0)).toBe(true);
  });

  it('rounds the change of a real ratio as its decimal says, not as its bits do', () => {
    // 41 ÷ 40 is +2,5 %, and (41/40 − 1) × 100 is 2.4999999999999911.
    expect(percentChange(41 / 40)).toBeLessThan(2.5);
    expect(shownTenths(percentChange(41 / 40))).toBe(25);
    // 1.0205 is +2,05 %, which is shown as +2,1 % and rises.
    expect(shownTenths(percentChange(1.0205))).toBe(21);
  });
});

describe('the band follows the figure as shown (O9c)', () => {
  it('holds from −2,0 % to +2,0 %', () => {
    expect(GYM_TREND.BAND_TENTHS).toBe(20);
    for (const tenths of [-20, -19, -1, 0, 1, 19, 20]) expect(directionOfTenths(tenths)).toBe('holding');
  });

  it('rises from +2,1 % and falls from −2,1 %', () => {
    expect(directionOfTenths(21)).toBe('rising');
    expect(directionOfTenths(-21)).toBe('falling');
  });

  it('is symmetric: a fall counts where a rise of the same size does', () => {
    for (let tenths = 0; tenths <= 120; tenths += 1) {
      const up = directionOfTenths(tenths);
      const down = directionOfTenths(-tenths);
      expect(down).toBe(up === 'rising' ? 'falling' : 'holding');
    }
  });

  it('can never part figure and state: every raw change reads by its shown figure', () => {
    for (let change = -6; change <= 6; change += 0.01) {
      const tenths = shownTenths(change)!;
      expect(directionOf(change)).toBe(directionOfTenths(tenths));
    }
    // The two edges, raw: 2.04 shows +2,0 and holds, 2.05 shows +2,1 and rises.
    expect(directionOf(2.04)).toBe('holding');
    expect(directionOf(2.05)).toBe('rising');
    expect(directionOf(-2.04)).toBe('holding');
    expect(directionOf(-2.05)).toBe('falling');
    expect(directionOf(null)).toBeNull();
  });
});

describe('the five states', () => {
  it('is untrained for a group nobody has trained — no data, never a zero', () => {
    const status = statusOf([]);
    expect(status.muscles.map((entry) => entry.muscle)).toEqual([...MUSCLE_GROUPS]);
    for (const entry of status.muscles) {
      expect(entry).toMatchObject({ state: 'untrained', change: null, tenths: null, fade: 1, lastTrained: null, idleDays: null });
    }
    expect(status).toMatchObject({ rated: [], change: null, tenths: null, direction: null, strongest: null });
    expect(NO_STATUS).toEqual(status);
  });

  it('is new from the first working set: trained, and no trend yet', () => {
    const chest = group(sessions('ex_a', [share('chest')], [1000]), 'chest');
    expect(chest).toMatchObject({ state: 'new', change: null, tenths: null, fade: 0, sessions: 1, compared: 0, exercises: 1 });
    expect(chest.lastTrained).toBe(TODAY);
  });

  it('stays new until one exercise has four sessions', () => {
    expect(group(sessions('ex_a', [share('chest')], [1000, 1010, 1020]), 'chest').state).toBe('new');
    // Three sessions each of two exercises are six training days and still no trend.
    const two = [...sessions('ex_a', [share('chest')], [1000, 1010, 1020]), ...sessions('ex_b', [share('chest')], [500, 505, 510], 1)];
    expect(group(two, 'chest')).toMatchObject({ state: 'new', sessions: 3, trainingDays: 6, exercises: 2, compared: 0 });
    expect(group(sessions('ex_a', [share('chest')], [1000, 1000, 1000, 1000]), 'chest').state).toBe('holding');
  });

  it('rises, holds and falls by the shown figure', () => {
    expect(group(sessions('ex_a', [share('chest')], trending(4.2)), 'chest')).toMatchObject({ state: 'rising', tenths: 42 });
    expect(group(sessions('ex_a', [share('chest')], trending(2)), 'chest')).toMatchObject({ state: 'holding', tenths: 20 });
    expect(group(sessions('ex_a', [share('chest')], trending(2.1)), 'chest')).toMatchObject({ state: 'rising', tenths: 21 });
    expect(group(sessions('ex_a', [share('chest')], trending(-2)), 'chest')).toMatchObject({ state: 'holding', tenths: -20 });
    expect(group(sessions('ex_a', [share('chest')], trending(-2.1)), 'chest')).toMatchObject({ state: 'falling', tenths: -21 });
    expect(group(sessions('ex_a', [share('chest')], trending(0)), 'chest')).toMatchObject({ state: 'holding', tenths: 0 });
  });

  it('keeps a genuinely bad result a result', () => {
    expect(group(sessions('ex_a', [share('chest')], trending(-30)), 'chest')).toMatchObject({ state: 'falling', tenths: -300 });
  });
});

describe('the value of a group', () => {
  const bench = [share('chest', 70), share('triceps', 20), share('shoulders', 10)];

  it('is the mean of its exercises’ trends, weighted by their share of the group', () => {
    // Bench press +6 % with 20 of triceps, pushdown +1 % with 100.
    const days = [...sessions('ex_bench', bench, trending(6)), ...sessions('ex_pushdown', [share('triceps')], trending(1))];
    const triceps = group(days, 'triceps');
    expect(triceps.change).toBeCloseTo((20 * 6 + 100 * 1) / 120, 9);
    expect(triceps.tenths).toBe(18);
    expect(triceps.state).toBe('holding');
    // Chest has the bench press alone.
    expect(group(days, 'chest').tenths).toBe(60);
  });

  it('takes an exercise in from a share of 20, and not below', () => {
    const days = sessions('ex_bench', bench, trending(6));
    expect(group(days, 'triceps').state).toBe('rising');
    // 10 of shoulders: the bench press is no exercise of the shoulders.
    expect(group(days, 'shoulders')).toMatchObject({ state: 'untrained', exercises: 0, lastTrained: null });
    expect(exercisesOf(exerciseTrends(days), 'shoulders')).toEqual([]);
  });

  it('leaves an exercise without a trend out of the mean — an absence, never a nought', () => {
    const days = [...sessions('ex_a', [share('chest')], trending(6)), ...sessions('ex_b', [share('chest')], [500, 900], 1)];
    expect(group(days, 'chest')).toMatchObject({ tenths: 60, exercises: 2, compared: 1 });
  });

  it('counts one trend per exercise: frequency adds evidence, never weight', () => {
    const often = sessions('ex_a', [share('chest')], [...Array(20).fill(1000), ...trending(6)]);
    const once = sessions('ex_b', [share('chest')], trending(-2));
    expect(group([...often, ...once], 'chest').change).toBeCloseTo((6 + -2) / 2, 9);
  });

  it('reads an exercise’s groups from its latest session', () => {
    const early = sessions('ex_a', [share('chest')], trending(6).slice(0, 5), 7);
    const latest = sessions('ex_a', [share('back')], [1060]);
    const days = [...early, ...latest];
    expect(group(days, 'back').state).toBe('rising');
    expect(group(days, 'chest').state).toBe('untrained');
  });

  it('sums in one order: the same history gives the same bits however it arrives', () => {
    const days = [
      ...sessions('ex_c', [share('chest', 60), share('triceps', 40)], trending(3.3)),
      ...sessions('ex_a', [share('chest')], trending(-1.7)),
      ...sessions('ex_b', [share('chest', 70), share('back', 30)], trending(7.9)),
    ];
    const forwards = group(days, 'chest').change!;
    const backwards = group([...days].reverse(), 'chest').change!;
    expect(Object.is(forwards, backwards)).toBe(true);
  });
});

describe('fading (K3)', () => {
  it('counts the days since the last training', () => {
    expect(idleDays(TODAY, TODAY, [])).toBe(0);
    expect(idleDays(addDays(TODAY, -14), TODAY, [])).toBe(14);
    // A clock set back: never a negative number of days.
    expect(idleDays(addDays(TODAY, 3), TODAY, [])).toBe(0);
  });

  it('begins after day 10 and is complete on day 21, evenly', () => {
    expect(GYM_TREND.FADE_FROM_DAY).toBe(10);
    expect(GYM_TREND.UNTRAINED_AFTER_DAY).toBe(21);
    for (const day of [0, 1, 9, 10]) expect(fadeOf(day)).toBe(0);
    expect(fadeOf(11)).toBeCloseTo(1 / 11, 12);
    expect(fadeOf(14)).toBeCloseTo(4 / 11, 12);
    expect(fadeOf(18)).toBeCloseTo(8 / 11, 12);
    expect(fadeOf(21)).toBe(1);
    expect(fadeOf(40)).toBe(1);
    // Even: every day takes the same step.
    for (let day = 11; day <= 21; day += 1) expect(fadeOf(day) - fadeOf(day - 1)).toBeCloseTo(1 / 11, 12);
  });

  it('keeps the figure as it was while the colour fades', () => {
    const fresh = group(sessions('ex_a', [share('chest')], trending(4.2)), 'chest');
    const faded = group(sessions('ex_a', [share('chest')], trending(4.2), 14), 'chest');
    expect(faded).toMatchObject({ state: 'rising', tenths: 42, idleDays: 14 });
    expect(faded.change).toBe(fresh.change);
    expect(faded.fade).toBeCloseTo(4 / 11, 12);
    expect(fresh.fade).toBe(0);
  });

  it('fades a new group too', () => {
    expect(group(sessions('ex_a', [share('chest')], [1000, 1010], 14), 'chest')).toMatchObject({ state: 'new', idleDays: 14 });
    expect(group(sessions('ex_a', [share('chest')], [1000, 1010], 14), 'chest').fade).toBeCloseTo(4 / 11, 12);
  });

  it('is still trained on day 21 and untrained from day 22', () => {
    expect(stillTrained(21)).toBe(true);
    expect(stillTrained(22)).toBe(false);
    expect(group(sessions('ex_a', [share('chest')], trending(4.2), 21), 'chest')).toMatchObject({ state: 'rising', tenths: 42, fade: 1 });
    const gone = group(sessions('ex_a', [share('chest')], trending(4.2), 22), 'chest');
    expect(gone).toMatchObject({ state: 'untrained', change: null, tenths: null, fade: 1, idleDays: 22 });
    // It was trained, and the group still says when.
    expect(gone.lastTrained).toBe(addDays(TODAY, -22));
    expect(gone.sessions).toBe(6);
  });

  it('takes the latest day any of its exercises was trained', () => {
    const days = [...sessions('ex_a', [share('chest')], trending(4.2), 20), ...sessions('ex_b', [share('chest')], [500], 3)];
    expect(group(days, 'chest')).toMatchObject({ state: 'rising', idleDays: 3, fade: 0 });
    // Thirty days back the first one rests (D224): the group is trained, and has nothing to compare.
    const older = [...sessions('ex_a', [share('chest')], trending(4.2), 30), ...sessions('ex_b', [share('chest')], [500], 3)];
    expect(group(older, 'chest')).toMatchObject({ state: 'new', idleDays: 3, fade: 0, resting: 1 });
  });
});

describe('a pause freezes it (K3)', () => {
  const days = sessions('ex_a', [share('chest')], trending(4.2), 24);

  it('counts no day of a pause towards fading', () => {
    expect(group(days, 'chest').state).toBe('untrained');
    // Seven of the 24 days were a pause: 17 count.
    const paused = group(days, 'chest', [pause(addDays(TODAY, -20), addDays(TODAY, -14))]);
    expect(paused).toMatchObject({ state: 'rising', tenths: 42, idleDays: 17 });
    expect(paused.fade).toBeCloseTo(7 / 11, 12);
  });

  it('holds a group exactly where it stood for as long as the pause runs', () => {
    const lastTrained = addDays(TODAY, -24);
    const running = [pause(addDays(lastTrained, 6), addDays(TODAY, 30))];
    const before = group(days, 'chest', running, addDays(lastTrained, 5));
    for (const offset of [6, 12, 24, 40]) {
      const during = group(days, 'chest', running, addDays(lastTrained, offset));
      expect(during.idleDays, `day ${offset}`).toBe(before.idleDays);
      expect(during.fade).toBe(before.fade);
      expect(during.state).toBe(before.state);
    }
  });

  it('counts a day once where two pauses overlap, and an open-ended pause up to today', () => {
    const overlapping = [pause(addDays(TODAY, -20), addDays(TODAY, -14), 'a'), pause(addDays(TODAY, -16), addDays(TODAY, -12), 'b')];
    expect(group(days, 'chest', overlapping).idleDays).toBe(24 - 9);
    expect(group(days, 'chest', [pause(addDays(TODAY, -10), null)]).idleDays).toBe(24 - 11);
  });

  it('does not count a pause before the last training, nor one that has not begun', () => {
    expect(group(days, 'chest', [pause(addDays(TODAY, -40), addDays(TODAY, -30))]).idleDays).toBe(24);
    expect(group(days, 'chest', [pause(addDays(TODAY, 1), addDays(TODAY, 9))]).idleDays).toBe(24);
    // The day of the training itself is no idle day, paused or not.
    expect(group(days, 'chest', [pause(addDays(TODAY, -24), addDays(TODAY, -24))]).idleDays).toBe(24);
  });
});

describe('what stands above the groups', () => {
  const days = [
    ...sessions('ex_chest', [share('chest')], trending(6)),
    ...sessions('ex_back', [share('back')], trending(-3)),
    ...sessions('ex_legs', [share('quadriceps')], trending(1)),
    ...sessions('ex_calves', [share('calves')], [100, 110]),
    ...sessions('ex_core', [share('core')], trending(40), 30),
  ];

  it('rates the groups that state a figure, in the order of the groups', () => {
    expect(statusOf(days).rated).toEqual(['chest', 'back', 'quadriceps']);
  });

  it('is the mean of their values, each with equal weight — new and untrained groups take no part', () => {
    const status = statusOf(days);
    expect(status.change).toBeCloseTo((6 - 3 + 1) / 3, 9);
    expect(status.tenths).toBe(13);
    expect(status.direction).toBe('holding');
  });

  it('rounds once: it is the mean of the values, not of the figures the rows show', () => {
    // The rows show +1,0 %, +1,0 % and +1,1 %, and the mean of those three
    // figures would print +1,0 %. The values are 1.04, 1.04 and 1.14: their
    // mean, 1.0733, prints +1,1 % — a tenth beside it (K3).
    const status = statusOf([
      ...sessions('ex_a', [share('chest')], trending(1.04)),
      ...sessions('ex_b', [share('back')], trending(1.04)),
      ...sessions('ex_c', [share('quadriceps')], trending(1.14)),
    ]);
    expect(status.muscles.filter((entry) => entry.tenths !== null).map((entry) => entry.tenths)).toEqual([10, 10, 11]);
    expect(status.tenths).toBe(11);
  });

  it('reads by the same band', () => {
    const rising = statusOf([...sessions('ex_a', [share('chest')], trending(3)), ...sessions('ex_b', [share('back')], trending(1.2))]);
    expect(rising).toMatchObject({ tenths: 21, direction: 'rising' });
  });

  it('names the rising group with the highest value as the strongest', () => {
    expect(statusOf(days).strongest).toBe('chest');
    const two = [...sessions('ex_a', [share('back')], trending(5)), ...sessions('ex_b', [share('chest')], trending(5.4))];
    expect(statusOf(two).strongest).toBe('chest');
  });

  it('names none where no group rises: "strongest" is not the least decline', () => {
    const none = [...sessions('ex_a', [share('chest')], trending(1.9)), ...sessions('ex_b', [share('back')], trending(-4))];
    expect(statusOf(none).strongest).toBeNull();
  });

  it('names the first in the order of the groups of two equal ones', () => {
    const equal = [...sessions('ex_b', [share('back')], trending(5)), ...sessions('ex_a', [share('chest')], trending(5))];
    expect(statusOf(equal).strongest).toBe('chest');
  });
});

describe('«uneinheitlich» (question 33)', () => {
  it('is said where the exercises lie more than ten points apart as shown', () => {
    expect(GYM_TREND.UNEVEN_BEYOND_TENTHS).toBe(100);
    expect(isUneven([8.5, -2.5])).toBe(true);
    expect(isUneven([8, -2])).toBe(false);
    expect(isUneven([8.04, -2.04])).toBe(false);
    expect(isUneven([8.05, -2.04])).toBe(true);
  });

  it('takes an exercise without a figure out, so one compared exercise is never uneven', () => {
    expect(isUneven([12, null])).toBe(false);
    expect(isUneven([null, null])).toBe(false);
    expect(isUneven([])).toBe(false);
  });
});

describe('a value over time (contract §6)', () => {
  const bench = [share('chest', 70), share('triceps', 30)];
  const days = [
    ...sessions('ex_bench', bench, [1000, 1010, 1005, 1030, 1050, 1060, 1065]),
    ...sessions('ex_fly', [share('chest')], [400, 404, 400, 396, 410, 412], 2),
  ];
  const trends = exerciseTrends(days);

  it('ends on the figure the group shows, by construction', () => {
    for (const muscle of ['chest', 'triceps'] as const) {
      const line = groupLine(trends, muscle);
      const status = group(days, muscle);
      expect(line.length).toBeGreaterThan(0);
      expect(line[line.length - 1]!.value).toBe(status.change);
    }
  });

  it('has one point per training day on which the group states a value, oldest first', () => {
    const line = groupLine(trends, 'chest');
    const dates = line.map((point) => point.date);
    expect([...dates].sort()).toEqual(dates);
    expect(new Set(dates).size).toBe(dates.length);
    // No point before an exercise has four sessions: an absence is no nought.
    const fourthBench = addDays(TODAY, -21);
    expect(dates[0]).toBe(fourthBench);
    expect(line.every((point) => Number.isFinite(point.value))).toBe(true);
  });

  it('is at each day the value reckoned as if that day were the last', () => {
    const line = groupLine(trends, 'chest');
    for (const point of line) {
      const until = days.filter((day) => day.date <= point.date);
      expect(point.value).toBe(group(until, 'chest', [], point.date).change);
    }
  });

  it('begins on the first day the group was trained', () => {
    expect(firstTrained(trends, 'chest')).toBe(addDays(TODAY, -42));
    expect(firstTrained(trends, 'calves')).toBeNull();
  });

  it('is empty for a group without a figure', () => {
    expect(groupLine(trends, 'calves')).toEqual([]);
    expect(groupLine(exerciseTrends(sessions('ex_a', [share('chest')], [1, 2, 3])), 'chest')).toEqual([]);
  });

  it('draws one exercise as its trend at each session, ending on its one figure', () => {
    const bench = trends.find((trend) => trend.exerciseId === 'ex_bench')!;
    const line = exerciseLine(bench);
    expect(line).toHaveLength(4);
    expect(line[line.length - 1]!.value).toBe(percentChange(bench.ratio));
    expect(line[0]!.date).toBe(addDays(TODAY, -21));
  });
});

describe('an exercise nobody trains any more rests (question 2 of STOP 2a, D224)', () => {
  // A row the user dropped five weeks ago at +5 %, and one trained today at −1 %.
  const days = [
    ...sessions('ex_old', [share('back')], trending(5), 35),
    ...sessions('ex_now', [share('back')], trending(-1)),
  ];
  const trends = exerciseTrends(days);

  it('is switched on, to the 21 days of «nicht trainiert»', () => {
    expect(GYM_TREND.EXERCISE_RESTS_AFTER_DAY).toBe(GYM_TREND.UNTRAINED_AFTER_DAY);
  });

  it('gives the group nothing once more than 21 counted days lie before the group’s last training', () => {
    const back = group(days, 'back');
    expect(back.exercises).toBe(2);
    expect(back.resting).toBe(1);
    expect(back.compared).toBe(1);
    expect(back.tenths).toBe(-10);
    expect(back.state).toBe('holding');
    expect([...restingExercises(trends, 'back')]).toEqual(['ex_old']);
  });

  it('speaks on day 21 and rests from day 22', () => {
    expect(restsOn(addDays(TODAY, -21), TODAY, [])).toBe(false);
    expect(restsOn(addDays(TODAY, -22), TODAY, [])).toBe(true);
    const on21 = [...sessions('ex_old', [share('back')], trending(5), 21), ...sessions('ex_now', [share('back')], trending(-1))];
    expect(group(on21, 'back').resting).toBe(0);
    expect(group(on21, 'back').tenths).toBe(20);
  });

  it('counts no day of a pause, as «nicht trainiert» does not', () => {
    // 35 days, 14 of them a pause: day 21, and it speaks.
    const paused = [pause(addDays(TODAY, -30), addDays(TODAY, -17))];
    expect(group(days, 'back', paused).resting).toBe(0);
    expect(group(days, 'back', paused).tenths).toBe(20);
  });

  it('lets a pause switched on from last week bring it back — the one way a pause moves a figure (D249)', () => {
    // Dropped 25 days ago, so it rests. A pause switched on today and moved
    // to a Monday eight days back takes those days out of the count.
    const dropped = [
      ...sessions('ex_old', [share('back')], trending(5), 25),
      ...sessions('ex_now', [share('back')], trending(-1)),
    ];
    expect(group(dropped, 'back')).toMatchObject({ resting: 1, tenths: -10 });
    const fromLastWeek = [pause(addDays(TODAY, -8), null)];
    expect(group(dropped, 'back', fromLastWeek)).toMatchObject({ resting: 0, tenths: 20 });
    // No exercise's own trend is touched: a pause is no argument of it.
    expect(exerciseTrends(dropped).map((trend) => trend.ratio)).toEqual(trends.map((trend) => trend.ratio));
  });

  it('is measured from the group’s last training, not from today: a value never changes by itself', () => {
    // Nothing is trained for ten more days: the figure stands as it stood.
    const later = addDays(TODAY, 10);
    expect(group(days, 'back', [], later).tenths).toBe(group(days, 'back').tenths);
    // And an exercise trained on the group's last day never rests, however long ago that was.
    const alone = sessions('ex_old', [share('back')], trending(5), 15);
    expect(group(alone, 'back').resting).toBe(0);
    expect(group(alone, 'back').tenths).toBe(50);
  });

  it('speaks again from the day it is trained again', () => {
    const back = [...days, ...sessions('ex_old', [share('back')], [1050], 0).map((day) => ({ ...day, best: { ...day.best, set: { ...day.best.set, id: 'again' } } }))];
    expect(group(back, 'back').resting).toBe(0);
    expect(group(back, 'back').compared).toBe(2);
  });

  it('takes a resting exercise out of «n Einheiten» too: what cannot bring the trend does not count towards it', () => {
    const fresh = [...sessions('ex_old', [share('back')], trending(5), 35), ...sessions('ex_now', [share('back')], [1000, 1010])];
    const back = group(fresh, 'back');
    expect(back.state).toBe('new');
    expect(back.sessions).toBe(2);
  });

  it('keeps the line ending on the figure, and each point the value of its day', () => {
    const line = groupLine(trends, 'back');
    expect(line[line.length - 1]!.value).toBe(group(days, 'back').change);
    for (const point of line) {
      const until = days.filter((day) => day.date <= point.date);
      expect(point.value).toBe(group(until, 'back', [], point.date).change);
    }
    // On the old row's last day the line was its trend, +5 %; today it is the other's, −1 %.
    expect(line.find((point) => point.date === addDays(TODAY, -35))!.value).toBeCloseTo(5, 9);
    expect(line[line.length - 1]!.value).toBeCloseTo(-1, 9);
  });

  it('is one switch: `null` is K3 read literally, and every reader follows it', () => {
    const literal = gymStatus(trends, TODAY, [], null).muscles.find((entry) => entry.muscle === 'back')!;
    expect(literal.resting).toBe(0);
    expect(literal.compared).toBe(2);
    expect(literal.tenths).toBe(20);
    expect(restingExercises(trends, 'back', [], null).size).toBe(0);
    const line = groupLine(trends, 'back', [], null);
    expect(line[line.length - 1]!.value).toBe(literal.change);
    // What runs without a rule handed in is the constant's.
    expect(gymStatus(trends, TODAY)).toEqual(gymStatus(trends, TODAY, [], GYM_TREND.EXERCISE_RESTS_AFTER_DAY));
    expect(groupLine(trends, 'back')).toEqual(groupLine(trends, 'back', [], GYM_TREND.EXERCISE_RESTS_AFTER_DAY));
  });
});
