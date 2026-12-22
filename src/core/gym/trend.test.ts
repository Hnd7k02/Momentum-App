import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../config/constants';
import { addDays } from '../dates';
import type { MuscleShare } from '../model';
import { exerciseDayValue, percentChange, type ExerciseDay, type SetInput } from './performance';
import { directionOf, exerciseTrends, shownTenths, trendAsOf, walkSessions, type TrendDirection } from './trend';

/**
 * The trend of an exercise: the best of its last sessions against what
 * stood before them, the last three weeks against the three before, more
 * weight on the bar as progress, and a new beginning after a long break.
 */

const CHEST: MuscleShare[] = [{ muscle: 'chest', share: 100 }];
const START = '2026-09-07';

type Spec = Pick<ExerciseDay, 'value' | 'over' | 'all' | 'load' | 'bar' | 'reps'> & Partial<Pick<ExerciseDay, 'bars'>>;

/** Three equal sets worth `value` each. */
const three = (value: number) => ({ value, over: [value, value, value], all: [value, value, value] });
/** A session worth `value` at a weight that never changes. */
const worth = (value: number): Spec => ({ ...three(value), load: 60000, bar: 60000, reps: 8 });
/** A session of `kg` × `reps`: the value the app gives it. */
const lift = (kg: number, reps: number): Spec => ({ ...three(kg * 1000 * (30 + reps)), load: kg * 1000, bar: kg * 1000, reps });

