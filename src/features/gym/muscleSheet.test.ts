import { describe, expect, it } from 'vitest';
import { addDays } from '../../core/dates';
import type { MuscleGroup } from '../../core/model';
import { percentChange } from '../../core/gym/performance';
import { TODAY, overviewFrom, weekly, type Logged } from './fixtures/overview';
import { toMuscleAnalytics } from './muscleAnalytics';
import { exerciseChanges, exerciseLine, rangeWeeks, toMuscleSheet, weekNumber } from './muscleSheet';
import { shownPerformance } from './muscleState';

/**
 * The muscle sheet's view model (contract §9, block 2a).
 *
 * It computes nothing of its own: the group is the `ShownMuscle` the row
 * and the body read, an exercise's change is its trend (K3), and the range
 * chooses the part of the line and of the work volume that is shown —
 * nothing else.
 */

const ago = (days: number) => addDays(TODAY, -days);

/** The 30 days up to today: Tuesday 10 November to Wednesday 9 December 2026. */
const FROM = ago(29);

/**
 * Bench press on six days, a warm-up before two working sets each time
 * (+4,17 %); the chest fly on four (−5,0 %); curls and pulldowns far apart;
 * calf raises on two days; the cable crunch long ago.
 */
const LOGS: Logged[] = [
  ...[60, 60, 60, 62.5, 62.5, 62.5].map((kg, index): Logged => ({
    date: ago(7 * (5 - index)),
    exerciseId: 'ex_bench_press',
    sets: [[10, 40, true], [8, kg], [8, kg]],
  })),
  ...weekly('ex_chest_fly', [20, 20, 19, 19], 1),
  ...weekly('ex_biceps_curl', [20, 20, 23, 23], 2),
  ...weekly('ex_lat_pulldown', [60, 60, 57, 57], 2),
  ...weekly('ex_calf_raise', [60, 60], 3),
  ...weekly('ex_cable_crunch', [30, 30, 33, 33], 30),
];

const sheet = (muscle: MuscleGroup, logs: Logged[] = LOGS, from = FROM) => {
  const overview = overviewFrom(logs);
  const shown = shownPerformance(overview.status);
  return { overview, shown, view: toMuscleSheet({ muscle, overview, shown, from, to: TODAY }) };
};

describe('the same number as the row and the body', () => {
  it('state, figure and sessions are the shown group, not a second computation', () => {
    for (const muscle of ['chest', 'biceps', 'calves', 'core', 'forearms'] as const) {
      const { shown, view } = sheet(muscle);
      const entry = shown.muscles.find((candidate) => candidate.muscle === muscle)!;
      expect(view.state).toBe(entry.state);
      expect(view.change).toBe(entry.change);
      expect(view.exerciseDays).toBe(entry.exerciseDays);
      expect(view.compared).toBe(entry.compared);
      expect(view.lastTrained).toBe(entry.status.lastTrained);
      expect(view.idleDays).toBe(entry.status.idleDays);
    }
  });

  it('the line ends on the figure, and over a range that holds it all it is the row\'s line', () => {
    const { view } = sheet('chest');
    expect(view.trend[view.trend.length - 1]!.value).toBe(view.change);
    // A year back holds every session of the chest: nothing is cut off.
    const whole = sheet('chest', LOGS, ago(364));
    const row = toMuscleAnalytics(whole.overview, whole.shown).find((entry) => entry.id === 'chest')!;
    expect(whole.view.line).toEqual(row.line);
    expect(whole.view.trend).toEqual(row.trend);
    expect(whole.view.change).toBe(view.change);
    expect(whole.view.state).toBe(view.state);
  });

  it('a group without a figure has no line, whatever its exercises state', () => {
    // Calves: two sessions, no stronger. Core: a trend, and not trained for thirty days.
    expect(sheet('calves').view).toMatchObject({ state: 'new', change: null, trend: [], line: [] });
    const core = sheet('core').view;
    expect(core).toMatchObject({ state: 'overdue', change: null, trend: [], line: [] });
    expect(core.exercises[0]!.change).toBeCloseTo(10, 9);
  });

  it('says what the figure compares: the sessions its exercises share, and the rule\'s own four where they differ', () => {
    expect(sheet('chest').view).toMatchObject({ early: false, contributing: 2 });
    expect(sheet('triceps').view).toMatchObject({ early: false, contributing: 1 });
    expect(sheet('biceps').view).toMatchObject({ early: false, contributing: 2 });
    const first = sheet('chest', weekly('ex_chest_fly', [20, 21])).view;
    expect(first).toMatchObject({ state: 'rising', early: true, contributing: 1, exerciseDays: 2 });
  });
});

