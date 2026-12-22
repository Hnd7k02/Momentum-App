import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../config/constants';
import { addDays } from '../dates';
import type { MuscleShare } from '../model';
import { percentChange, type ExerciseDay } from './performance';
import { exerciseTrends, shownTenths, trendAsOf, walkSessions } from './trend';

/**
 * The trend of an exercise: the best of its last two sessions against what
 * stood in the four before them, more weight on the bar as progress, and a
 * new beginning after a long break.
 */

const CHEST: MuscleShare[] = [{ muscle: 'chest', share: 100 }];
const START = '2026-09-07';

type Spec = Pick<ExerciseDay, 'value' | 'load' | 'bar' | 'reps'>;

/** A session worth `value` at a weight that never changes. */
const worth = (value: number): Spec => ({ value, load: 60000, bar: 60000, reps: 8 });
/** A session of `kg` × `reps`: the value the app gives it. */
const lift = (kg: number, reps: number): Spec => ({ value: kg * 1000 * (30 + reps), load: kg * 1000, bar: kg * 1000, reps });

/** Sessions of one exercise, a week apart where nothing else is said. */
function sessions(exerciseId: string, specs: readonly (number | Spec)[], shares: MuscleShare[] = CHEST, every = 7): ExerciseDay[] {
  return specs.map((spec, index) => {
    const session = typeof spec === 'number' ? worth(spec) : spec;
    return {
      ...session,
      date: addDays(START, index * every),
      exerciseId,
      shares,
      counted: 3,
      best: { score: session.value, set: { id: `${exerciseId}-${index}`, reps: 8, weightGrams: 60000, order: 0 } },
    };
  });
}

const trendOf = (specs: readonly (number | Spec)[], every = 7) => exerciseTrends(sessions('ex_a', specs, CHEST, every))[0]!;
/** The change as a screen shows it, in tenths of a percent. */
const tenthsOf = (specs: readonly (number | Spec)[], every = 7) => shownTenths(percentChange(trendOf(specs, every).ratio));

describe('what a trend compares', () => {
  it('sets the better of the last two sessions against the second best of the four before', () => {
    expect(trendOf([100, 104, 102, 103, 99, 108])).toMatchObject({ ratio: 108 / 103, basis: 6, against: 4, raised: false });
  });

  it('reads only the last six: what came before them rests', () => {
    const six = [100, 104, 102, 103, 99, 108];
    expect(trendOf([999, 1, 500, ...six]).ratio).toBe(trendOf(six).ratio);
  });

  it('takes what there is before: the second best of three, the mean of two, the one', () => {
    expect(trendOf([100, 102, 104, 110, 108])).toMatchObject({ ratio: 110 / 102, against: 3 });
    expect(trendOf([100, 102, 104, 110])).toMatchObject({ ratio: 110 / 101, against: 2 });
    expect(trendOf([100, 104, 106])).toMatchObject({ ratio: 1.06, against: 1 });
    expect(trendOf([100, 104])).toMatchObject({ ratio: 1.04, against: 1 });
  });

  it('counts a good day on the day itself', () => {
    expect(trendOf([100, 100, 100, 100, 104]).ratio).toBe(1.04);
  });

  it('is not moved by one bad day, and says two in a row', () => {
    expect(trendOf([100, 100, 100, 100, 100, 80]).ratio).toBe(1);
    expect(trendOf([100, 100, 100, 100, 80, 80]).ratio).toBe(0.8);
  });

  it('never holds one lucky day against the weeks after it', () => {
    expect(trendOf([100, 130, 100, 100, 100, 100]).ratio).toBe(1);
  });
});

describe('from when it says something', () => {
  it('is an improvement from the second session, and everything else from the fourth', () => {
    expect(GYM_TREND.RISE_FROM_SESSIONS).toBe(2);
    expect(GYM_TREND.MIN_SESSIONS).toBe(4);
    const nothing = { ratio: null, basis: 0, against: 0, raised: false };
    expect(trendOf([100])).toMatchObject(nothing);
    expect(trendOf([100, 100])).toMatchObject(nothing);
    expect(trendOf([100, 60])).toMatchObject(nothing);
    expect(trendOf([100, 60, 60])).toMatchObject(nothing);
    expect(trendOf([100, 60, 60, 60]).ratio).toBe(0.75);
    expect(trendOf([100, 100, 100, 100]).ratio).toBe(1);
  });

  it('takes the band for what an improvement is: +1,7 % is none, +1,8 % is one', () => {
    expect(trendOf([1000, 1017]).ratio).toBeNull();
    expect(trendOf([1000, 1018]).ratio).toBe(1.018);
  });

  it('withdraws a first improvement that did not last', () => {
    // +5 % on two sessions; the next two are weaker than the first.
    expect(trendOf([100, 105]).ratio).toBe(1.05);
    expect(trendOf([100, 105, 95]).ratio).toBe(1.05);
    expect(trendOf([100, 105, 95, 95]).ratio).toBe(95 / 102.5);
  });
});