/** Sessions of one exercise, a week apart where nothing else is said. */
function sessions(exerciseId: string, specs: readonly (number | Spec)[], shares: MuscleShare[] = CHEST, every = 7): ExerciseDay[] {
  return specs.map((spec, index) => {
    const session = typeof spec === 'number' ? worth(spec) : spec;
    return {
      bars: [session.bar, session.bar, session.bar],
      ...session,
      date: addDays(START, Math.round(index * every)),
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

describe('a set more or less than usual', () => {
  const metric = { repsDivisor: 30, topSets: 3 };
  const day = (...sets: [kg: number, reps: number][]): Spec =>
    exerciseDayValue(sets.map(([kg, reps], order): SetInput => ({ id: `s${order}`, reps, weightGrams: kg * 1000, order })), metric)!;
  const usual = Array.from({ length: 5 }, () => day([60, 10], [80, 8], [80, 8]));

  it('a lighter first set left out is no more weight on the bar', () => {
    for (const today of [day([80, 7]), day([80, 7], [80, 7]), day([80, 8])]) {
      const trend = trendOf([...usual, today]);
      expect(trend.raised).toBe(false);
      expect(directionOf(percentChange(trend.ratio))).toBe('holding');
    }
  });

  it('a real step is one, on a single set as well', () => {
    for (const today of [day([82.5, 7]), day([60, 10], [82.5, 7], [82.5, 6])]) {
      const trend = trendOf([...usual, today]);
      expect(directionOf(percentChange(trend.ratio))).toBe('rising');
    }
    expect(trendOf([...usual, day([82.5, 7])]).raised).toBe(true);
    // Half a step — one of the two sets that count — is shown, and no colour yet.
    expect(shownTenths(percentChange(trendOf([...usual, day([82.5, 8], [80, 8], [80, 8])]).ratio))).toBe(16);
  });

  it('a warm-up nobody marked is no measure for the set that counts', () => {
    const { HEAVY_FROM } = GYM_TREND;
    expect(HEAVY_FROM).toBe(0.8);
    const way = (top: number, ...steps: [number, number][]) => day(...steps, [top, 5]);
    const deadlift = [0, 1, 2, 3].map((week) => way(130 + 2.5 * week, [60, 5], [100, 5]));
    // A record on the bar, and a step on the way up more or less: the rise is the bar's own.
    for (const steps of [[[60, 5], [100, 5]], [[60, 5], [100, 5], [105, 3]], []] as [number, number][][]) {
      const { ratio } = trendOf([...deadlift, way(140, ...steps)]);
      expect(ratio).toBeCloseTo(140 / 132.5, 10);
    }
    // Two hard sets that never change stay where they are, whatever stands before them.
    expect(trendOf([...usual, day([50, 10], [80, 8], [80, 8])]).ratio).toBe(1);
    // And a top set speaks, whatever its back-off sets do.
    const top = (kg: number, back: number) => day([kg, 5], [70, back], [70, back]);
    expect(trendOf([top(100, 10), top(100, 10), top(100, 10), top(100, 10), top(105, 8)]).ratio).toBeCloseTo(1.05, 10);
  });

  it('one heavy set and two lighter ones: a repetition more or less is the form of the day', () => {
    const evening = (kg: number, reps: number, back = 10) => day([kg, reps], [75, back], [75, back]);
    const level = [5, 6, 5, 4, 5, 5, 6, 5, 4, 5, 6, 5].map((reps) => evening(100, reps));
    for (const { ratio } of trendOf(level, 3.5).series) expect([null, 'holding']).toContain(directionOf(percentChange(ratio)));
    const says = (...lately: Spec[]) => directionOf(percentChange(trendOf([...level, ...lately], 3.5).ratio));
    // Better in every set is better …
    expect(says(evening(100, 7, 12))).toBe('rising');
    // … and where the weight went up or down, the set that has it speaks alone.
    expect(says(evening(105, 5))).toBe('rising');
    expect(says(evening(95, 5), evening(95, 5), evening(95, 5))).toBe('falling');
  });

  it('from four fifths of the heaviest load a set counts', () => {
    const waves = [day([100, 5], [80, 10]), day([100, 5], [80, 10]), day([100, 5], [80, 10]), day([100, 5], [80, 10])];
    // The set at 80 kg is heavy, and three repetitions more on it are progress …
    expect(trendOf([...waves, day([100, 5], [80, 13])]).ratio).toBeGreaterThan(1.02);
    // … the one at 77,5 kg is not.
    expect(trendOf([...waves, day([100, 5], [77.5, 13])]).ratio).toBe(1);
  });
});

describe('sets that are no measure for one another', () => {
  const of = (kg: number, reps: number): Spec => ({ ...three(kg * 1000 * (30 + reps)), load: kg * 1000, bar: kg * 1000, reps });

  it('a heavy evening among evenings of ten is no rise, and the ones after it are no fall', () => {
    const tens = [of(75, 10), of(75, 10), of(75, 10), of(75, 10)];
    expect(percentChange((92.5 * 34) / (75 * 40))).toBeGreaterThan(4);
    expect(trendOf([...tens, of(92.5, 4)], 3)).toMatchObject({ ratio: 1, raised: false });
    expect(trendOf([...tens, of(92.5, 4), of(75, 10)], 3).ratio).toBe(1);
  });

  it('eights are no measure for twelves: a new block begins level and not red', () => {
    expect(GYM_TREND.ALIKE_REPS).toBe(0.75);
    const eights = [of(80, 8), of(80, 8), of(80, 8), of(80, 8)];
    expect(trendOf([...eights, of(67.5, 11), of(67.5, 11)], 3).ratio).toBe(1);
    // Nines against twelves are the same kind of set, and what is weaker is said.
    const nines = [of(80, 9), of(80, 9), of(80, 9), of(80, 9)];
    expect(trendOf([...nines, of(67.5, 12), of(67.5, 12)], 3).ratio).toBeLessThan(0.95);
  });

  it('a set that is worth less stays less: heavier and far fewer is no excuse', () => {
    const tens = [of(80, 10), of(80, 10), of(80, 10), of(80, 10)];
    expect(trendOf([...tens, of(85, 5), of(85, 5)]).ratio).toBeCloseTo((85 * 35) / (80 * 40), 10);
  });
});

describe('a whole week', () => {
  const metric = { repsDivisor: 30, topSets: 3 };
  const day = (date: number, kg: number): ExerciseDay => {
    const sets = [0, 1, 2].map((order): SetInput => ({ id: `s${order}`, reps: 8, weightGrams: kg * 1000, order }));
    return { ...sessions('ex_a', [1])[0]!, ...exerciseDayValue(sets, metric)!, date: addDays('2026-03-02', date) };
  };
  const steady = [0, 3, 7, 10, 14, 17, 21, 24, 28, 31];
  const after = (...light: number[]) =>
    exerciseTrends([...steady.map((at) => day(at, 80)), ...light.map((at) => day(at, 67.5))])[0]!.ratio;

  it('forgives a light week on its days, and also when its second evening falls a day later', () => {
    expect(after(35, 38)).toBe(1);
    expect(after(35, 39)).toBe(1);
    expect(after(36, 41)).toBe(1);
  });

  it('and says it once the week is over', () => {
    expect(after(35, 38, 42)).toBeLessThan(0.9);
  });
});

describe('what a trend compares', () => {
  it('sets the better of the last two sessions against the second best of the four before', () => {
    expect(trendOf([100, 104, 102, 103, 99, 108])).toMatchObject({ ratio: 108 / 103, basis: 6, span: 6, raised: false });
  });

  it('reads only the last six of a weekly exercise: what came before them rests', () => {
    const six = [100, 104, 102, 103, 99, 108];
    expect(trendOf([999, 1, 500, ...six]).ratio).toBe(trendOf(six).ratio);
  });

  it('takes what there is before: the second best of three, the mean of two, the one', () => {
    expect(trendOf([100, 102, 104, 110, 108])).toMatchObject({ ratio: 110 / 102, span: 5 });
    expect(trendOf([100, 102, 104, 110])).toMatchObject({ ratio: 110 / 101, span: 4 });
    expect(trendOf([100, 104, 106])).toMatchObject({ ratio: 1.06, span: 3 });
    expect(trendOf([100, 104])).toMatchObject({ ratio: 1.04, span: 2 });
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

  it('takes a whole week for today where the exercise is trained more often: twice as many stand before it', () => {
    expect(GYM_TREND.RECENT_DAYS).toBe(7);
    // Every other day: days 0 to 7 before the last are four sessions, against the eight before them.
    const often = (last: readonly number[]) => trendOf([...Array.from({ length: 8 }, () => 100), ...last], 2);
    expect(often([90, 90, 90, 90])).toMatchObject({ ratio: 0.9, span: 12 });
    // One of the four was as good as ever: no fall.
    expect(often([100, 90, 90, 90]).ratio).toBe(1);
    // With fewer sessions the week is as long as twice as many before it allow.
    expect(trendOf([100, 100, 100, 100, 90, 90], 2)).toMatchObject({ ratio: 0.9, span: 6 });
  });
});

describe('what no single evening shows, the weeks do', () => {
  /** Twice a week, three weeks at one level and three at another. */
  const weeks = (before: readonly number[], lately: readonly number[]) => trendOf([...before, ...lately], 3.5);

  it('sets the last three weeks against the three before, each without its weakest third', () => {
    expect([GYM_TREND.CLIMB_DAYS, GYM_TREND.CLIMB_SESSIONS, GYM_TREND.CLIMB_COUNTS]).toEqual([21, 4, 2 / 3]);
    // Half a percent more every time: the last evening is 1,5 % above its level, the weeks are 3 % apart.
    const slow = weeks([100, 100.5, 101, 101.5, 102, 102.5], [103, 103.5, 104, 104.5, 105, 105.5]);
    expect(slow).toMatchObject({ span: 12, raised: false });
    expect(slow.ratio).toBeCloseTo(104.75 / 101.75, 12);
  });

  it('is moved by no single evening: neither by a lucky one nor by a bad one a month ago', () => {
    const level = [100, 100, 100, 100, 100, 100];
    // Five percent on one evening are little more than one on three weeks.
    expect(directionOf(percentChange(weeks(level, [100, 105, 100, 100, 100, 100]).ratio))).toBe('holding');
    // A light week, both evenings of it, is left out.
    expect(weeks([100, 80, 80, 100, 100, 100], level).ratio).toBe(1);
  });

  it('needs four sessions on either side: once a week the last two stand against the same weeks already', () => {
    expect(trendOf([100, 100, 101, 101, 102, 102, 103, 103], 7)).toMatchObject({ ratio: 103 / 102, span: 6 });
  });

  it('says a rise and nothing else, and none in a week that is weaker', () => {
    const climbed = [100, 101, 102, 103, 104, 105, 106, 107, 108, 109];
    expect(weeks(climbed.slice(0, 6), [...climbed.slice(6), 109, 109]).ratio).toBeGreaterThan(1.03);
    // Three evenings, seven days, all below what stood before.
    expect(weeks(climbed.slice(0, 6), [106, 107, 108, 100, 100, 100]).ratio).toBe(100 / 107);
  });
});

/* ── Kinds of training, written out as sets ─────────────────────────────── */

describe('who trains like this', () => {
  /** `80, 9, 8, 7` is 80 kg × 9, × 8, × 7. */
  type Workout = readonly [kg: number, ...reps: number[]];

  /** What the exercise says after each workout, from its sets. `body` is the bodyweight of the day, for a pull-up. */
  function said(workouts: readonly Workout[], on: readonly number[], body?: (index: number) => number): (TrendDirection | null)[] {
    const days = workouts.map(([kg, ...reps], index): ExerciseDay => {
      const own = body === undefined ? 0 : body(index) * 1000;
      const sets = reps.map(
        (count, order): SetInput => ({ id: `${index}-${order}`, order, reps: count, weightGrams: own + kg * 1000, ...(body ? { barGrams: kg * 1000 } : {}) }),
      );
      const date = addDays(START, Math.floor(index / on.length) * 7 + on[index % on.length]!);
      return { date, exerciseId: 'ex_a', shares: CHEST, ...exerciseDayValue(sets, { repsDivisor: 30, topSets: 3 })! };
    });
    return exerciseTrends(days)[0]!.series.map((point) => directionOf(percentChange(point.ratio)));
  }
  const times = <T,>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
  const last = <T,>(values: readonly T[]): T => values[values.length - 1]!;
  const TWICE = [0, 3];
  const THRICE = [0, 2, 4];

  it('a beginner, three times a week and 2,5 kg more each time: going back ten percent is no fall', () => {
    const five = (kg: number): Workout => [kg, 5, 5, 5];
    const way = [50, 52.5, 55, 57.5, 60, 62.5, 65, 67.5, 70].map(five);
    // Two misses at 72,5 kg, then 65 again and on from there.
    const colours = said([...way, [72.5, 5, 4, 3], [72.5, 4, 4, 3], ...[65, 67.5, 70, 72.5, 75].map(five)], THRICE);
    expect(colours.slice(1, 10)).toEqual(times(9, 'rising'));
    expect(colours).not.toContain('falling');
    expect(last(colours)).toBe('rising');
  });

  it('a heavy, a light and a medium day a week: the light day is planned, and 2,5 kg more colour the week', () => {
    const week = (kg: number): Workout[] => [[kg, 5, 5, 5], [kg * 0.8, 5, 5, 5], [kg * 0.9, 5, 5, 5]];
    const colours = said([100, 100, 100, 100, 102.5].flatMap(week), THRICE);
    // From the third week, once two heavy days stand before it.
    expect(colours.slice(8, 12)).toEqual(times(4, 'holding'));
    expect(colours.slice(12)).toEqual(times(3, 'rising'));
  });

  it('a light week after five heavy ones: no fall, and no rise once it is over', () => {
    const normal: Workout = [80, 10, 9, 8];
    const light: Workout = [67.5, 8, 8, 8];
    const colours = said([...times(10, normal), light, light, ...times(8, normal)], TWICE);
    expect(colours.slice(3)).toEqual(times(17, 'holding'));
  });

  it('a week and more below the level is red all the same, for as long as it is new', () => {
    const colours = said([...times(8, [80, 10, 9, 8] as Workout), ...times(6, [80, 8, 7, 6] as Workout)], TWICE);
    // The third weak evening: a week after the first.
    expect(colours.slice(8)).toEqual(['holding', 'holding', 'falling', 'falling', 'falling', 'falling']);
  });

  it('a repetition less in every set is the form of a day, two are a loss', () => {
    const before = times(8, [80, 10, 10, 10] as Workout);
    expect(last(said([...before, ...times(3, [80, 9, 9, 9] as Workout)], TWICE))).toBe('holding');
    expect(last(said([...before, ...times(3, [80, 8, 8, 8] as Workout)], TWICE))).toBe('falling');
  });

  it('a repetition more a week, first here and then there: no evening shows it, the weeks do', () => {
    const steps: Workout[] = [[80, 9, 8, 8], [80, 9, 9, 8], [80, 9, 9, 9], [80, 10, 9, 9], [80, 10, 10, 9], [80, 10, 10, 10], [80, 11, 10, 10], [80, 11, 11, 10]];
    const colours = said(steps.flatMap((sets) => [sets, sets]), TWICE);
    // From the fifth week there are three weeks before the last three.
    expect(colours.slice(9)).toEqual(times(7, 'rising'));
    // And it ends with the progress: four weeks at one level.
    expect(said([...steps.flatMap((sets) => [sets, sets]), ...times(8, last(steps))], TWICE).slice(-2)).toEqual(times(2, 'holding'));
  });

  it('more repetitions first and then more weight, once a week: green the evening it happens, never red', () => {
    const colours = said([[80, 10, 9, 8], [80, 10, 10, 10], [80, 11, 10, 10], [80, 12, 11, 11], [80, 12, 12, 12], [82.5, 10, 9, 9], [82.5, 11, 10, 9]], [0]);
    expect(colours).toEqual([null, ...times(6, 'rising')]);
  });

  it('eight pull-ups are eight pull-ups, whatever the scales say', () => {
    const lighter = (index: number) => 85 - 0.4 * index;
    expect(said(times(12, [0, 8, 7, 6] as Workout), TWICE, lighter).slice(3)).toEqual(times(9, 'holding'));
    // With a machine's help the load falls faster still.
    expect(said(times(12, [-40, 10, 9, 8] as Workout), TWICE, lighter).slice(3)).toEqual(times(9, 'holding'));
    // The other way round no kilogram on the scales makes anybody stronger.
    expect(said(times(12, [0, 8, 7, 6] as Workout), TWICE, (index) => 75 + 0.5 * index).slice(3)).toEqual(times(9, 'holding'));
    // One more in every set is progress as ever.
    expect(last(said([...times(6, [0, 8, 7, 6] as Workout), [0, 9, 8, 7]], TWICE, lighter))).toBe('rising');
  });

  it('one set on a short evening is no rise, and three after weeks of one are no fall', () => {
    const full: Workout = [80, 9, 8, 7];
    const short: Workout = [80, 9];
    expect(said([...times(6, full), short, full, full], TWICE).slice(3)).toEqual(times(6, 'holding'));
    expect(said([...times(6, short), full, full, full], TWICE).slice(3)).toEqual(times(6, 'holding'));
    // A better single set still counts, and so does a weaker one.
    expect(last(said([...times(6, full), [80, 10]], TWICE))).toBe('rising');
    expect(last(said([...times(6, full), ...times(3, [80, 7] as Workout)], TWICE))).toBe('falling');
  });

  it('twelves after weeks of fives: the fives are no measure for them, and the twelves are one for each other', () => {
    const fives = times(8, [100, 5, 5, 5, 5] as Workout);
    const twelves: Workout = [70, 12, 11, 10];
    expect(said([...fives, ...times(8, twelves)], TWICE).slice(8)).toEqual(times(8, 'holding'));
    expect(last(said([...fives, ...times(6, twelves), ...times(3, [70, 10, 9, 8] as Workout)], TWICE))).toBe('falling');
  });
});

describe('from when it says something', () => {
  it('is an improvement from the second session, and everything else from the fourth', () => {
    expect(GYM_TREND.RISE_FROM_SESSIONS).toBe(2);
    expect(GYM_TREND.MIN_SESSIONS).toBe(4);
    const nothing = { ratio: null, basis: 0, span: 0, raised: false };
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
    const pullUps = (body: number) => ({ ...three(body * 1000 * 38), load: body * 1000, bar: 0, reps: 8 });
    const { ratio, raised } = trendOf([pullUps(80), pullUps(80), pullUps(80), pullUps(80), { ...pullUps(82), ...three(82000 * 36), reps: 6 }]);
    expect(raised).toBe(false);
    expect(ratio).toBe(1);
    // Five kilograms on the belt are a raise, measured on the whole load.
    const belt = { ...three(85000 * 35), load: 85000, bar: 5000, reps: 5.5 };
    expect(trendOf([pullUps(80), pullUps(80), pullUps(80), pullUps(80), belt])).toMatchObject({ ratio: 1.03, raised: true });
  });

  it('counts less help from a machine as more weight', () => {
    const helped = (help: number, reps: number) => ({ ...three((80 - help) * 1000 * (30 + reps)), load: (80 - help) * 1000, bar: -help * 1000, reps });
    const four = [helped(20, 10), helped(20, 10), helped(20, 10), helped(20, 10)];
    expect(trendOf([...four, helped(18, 7)])).toMatchObject({ ratio: 1.03, raised: true });
  });

  it('is unknown to a hold: its seconds are all it has', () => {
    const held = (seconds: number) => ({ ...three(seconds), load: 0, bar: 0, reps: 0 });
    // They stand beside a hundred, as repetitions beside thirty: six seconds more are a step, two are not.
    expect(GYM_TREND.HOLD_BESIDE_SECONDS).toBe(100);
    expect(trendOf([held(60), held(60), held(60), held(60), held(66)])).toMatchObject({ ratio: 166 / 160, raised: false });
    expect(tenthsOf([held(60), held(60), held(60), held(60), held(62)])).toBe(13);
    // And what is kept of a session are the seconds themselves.
    expect(trendOf([held(60), held(66)]).series[1]).toMatchObject({ value: 66, over: [66, 66, 66] });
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
    expect(comeback(22, [90, 94])).toMatchObject({ ratio: 94 / 90, span: 2 });
  });

  it('goes on where nothing was lost', () => {
    expect(comeback(40, [100]).ratio).toBe(1);
    expect(comeback(40, [104]).ratio).toBe(1.04);
    // Two and a half percent are the band, and no loss.
    expect(comeback(40, [97.5]).ratio).toBe(1);
    expect(comeback(40, [97.4]).ratio).toBeNull();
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

  it('compares whoever trains rarely by sessions: two against four, however far apart they lie', () => {
    const values = [100, 104, 102, 108, 90, 88];
    expect(trendOf(values, 21).ratio).toBe(90 / 104);
    expect(trendOf(values, 14).ratio).toBe(90 / 104);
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
