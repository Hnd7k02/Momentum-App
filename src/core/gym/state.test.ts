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
  tooLongWithout,
  type MuscleStatus,
  type OtherTraining,
} from './state';
import { exerciseTrends } from './trend';

/**
 * The one place a number becomes a state: when a group is green, neutral
 * or red.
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
    over: [value, value, value],
    all: [value, value, value],
    load: 60000,
    bar: 60000,
    bars: [60000, 60000, 60000],
    reps: 8,
    counted: 3,
    best: { score: value, set: { id: `${exerciseId}-${index}`, reps: 8, weightGrams: 60000, order: 0 } },
  }));
}

/** Six sessions whose trend is exactly `percent`: four at 1000, two at 1000 + 10 × percent. */
const trending = (percent: number): number[] => [1000, 1000, 1000, 1000, 1000 + percent * 10, 1000 + percent * 10];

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
  it('holds from −2,5 % to +1,7 %, rises from +1,8 % and falls from −2,6 %', () => {
    expect(GYM_TREND.BAND_UP_TENTHS).toBe(17);
    // Below twelve repetitions one less in every set is up to 2,6 %: the form of a day.
    expect(GYM_TREND.BAND_DOWN_TENTHS).toBe(25);
    for (const tenths of [-25, -24, -1, 0, 1, 16, 17]) expect(directionOfTenths(tenths)).toBe('holding');
    expect(directionOfTenths(18)).toBe('rising');
    expect(directionOfTenths(-26)).toBe('falling');
  });

  it('can never part figure and state: every raw change reads by its shown figure', () => {
    for (let change = -6; change <= 6; change += 0.01) {
      const tenths = shownTenths(change)!;
      expect(directionOf(change)).toBe(directionOfTenths(tenths));
    }
    // The two edges, raw: 1.74 shows +1,7 and holds, 1.75 shows +1,8 and rises.
    expect(directionOf(1.74)).toBe('holding');
    expect(directionOf(1.75)).toBe('rising');
    expect(directionOf(-2.54)).toBe('holding');
    expect(directionOf(-2.55)).toBe('falling');
    expect(directionOf(null)).toBeNull();
  });
});

describe('the six states', () => {
  it('is untrained for a group nobody has trained — no data, never a zero', () => {
    const status = statusOf([]);
    expect(status.muscles.map((entry) => entry.muscle)).toEqual([...MUSCLE_GROUPS]);
    for (const entry of status.muscles) {
      expect(entry).toMatchObject({ state: 'untrained', change: null, tenths: null, fade: 0, lastTrained: null, idleDays: null, trainingDays: 0 });
    }
    expect(status).toMatchObject({ rated: [], change: null, tenths: null, direction: null, strongest: null });
    expect(NO_STATUS).toEqual(status);
  });

  it('is new from the first working set: trained, and nothing to say yet', () => {
    const chest = group(sessions('ex_a', [share('chest')], [1000]), 'chest');
    expect(chest).toMatchObject({ state: 'new', change: null, tenths: null, fade: 0, sessions: 1, compared: 0, exercises: 1 });
    expect(chest.lastTrained).toBe(TODAY);
  });

  it('rises from the second session of an exercise, and is early until the fourth', () => {
    expect(group(sessions('ex_a', [share('chest')], [1000, 1030]), 'chest')).toMatchObject({ state: 'rising', tenths: 30, early: true, sessions: 2 });
    expect(group(sessions('ex_a', [share('chest')], [1000, 1000, 1030]), 'chest')).toMatchObject({ state: 'rising', early: true });
    expect(group(sessions('ex_a', [share('chest')], [1000, 1000, 1000, 1030]), 'chest')).toMatchObject({ state: 'rising', early: false });
    // One exercise with four sessions, and the figure rests on more than the first ones.
    const both = [...sessions('ex_a', [share('chest')], [1000, 1030]), ...sessions('ex_b', [share('chest')], [500, 500, 500, 500], 1)];
    expect(group(both, 'chest')).toMatchObject({ early: false, compared: 2, tenths: 15 });
  });

  it('stays new until one exercise has four sessions, where nothing clearly rises', () => {
    for (const values of [[1000, 1010, 1010], [1000, 900], [1000, 800, 800]]) {
      expect(group(sessions('ex_a', [share('chest')], values), 'chest'), String(values)).toMatchObject({ state: 'new', change: null });
    }
    // Three sessions each of two exercises are six training days and still nothing to say.
    const two = [...sessions('ex_a', [share('chest')], [1000, 1005, 1010]), ...sessions('ex_b', [share('chest')], [500, 500, 505], 1)];
    expect(group(two, 'chest')).toMatchObject({ state: 'new', sessions: 3, trainingDays: 6, exercises: 2, compared: 0 });
    expect(group(sessions('ex_a', [share('chest')], [1000, 1000, 1000, 1000]), 'chest').state).toBe('holding');
    expect(group(sessions('ex_a', [share('chest')], [1000, 800, 800, 800]), 'chest').state).toBe('falling');
  });

  it('rises, holds and falls by the shown figure', () => {
    expect(group(sessions('ex_a', [share('chest')], trending(4.2)), 'chest')).toMatchObject({ state: 'rising', tenths: 42 });
    expect(group(sessions('ex_a', [share('chest')], trending(1.7)), 'chest')).toMatchObject({ state: 'holding', tenths: 17 });
    expect(group(sessions('ex_a', [share('chest')], trending(1.8)), 'chest')).toMatchObject({ state: 'rising', tenths: 18 });
    expect(group(sessions('ex_a', [share('chest')], trending(-2.5)), 'chest')).toMatchObject({ state: 'holding', tenths: -25 });
    expect(group(sessions('ex_a', [share('chest')], trending(-2.6)), 'chest')).toMatchObject({ state: 'falling', tenths: -26 });
    expect(group(sessions('ex_a', [share('chest')], trending(0)), 'chest')).toMatchObject({ state: 'holding', tenths: 0 });
  });

  it('keeps a genuinely bad result a result', () => {
    expect(group(sessions('ex_a', [share('chest')], trending(-30)), 'chest')).toMatchObject({ state: 'falling', tenths: -300 });
  });
});