describe('more weight on the bar is progress', () => {
  const twelves = [lift(80, 12), lift(80, 12), lift(80, 12), lift(80, 12)];

  it('although the repetitions drop with it: at most three percent', () => {
    // 80 kg × 12 to 82,5 kg × 9: the value alone would say −4,2 %.
    expect(lift(82.5, 9).value / lift(80, 12).value).toBeCloseTo(0.9576, 4);
    expect(trendOf([...twelves, lift(82.5, 9)])).toMatchObject({ ratio: GYM_TREND.RAISE_WORTH_MAX, raised: true });
    // A smaller plate is worth its own step: 1 kg on 80 is +1,25 %.
    expect(trendOf([...twelves, lift(81, 10)])).toMatchObject({ ratio: 81 / 80, raised: true });
  });

  it('is what the value says where that is more', () => {
    const { ratio, raised } = trendOf([...twelves, lift(85, 12)]);
    expect(ratio).toBe(85 / 80);
    expect(raised).toBe(false);
  });

  it('counts for its session and the three after, then the value speaks alone', () => {
    const after = (count: number) => trendOf([...twelves, ...Array.from({ length: count }, () => lift(82.5, 9))]);
    for (const count of [1, 2, 3, 4]) expect(after(count), `${count} sessions`).toMatchObject({ raised: true });
    // From the fifth the new weight stands against itself.
    expect(after(5).raised).toBe(false);
    expect(after(8).ratio).toBe(1);
  });

  it('is none where more than a third of the repetitions is gone', () => {
    // 8 of 12 stand: the raise counts. 7 of 12: it does not.
    expect(trendOf([...twelves, lift(82.5, 8)])).toMatchObject({ ratio: 1.03, raised: true });
    expect(trendOf([...twelves, lift(82.5, 7)])).toMatchObject({ ratio: 1, raised: false });
  });

  it('is none where the weight was on the bar before', () => {
    // One light week, and back: nothing new was lifted.
    const back = trendOf([...twelves, lift(82.5, 12), lift(70, 12), lift(82.5, 9)]);
    expect(back.raised).toBe(false);
  });

  it('ends with the weight: a step back down is no raise', () => {
    expect(trendOf([...twelves, lift(85, 8), lift(80, 8)]).raised).toBe(false);
  });

  it('reads the bar and never the body: whoever is heavier did not put weight on', () => {
    const pullUps = (body: number) => ({ value: body * 1000 * 38, load: body * 1000, bar: 0, reps: 8 });
    const { ratio, raised } = trendOf([pullUps(80), pullUps(80), pullUps(80), pullUps(80), { ...pullUps(82), value: 82000 * 36, reps: 6 }]);
    expect(raised).toBe(false);
    expect(ratio).toBe(1);
    // Five kilograms on the belt are a raise, measured on the whole load.
    const belt = { value: 85000 * 35, load: 85000, bar: 5000, reps: 5.5 };
    expect(trendOf([pullUps(80), pullUps(80), pullUps(80), pullUps(80), belt])).toMatchObject({ ratio: 1.03, raised: true });
  });

  it('counts less help from a machine as more weight', () => {
    const helped = (help: number, reps: number) => ({ value: (80 - help) * 1000 * (30 + reps), load: (80 - help) * 1000, bar: -help * 1000, reps });
    const four = [helped(20, 10), helped(20, 10), helped(20, 10), helped(20, 10)];
    expect(trendOf([...four, helped(18, 7)])).toMatchObject({ ratio: 1.03, raised: true });
  });

  it('is unknown to a hold: its seconds are all it has', () => {
    const held = (seconds: number) => ({ value: seconds, load: 0, bar: 0, reps: 0 });
    expect(trendOf([held(60), held(60), held(60), held(60), held(66)])).toMatchObject({ ratio: 1.1, raised: false });
  });
});

describe('back after a long break', () => {
  const day = (spec: number, date: string): ExerciseDay => ({ ...sessions('ex_a', [spec])[0]!, date });
  const before = sessions('ex_a', [100, 100, 100, 100]);
  const last = before[3]!.date;
  const comeback = (away: number, values: readonly number[]) =>
    exerciseTrends([...before, ...values.map((value, index) => day(value, addDays(last, away + index * 4)))])[0]!;

  it('begins anew where the user is weaker: the first weeks are not held against the form of before', () => {
    expect(GYM_TREND.RESTART_AFTER_DAY).toBe(21);
    expect(comeback(22, [90])).toMatchObject({ ratio: null, basis: 0 });
    // From the second session back an improvement is one again.
    expect(comeback(22, [90, 94])).toMatchObject({ ratio: 94 / 90, against: 1 });
  });

  it('goes on where nothing was lost', () => {
    expect(comeback(40, [100]).ratio).toBe(1);
    expect(comeback(40, [104]).ratio).toBe(1.04);
    // Two percent are the band, and no loss.
    expect(comeback(40, [98]).ratio).toBe(1);
  });

  it('is a break from the 22nd day', () => {
    expect(comeback(21, [90, 90]).ratio).toBe(0.9);
    expect(comeback(22, [90, 90]).ratio).toBeNull();
  });
});