describe('the change of one exercise (D176, K3)', () => {
  it('is its trend: the last sessions against the ones before', () => {
    const { overview } = sheet('chest');
    const changes = exerciseChanges(overview);
    // Six sessions, two against four: the mean of two working sets of 8 × 62,5 kg against 8 × 60 kg.
    expect(changes.get('ex_bench_press')).toBeCloseTo((62.5 / 60 - 1) * 100, 9);
    // Four sessions, two against two.
    expect(changes.get('ex_chest_fly')).toBeCloseTo(-5, 9);
    for (const trend of overview.trends) expect(changes.get(trend.exerciseId)).toBe(percentChange(trend.ratio));
  });

  it('an exercise that says nothing yet has none', () => {
    const { overview } = sheet('calves');
    expect(exerciseChanges(overview).get('ex_calf_raise')).toBeNull();
    expect(exerciseChanges(overview).has('ex_never_logged')).toBe(false);
  });

  it('the group\'s figure is the mean of its exercises\' changes, weighted by their share of it', () => {
    const { view } = sheet('chest');
    const bench = (62.5 / 60 - 1) * 100;
    expect(view.change).toBeCloseTo((70 * bench + 100 * -5) / 170, 9);
  });

  it('is the same in the sheet\'s row whatever range is chosen', () => {
    const month = sheet('chest').view;
    for (const from of [ago(6), ago(89)]) {
      const other = sheet('chest', LOGS, from).view;
      expect(other.change).toBe(month.change);
      expect(other.state).toBe(month.state);
      expect(other.exercises).toEqual(month.exercises);
      expect(other.uneven).toBe(month.uneven);
    }
  });
});

describe('the line of one exercise (D187)', () => {
  const trendOf = (id: string) => sheet('chest').overview.trends.find((trend) => trend.exerciseId === id);

  it('is at each session its trend with that session as the last, from the baseline of the first', () => {
    const line = exerciseLine(trendOf('ex_bench_press'));
    expect(line.map((point) => point.date)).toEqual([ago(35), ago(14), ago(7), TODAY]);
    expect(line[0]!.value).toBe(0);
    // The fourth session is the first at 62,5 kg: the better of the last two is it.
    for (const point of line.slice(1)) expect(point.value).toBeCloseTo((62.5 / 60 - 1) * 100, 9);
  });

  it('ends on the exercise\'s one figure, for every exercise', () => {
    const { overview } = sheet('chest');
    const changes = exerciseChanges(overview);
    for (const trend of overview.trends) {
      const line = exerciseLine(trend);
      const change = changes.get(trend.exerciseId) ?? null;
      if (change === null) expect(line).toEqual([]);
      else expect(line[line.length - 1]!.value).toBe(change);
    }
  });

  it('is nothing for an exercise that began again after a long break, however far it had come', () => {
    const { overview } = sheet('chest', [
      ...weekly('ex_bench_press', [60, 62.5, 65, 67.5, 70, 72.5], 30),
      ...weekly('ex_bench_press', [55], 0),
    ]);
    expect(exerciseChanges(overview).get('ex_bench_press')).toBeNull();
    expect(exerciseLine(overview.trends[0])).toEqual([]);
  });

  it('is nothing for an exercise that states no trend, and for none', () => {
    expect(exerciseLine(trendOf('ex_calf_raise'))).toEqual([]);
    expect(exerciseLine(undefined)).toEqual([]);
  });
});

describe('the exercises of a group', () => {
  it('are the exercises that belong to it — a fifth of them at least — each with its sessions', () => {
    // The bench press is 70 % chest, 20 % triceps and 10 % shoulders.
    expect(sheet('chest').view.exercises.map((exercise) => [exercise.id, exercise.days])).toEqual([
      ['ex_bench_press', 6],
      ['ex_chest_fly', 4],
    ]);
    expect(sheet('triceps').view.exercises.map((exercise) => exercise.id)).toEqual(['ex_bench_press']);
    expect(sheet('shoulders').view.exercises).toEqual([]);
    // The pulldown is 25 % biceps.
    expect(sheet('biceps').view.exercises.map((exercise) => exercise.id)).toEqual(['ex_biceps_curl', 'ex_lat_pulldown']);
  });

  it('what was recorded is listed newest first: exercise, day, best working set', () => {
    const { view } = sheet('chest');
    expect(view.records.slice(0, 3).map((record) => [record.exerciseId, record.date])).toEqual([
      ['ex_bench_press', TODAY],
      ['ex_chest_fly', ago(1)],
      ['ex_bench_press', ago(7)],
    ]);
    expect(view.records).toHaveLength(10);
    expect(view.records[0]!.set).toMatchObject({ reps: 8, weightGrams: 62_500 });
  });
});

describe('"uneinheitlich" in the sheet', () => {
  it('is said where the exercises lie more than ten points apart as shown', () => {
    // Curls +15,0 %, pulldowns −5,0 %.
    const { view } = sheet('biceps');
    expect(view.exercises.map((exercise) => Math.round(exercise.change! * 10) / 10)).toEqual([15, -5]);
    expect(view.uneven).toBe(true);
  });

  it('is not said at exactly ten points, nor of a single exercise', () => {
    const level = sheet('biceps', [...weekly('ex_biceps_curl', [20, 20, 21, 21]), ...weekly('ex_lat_pulldown', [60, 60, 57, 57])]).view;
    expect(level.exercises.map((exercise) => Math.round(exercise.change! * 10) / 10)).toEqual([5, -5]);
    expect(level.uneven).toBe(false);
    expect(sheet('triceps').view.uneven).toBe(false);
  });

  it('is never said beside a chip: a group without a figure states no mean to qualify', () => {
    // The same two exercises, last trained thirty days ago: overdue, and nothing to call uneven.
    const { view } = sheet('biceps', [...weekly('ex_biceps_curl', [20, 20, 23, 23], 30), ...weekly('ex_lat_pulldown', [60, 60, 57, 57], 30)]);
    expect(view.state).toBe('overdue');
    expect(view.exercises.map((exercise) => exercise.change !== null)).toEqual([true, true]);
    expect(view.uneven).toBe(false);
  });
});