describe('the value of a group', () => {
  const bench = [share('chest', 70), share('triceps', 20), share('shoulders', 10)];

  it('is the mean of its exercises’ trends, weighted by their share of the group', () => {
    // Bench press +6 % with 20 of triceps, pushdown +0,5 % with 100.
    const days = [...sessions('ex_bench', bench, trending(6)), ...sessions('ex_pushdown', [share('triceps')], trending(0.5))];
    const triceps = group(days, 'triceps');
    expect(triceps.change).toBeCloseTo((20 * 6 + 100 * 0.5) / 120, 9);
    expect(triceps.tenths).toBe(14);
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
    const days = [...sessions('ex_a', [share('chest')], trending(6)), ...sessions('ex_b', [share('chest')], [900, 500], 1)];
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

describe('days without training', () => {
  const chest = (values: readonly number[], daysAgo: number) => group(sessions('ex_a', [share('chest')], values, daysAgo), 'chest');

  it('counts the days since the last training', () => {
    expect(idleDays(TODAY, TODAY, [])).toBe(0);
    expect(idleDays(addDays(TODAY, -14), TODAY, [])).toBe(14);
    // A clock set back: never a negative number of days.
    expect(idleDays(addDays(TODAY, 3), TODAY, [])).toBe(0);
  });

  it('takes a rise back to neutral from day 11 to day 14, evenly, and keeps its figure', () => {
    expect(GYM_TREND.FADE_FROM_DAY).toBe(10);
    expect([0, 1, 9, 10, 11, 12, 13, 14, 40].map(fadeOf)).toEqual([0, 0, 0, 0, 0.25, 0.5, 0.75, 1, 1]);
    const fresh = chest(trending(4.2), 0);
    const faded = chest(trending(4.2), 12);
    expect(faded).toMatchObject({ state: 'rising', tenths: 42, idleDays: 12, fade: 0.5 });
    expect(faded.change).toBe(fresh.change);
    expect(fresh.fade).toBe(0);
  });

  it('fades nothing else: a fall keeps its colour until it is overdue', () => {
    for (const day of [11, 14]) {
      expect(chest(trending(-5), day)).toMatchObject({ state: 'falling', tenths: -50, fade: 0 });
      expect(chest(trending(0), day)).toMatchObject({ state: 'holding', fade: 0 });
      expect(chest([1000, 1010], day)).toMatchObject({ state: 'new', fade: 0 });
    }
  });

  it('is overdue from day 15, whatever it was before', () => {
    expect(GYM_TREND.OVERDUE_AFTER_DAY).toBe(14);
    expect(tooLongWithout(14)).toBe(false);
    expect(tooLongWithout(15)).toBe(true);
    for (const percent of [4.2, 0, -5]) {
      expect(chest(trending(percent), 14).tenths).toBe(percent * 10);
      const overdue = chest(trending(percent), 15);
      expect(overdue).toMatchObject({ state: 'overdue', change: null, tenths: null, fade: 0, idleDays: 15 });
      // It was trained, and the group still says when.
      expect(overdue.lastTrained).toBe(addDays(TODAY, -15));
      expect(overdue.sessions).toBe(6);
    }
  });

  it('stays overdue until it is trained again: neglect is never rewarded with neutral', () => {
    for (const day of [15, 28, 56, 57, 400]) expect(chest(trending(4.2), day).state, `day ${day}`).toBe('overdue');
    const back = [...sessions('ex_a', [share('chest')], trending(0), 15), ...sessions('ex_a', [share('chest')], [1000])];
    expect(group(back, 'chest')).toMatchObject({ state: 'holding', idleDays: 0 });
    // Any exercise of the group clears it, a new one too.
    const other = [...sessions('ex_a', [share('chest')], trending(4.2), 40), ...sessions('ex_b', [share('chest')], [500])];
    expect(group(other, 'chest')).toMatchObject({ state: 'new', idleDays: 0 });
  });

  it('calls nothing overdue that was only tried: three training days in all', () => {
    expect(GYM_TREND.OVERDUE_FROM_TRAINING_DAYS).toBe(3);
    expect(chest([1000], 15)).toMatchObject({ state: 'untrained', trainingDays: 1 });
    expect(chest([1000, 1100], 15)).toMatchObject({ state: 'untrained', change: null, trainingDays: 2, lastTrained: addDays(TODAY, -15) });
    expect(chest([1000, 1000, 1000], 15).state).toBe('overdue');
    // Days, not exercises: two exercises on one day are one.
    const oneDay = ['ex_a', 'ex_b', 'ex_c'].flatMap((id) => sessions(id, [share('chest')], [1000], 20));
    expect(group(oneDay, 'chest')).toMatchObject({ state: 'untrained', trainingDays: 1 });
  });

  it('takes the latest day any of its exercises was trained', () => {
    const days = [...sessions('ex_a', [share('chest')], trending(4.2), 20), ...sessions('ex_b', [share('chest')], [500], 3)];
    expect(group(days, 'chest')).toMatchObject({ state: 'rising', idleDays: 3, fade: 0 });
    // Thirty days back the first one rests (D224): the group is trained, and has nothing to compare.
    const older = [...sessions('ex_a', [share('chest')], trending(4.2), 30), ...sessions('ex_b', [share('chest')], [500], 3)];
    expect(group(older, 'chest')).toMatchObject({ state: 'new', idleDays: 3, fade: 0, resting: 1 });
  });
});

describe('a Sixpack-Workout is training of the core', () => {
  const sixPack = (...days: string[]): OtherTraining[] => days.map((date) => ({ date, shares: [share('core')] }));
  const core = (days: ExerciseDay[], coreDays: string[]) =>
    gymStatus(exerciseTrends(days), TODAY, [], sixPack(...coreDays)).muscles.find((entry) => entry.muscle === 'core')!;
  const crunches = sessions('ex_crunch', [share('core')], trending(4), 30);

  it('ends the neglect, and the figure of an exercise stands until it rests', () => {
    expect(core(crunches, [])).toMatchObject({ state: 'overdue', idleDays: 30 });
    expect(core(crunches, [addDays(TODAY, -9)])).toMatchObject({ state: 'rising', tenths: 40, idleDays: 9, trainingDays: 7 });
    // 22 days after the last crunches their green is no answer to what is trained now (D224).
    expect(core(crunches, [addDays(TODAY, -8)])).toMatchObject({ state: 'new', resting: 1, sessions: 0, idleDays: 8 });
  });

  it('and every surface reads the same: the list, the word and the line', () => {
    const trends = exerciseTrends(crunches);
    const late = sixPack(addDays(TODAY, -8));
    expect([...restingExercises(trends, 'core', [], late)]).toEqual(['ex_crunch']);
    expect(restingExercises(trends, 'core', [], sixPack(addDays(TODAY, -9))).size).toBe(0);
    // A day with nothing to compare is no point of the line: nothing changed on it.
    expect(groupLine(trends, 'core', [], sixPack(addDays(TODAY, -9)))).toEqual(groupLine(trends, 'core'));
    // Of two exercises one goes on: where the other begins to rest, the line ends on what stands.
    const both = exerciseTrends([...crunches, ...sessions('ex_raise', [share('core')], trending(-4), 20)]);
    const line = groupLine(both, 'core', [], late);
    const figure = gymStatus(both, TODAY, [], late).muscles.find((entry) => entry.muscle === 'core')!.change;
    expect(line[line.length - 1]).toEqual({ date: addDays(TODAY, -8), value: figure });
    expect(shownTenths(figure)).toBe(-40);
  });

  it('is enough to train the core with: new after the first, overdue when it was left', () => {
    expect(core([], [TODAY])).toMatchObject({ state: 'new', sessions: 0, exercises: 0, lastTrained: TODAY });
    const left = [addDays(TODAY, -40), addDays(TODAY, -30), addDays(TODAY, -20)];
    expect(core([], left)).toMatchObject({ state: 'overdue', trainingDays: 3, idleDays: 20 });
    expect(core([], left.slice(1))).toMatchObject({ state: 'untrained', trainingDays: 2 });
  });

  it('counts a day once, no day ahead, and for no other group', () => {
    const status = gymStatus(exerciseTrends(crunches), TODAY, [], sixPack(addDays(TODAY, -30), addDays(TODAY, 1)));
    expect(status.muscles.find((entry) => entry.muscle === 'core')).toMatchObject({ trainingDays: 6, idleDays: 30 });
    expect(status.muscles.filter((entry) => entry.muscle !== 'core').every((entry) => entry.trainingDays === 0)).toBe(true);
  });
});

describe('a pause freezes it (K3)', () => {
  const days = sessions('ex_a', [share('chest')], trending(4.2), 24);

  it('counts no day of a pause towards «überfällig»', () => {
    expect(group(days, 'chest').state).toBe('overdue');
    // Twelve of the 24 days were a pause: 12 count.
    const paused = group(days, 'chest', [pause(addDays(TODAY, -20), addDays(TODAY, -9))]);
    expect(paused).toMatchObject({ state: 'rising', tenths: 42, idleDays: 12, fade: 0.5 });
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
    ...sessions('ex_calves', [share('calves')], [100, 100]),
    ...sessions('ex_core', [share('core')], trending(40), 30),
  ];

  it('rates the groups that state a figure, in the order of the groups', () => {
    expect(statusOf(days).rated).toEqual(['chest', 'back', 'quadriceps']);
  });

  it('is the mean of their values, each with equal weight — new, overdue and untrained groups take no part', () => {
    const status = statusOf(days);
    expect(status.muscles.map((entry) => entry.state)).toEqual([
      'rising', 'falling', 'untrained', 'untrained', 'untrained', 'overdue', 'holding', 'untrained', 'new', 'untrained',
    ]);
    expect(status.change).toBeCloseTo((6 - 3 + 1) / 3, 9);
    expect(status.tenths).toBe(13);
    expect(status.direction).toBe('holding');
  });

  it('is nothing where every group is overdue — no data, never a nought', () => {
    const status = statusOf(days, [], addDays(TODAY, 15));
    expect(status).toMatchObject({ rated: [], change: null, tenths: null, direction: null, strongest: null });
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
    const none = [...sessions('ex_a', [share('chest')], trending(1.7)), ...sessions('ex_b', [share('back')], trending(-4))];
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
    // No point before an exercise says something: an absence is no nought.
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
    expect(groupLine(exerciseTrends(sessions('ex_a', [share('chest')], [3, 2, 1])), 'chest')).toEqual([]);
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

  it('is switched on, after 21 days', () => {
    expect(GYM_TREND.EXERCISE_RESTS_AFTER_DAY).toBe(21);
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

  it('counts no day of a pause, as «überfällig» does not', () => {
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
    const alone = sessions('ex_old', [share('back')], trending(5), 12);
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
    const literal = gymStatus(trends, TODAY, [], [], null).muscles.find((entry) => entry.muscle === 'back')!;
    expect(literal.resting).toBe(0);
    expect(literal.compared).toBe(2);
    expect(literal.tenths).toBe(20);
    expect(restingExercises(trends, 'back', [], [], null).size).toBe(0);
    const line = groupLine(trends, 'back', [], [], null);
    expect(line[line.length - 1]!.value).toBe(literal.change);
    // What runs without a rule handed in is the constant's.
    expect(gymStatus(trends, TODAY)).toEqual(gymStatus(trends, TODAY, [], [], GYM_TREND.EXERCISE_RESTS_AFTER_DAY));
    expect(groupLine(trends, 'back')).toEqual(groupLine(trends, 'back', [], [], GYM_TREND.EXERCISE_RESTS_AFTER_DAY));
  });
});