describe('a series beside another', () => {
  /** Sessions of the series `keys` names, day after day. */
  const walk = (values: readonly number[], keys: string, every = 1) =>
    walkSessions(sessions('ex_a', values, CHEST, every), (index) => (keys[index] === '-' ? null : keys[index]!));

  it('is compared with itself alone', () => {
    const readings = walk([100, 80, 100, 80, 100, 80, 100, 80], 'abababab');
    expect(readings[6]!.own.ratio).toBe(1);
    expect(readings[7]!.own.ratio).toBe(1);
  });

  it('speaks as soon as it can; until then the last statement of the other stands', () => {
    const readings = walk([100, 100, 100, 100, 80, 80, 80, 80], 'aaaabbbb');
    expect(readings.map((reading) => reading.series)).toEqual([null, null, null, 'a', 'a', 'a', 'a', 'b']);
    expect(readings[6]).toMatchObject({ own: { ratio: null }, stated: { ratio: 1 }, on: addDays(START, 3) });
    expect(readings[7]).toMatchObject({ own: { ratio: 1 }, stated: { ratio: 1 }, on: addDays(START, 7) });
    // A rise needs two.
    expect(walk([100, 100, 100, 100, 80, 84], 'aaaabb')[5]).toMatchObject({ stated: { ratio: 1.05 }, series: 'b' });
  });

  it('lets no statement stand for longer than three weeks', () => {
    expect(GYM_TREND.STATEMENT_STANDS_DAYS).toBe(21);
    const later = (days: number) => {
      const list = sessions('ex_a', [100, 100, 100, 100, 80], CHEST, 1);
      return walkSessions([...list.slice(0, 4), { ...list[4]!, date: addDays(list[3]!.date, days) }], (index) => (index < 4 ? 'a' : 'b'))[4]!;
    };
    expect(later(21).stated.ratio).toBe(1);
    expect(later(22)).toMatchObject({ stated: { ratio: null }, series: null, on: null });
  });

  it('is joined by no session whose place is not known', () => {
    const readings = walk([100, 100, 100, 50, 100], 'aaa-a');
    expect(readings[3]).toMatchObject({ own: { ratio: null }, stated: { ratio: null } });
    expect(readings[4]!.stated).toMatchObject({ ratio: 1, basis: 4 });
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

  it('knows no window of time: whoever trains rarely is compared like whoever trains often', () => {
    const values = [100, 104, 102, 108, 90, 88];
    expect(trendOf(values, 21).ratio).toBe(trendOf(values, 2).ratio);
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

  it('gives every session the trend as of it, and ends on the exercise\'s one figure', () => {
    const trend = trendOf([100, 100, 100, 104, 108, 100]);
    // Nothing on two and three equal ones: only a rise is said so early.
    expect(trend.series.map((point) => point.ratio)).toEqual([null, null, null, 1.04, 1.08, 1.08]);
    expect(trend.series[5]!.ratio).toBe(trend.ratio);
  });

  it('never changes a reading later: each point is what the history up to it says', () => {
    // Rises, falls, raises of the bar and one break of five weeks.
    const specs = Array.from({ length: 120 }, (_, i) => lift(40 + 2.5 * Math.floor(((i * 7) % 60) / 9), 6 + ((i * 5) % 7)));
    const days = sessions('ex_a', specs, CHEST, 3).map((day, index) => (index < 60 ? day : { ...day, date: addDays(day.date, 35) }));
    const [trend] = exerciseTrends(days);
    expect(trend!.series.map((point) => point.ratio)).toEqual(days.map((_, i) => exerciseTrends(days.slice(0, i + 1))[0]!.ratio));
    expect(new Set(trend!.series.map((point) => point.ratio)).size).toBeGreaterThan(20);
  });

  it('shows a change with one decimal, rounded half away from zero', () => {
    expect(tenthsOf([1000, 1000, 1000, 1000, 1042])).toBe(42);
    expect(tenthsOf([1000, 1000, 1000, 1000, 970, 970])).toBe(-30);
  });
});

describe('a trend as of a day', () => {
  const trend = trendOf([100, 100, 100, 104, 108, 100]);

  it('is the trend with the last session on or before that day as the last', () => {
    expect(trendAsOf(trend, addDays(START, 21))).toBe(1.04);
    expect(trendAsOf(trend, addDays(START, 27))).toBe(1.04);
    expect(trendAsOf(trend, addDays(START, 28))).toBe(1.08);
    expect(trendAsOf(trend, addDays(START, 400))).toBe(trend.ratio);
  });

  it('is null while the exercise said nothing, and before its first session', () => {
    expect(trendAsOf(trend, addDays(START, 20))).toBeNull();
    expect(trendAsOf(trend, addDays(START, -1))).toBeNull();
  });
});