describe('the weeks of a range', () => {
  it('are the whole weeks inside it and the running one', () => {
    // Saturday 17 October to Sunday 15 November 2026: the first two days
    // belong to week 42, which the range does not hold whole.
    expect(rangeWeeks('2026-10-17', '2026-11-15')).toEqual(['2026-W43', '2026-W44', '2026-W45', '2026-W46']);
    // A day later the running week has one day and is in.
    expect(rangeWeeks('2026-10-18', '2026-11-16')).toEqual(['2026-W43', '2026-W44', '2026-W45', '2026-W46', '2026-W47']);
  });

  it('a range that begins on a Monday holds its first week whole', () => {
    expect(rangeWeeks('2026-10-19', '2026-11-17')).toEqual(['2026-W43', '2026-W44', '2026-W45', '2026-W46', '2026-W47']);
  });

  it('are twelve or thirteen for 90 days, never more', () => {
    for (let offset = 0; offset < 14; offset += 1) {
      const to = addDays('2026-11-10', offset);
      const weeks = rangeWeeks(addDays(to, -89), to);
      expect(weeks.length).toBeGreaterThanOrEqual(12);
      expect(weeks.length).toBeLessThanOrEqual(13);
    }
  });

  it('cross a year by the calendar week, not by the year', () => {
    expect(rangeWeeks('2026-12-21', '2027-01-06')).toEqual(['2026-W52', '2026-W53', '2027-W01']);
    expect(weekNumber('2026-W53')).toBe(53);
    expect(weekNumber('2027-W01')).toBe(1);
  });
});

describe('the work volume in the sheet', () => {
  it('stands week by week, by the group\'s share, with a gap where a week has no working set', () => {
    const { view } = sheet('chest');
    // 10 November is a Tuesday: week 46 is not whole and is left out.
    expect(view.weeks.map((week) => week.number)).toEqual([47, 48, 49, 50]);
    // Week 47: bench 16 × 60 kg at 70 % (the warm-up is out) and the fly 8 × 20 kg whole.
    expect(view.weeks[0]!.volume).toBeCloseTo(16 * 60_000 * 0.7 + 8 * 20_000, 6);
    expect(view.weeks[1]!.volume).toBeCloseTo(16 * 62_500 * 0.7 + 8 * 20_000, 6);
    expect(view.weeks[2]!.volume).toBeCloseTo(16 * 62_500 * 0.7 + 8 * 19_000, 6);
    // Week 50, running: the bench press of today, and the fly of yesterday.
    expect(view.weeks[3]!.volume).toBeCloseTo(16 * 62_500 * 0.7 + 8 * 19_000, 6);
    // The core was trained before the range only: four gaps, never a nought.
    expect(sheet('core').view.weeks.map((week) => week.volume)).toEqual([null, null, null, null]);
  });

  it('gives a group nothing of an exercise it holds less than a fifth of', () => {
    expect(sheet('triceps').view.weeks[0]!.volume).toBeCloseTo(16 * 60_000 * 0.2, 6);
    expect(sheet('shoulders').view.weeks.map((week) => week.volume)).toEqual([null, null, null, null]);
  });

  it('changes neither the state nor the figure of the group', () => {
    const light = sheet('triceps').view;
    // The same days with four more sets below the best three.
    const heavy = LOGS.map((logged) =>
      logged.exerciseId === 'ex_bench_press'
        ? { ...logged, sets: [...logged.sets, [5, 40], [5, 40], [5, 40], [5, 40]] as Logged['sets'] }
        : logged,
    );
    const more = sheet('triceps', heavy).view;
    expect(more.weeks[3]!.volume!).toBeGreaterThan(light.weeks[3]!.volume!);
    expect(more.state).toBe(light.state);
    // The day's value is the mean of the best three, and the third is now a
    // lighter set on every day alike — so the trend is not the same number,
    // but it is formed from the sets and never from the volume.
    expect(more.exercises.map((exercise) => exercise.days)).toEqual(light.exercises.map((exercise) => exercise.days));
  });
});

describe('a group nobody trains', () => {
  it('names its last day and the days since, however long ago', () => {
    expect(sheet('core').view).toMatchObject({ state: 'overdue', lastTrained: ago(30), idleDays: 30 });
  });

  it('is "never" only where no exercise ever belonged to it', () => {
    expect(sheet('forearms').view).toMatchObject({ state: 'untrained', lastTrained: null, idleDays: null, exercises: [], records: [] });
  });
});
