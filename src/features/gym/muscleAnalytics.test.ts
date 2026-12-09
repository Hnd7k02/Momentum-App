import { describe, expect, it } from 'vitest';
import { addDays } from '../../core/dates';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import { groupLine } from '../../core/gym/state';
import { TODAY, overviewFrom, own, weekly, type Logged } from './fixtures/overview';
import { SPARKLINE_POINTS, fromBaseline, toMuscleAnalytics, windowOf, type MuscleAnalyticsView } from './muscleAnalytics';
import { shownPerformance } from './muscleState';

/**
 * The rows' view model (block 2a): every number is the core's, and the one
 * thing this file decides is which part of a line a row shows.
 */

const ago = (days: number) => addDays(TODAY, -days);

/** Six sessions whose trend is `percent`: three at 100 kg, three at 100 kg + percent. */
const trending = (percent: number): number[] => [100, 100, 100, 100 + percent, 100 + percent, 100 + percent];

const viewsOf = (logs: Logged[], from: string | null = null) => {
  const overview = overviewFrom(logs, { names: { ex_chest_fly: 'Cable Fly', ex_pec_deck: 'Butterfly' } });
  return { overview, views: toMuscleAnalytics(overview, shownPerformance(overview.status), from) };
};
const of = (views: MuscleAnalyticsView[], muscle: MuscleGroup) => views.find((view) => view.id === muscle)!;

describe('toMuscleAnalytics', () => {
  const logs = [
    ...weekly('ex_chest_fly', trending(5)),
    ...weekly('ex_leg_extension', trending(-4)),
    ...weekly('ex_calf_raise', [60, 62]),
    ...weekly('ex_cable_crunch', trending(5), 40),
  ];

  it('covers all ten groups in domain order', () => {
    expect(viewsOf(logs).views.map((view) => view.id)).toEqual(MUSCLE_GROUPS);
  });

  it('state and figure are the shown group\'s: nothing is computed a second time', () => {
    const { overview, views } = viewsOf(logs);
    const shown = shownPerformance(overview.status);
    for (const view of views) {
      const entry = shown.muscles.find((candidate) => candidate.muscle === view.id)!;
      expect(view.state).toBe(entry.state);
      expect(view.delta).toBe(entry.change);
      expect(view.fade).toBe(entry.fade);
      expect(view.exerciseDays).toBe(entry.exerciseDays);
      expect(view.compared).toBe(entry.compared);
      expect(view.lastTrainedAt).toBe(entry.status.lastTrained);
      expect(view.idleDays).toBe(entry.status.idleDays);
    }
    expect(of(views, 'chest')).toMatchObject({ state: 'improved', lastTrainedAt: TODAY, idleDays: 0 });
    expect(of(views, 'chest').delta).toBeCloseTo(5, 9);
    expect(of(views, 'quadriceps').state).toBe('declined');
  });

  it('the line is the group\'s value as of each training day, and its last point is the row\'s figure', () => {
    const { overview, views } = viewsOf(logs);
    const chest = of(views, 'chest');
    // Four sessions: two against two. Five: the oldest rests. Six: three against three.
    expect(chest.trend.map((point) => point.date)).toEqual([ago(14), ago(7), TODAY]);
    expect(chest.trend[0]!.value).toBeCloseTo(2.5, 9);
    expect(chest.trend[1]!.value).toBeCloseTo(5, 9);
    expect(chest.trend).toEqual(groupLine(overview.trends, 'chest'));
    expect(chest.trend[chest.trend.length - 1]!.value).toBe(chest.delta);
    expect(chest.observations).toBe(3);
  });

  it('draws the line from the baseline of the group\'s first training day (D170)', () => {
    const chest = of(viewsOf(logs).views, 'chest');
    expect(chest.line[0]).toEqual({ date: ago(35), value: 0 });
    expect(chest.line.slice(1)).toEqual(chest.trend);
  });

  it('a group that is new has no figure and no line, however many days it was trained on', () => {
    const calves = of(viewsOf(logs).views, 'calves');
    expect(calves).toMatchObject({ state: 'awaitingBaseline', dataState: 'awaiting-baseline', delta: null, exerciseDays: 2 });
    expect(calves.trend).toEqual([]);
    expect(calves.line).toEqual([]);
    expect(calves.lastTrainedAt).toBe(TODAY);
  });

  it('a group not trained for more than 21 days has no figure and no line, and still says when it was', () => {
    const core = of(viewsOf(logs).views, 'core');
    expect(core).toMatchObject({ state: 'noData', dataState: 'no-history', delta: null, lastTrainedAt: ago(40), idleDays: 40, fade: 1 });
    expect(core.line).toEqual([]);
  });

  it('a group nobody trained has no history and no fabricated points', () => {
    const forearms = of(viewsOf(logs).views, 'forearms');
    expect(forearms).toMatchObject({
      state: 'noData',
      dataState: 'no-history',
      delta: null,
      lastTrainedAt: null,
      idleDays: null,
      latestExerciseLabel: null,
      observations: 0,
    });
    expect(forearms.latestExerciseIds).toEqual([]);
  });

  it('classifies all four data states', () => {
    const { views } = viewsOf([
      // Exactly four sessions: one observation, the first trend.
      ...weekly('ex_chest_fly', [100, 100, 104, 104]),
      ...weekly('ex_leg_extension', trending(3)),
      ...weekly('ex_calf_raise', [60]),
    ]);
    expect(of(views, 'chest').dataState).toBe('single-observation');
    expect(of(views, 'chest').line).toEqual([
      { date: ago(21), value: 0 },
      { date: TODAY, value: of(views, 'chest').delta },
    ]);
    expect(of(views, 'quadriceps').dataState).toBe('measured');
    expect(of(views, 'calves').dataState).toBe('awaiting-baseline');
    expect(of(views, 'back').dataState).toBe('no-history');
  });

  it('is deterministic: the same sets produce the same views, run after run', () => {
    expect(viewsOf(logs).views).toEqual(viewsOf([...logs].reverse()).views);
  });

  it('gaps stay gaps: only training days appear, ascending, nothing between them', () => {
    const { views } = viewsOf([
      ...weekly('ex_chest_fly', [100, 100, 100, 100], 60),
      { date: ago(20), exerciseId: 'ex_chest_fly', sets: [[8, 104]] },
      { date: ago(2), exerciseId: 'ex_chest_fly', sets: [[8, 104]] },
    ]);
    const dates = of(views, 'chest').trend.map((point) => point.date);
    expect(dates).toEqual([ago(60), ago(20), ago(2)]);
    expect([...dates].sort()).toEqual(dates);
  });

  it('names the latest exercise only when the latest day had exactly one belonging to the group', () => {
    const one = viewsOf([...weekly('ex_chest_fly', [100, 100]), ...weekly('ex_pec_deck', [50, 50], 3)]);
    expect(of(one.views, 'chest')).toMatchObject({ latestExerciseLabel: 'Cable Fly', latestExerciseIds: ['ex_chest_fly'] });
    const two = viewsOf([...weekly('ex_chest_fly', [100, 100]), ...weekly('ex_pec_deck', [50, 50])]);
    expect(of(two.views, 'chest').latestExerciseLabel).toBeNull();
    expect(of(two.views, 'chest').latestExerciseIds).toEqual(['ex_chest_fly', 'ex_pec_deck']);
  });

  it('counts an exercise for a group only from a fifth of it (K2)', () => {
    // Bench press: chest 70, triceps 20, shoulders 10.
    const { views } = viewsOf(weekly('ex_bench_press', trending(5)));
    expect(of(views, 'chest').state).toBe('improved');
    expect(of(views, 'triceps').state).toBe('improved');
    expect(of(views, 'shoulders')).toMatchObject({ state: 'noData', lastTrainedAt: null });
  });

  it('a row never contradicts itself when an exercise\'s distribution changes: it belongs where its latest session says', () => {
    const id = 'ex_own';
    const { views } = viewsOf([
      ...weekly(id, [100, 100, 100], 21, own('back', 'biceps')),
      ...weekly(id, [105, 105, 105], 0, own('biceps')),
    ]);
    const biceps = of(views, 'biceps');
    expect(biceps.state).toBe('improved');
    expect(biceps.trend[biceps.trend.length - 1]!.value).toBe(biceps.delta);
    expect(biceps.exerciseDays).toBe(6);
    // The back has no exercise any more: not a figure of a group the exercise left.
    expect(of(views, 'back')).toMatchObject({ state: 'noData', delta: null, lastTrainedAt: null });
  });

  it('caps the compact trend at the most recent points and keeps the full count', () => {
    const weights = Array.from({ length: 20 }, (_, index) => 100 + index);
    const chest = of(viewsOf(weekly('ex_chest_fly', weights)).views, 'chest');
    expect(chest.observations).toBe(17);
    expect(chest.trend).toHaveLength(SPARKLINE_POINTS);
    expect(chest.trend[chest.trend.length - 1]!.date).toBe(TODAY);
    // A long line shows its most recent points, and no longer its baseline.
    expect(chest.line).toHaveLength(SPARKLINE_POINTS);
    expect(chest.line[0]!.value).not.toBe(0);
    expect(chest.line[chest.line.length - 1]!.value).toBe(chest.delta);
  });

  it('does not mutate the overview it reads', () => {
    const overview = overviewFrom(logs);
    const before = JSON.stringify([overview.days, overview.trends, overview.status]);
    toMuscleAnalytics(overview);
    expect(JSON.stringify([overview.days, overview.trends, overview.status])).toBe(before);
  });
});

describe('the range chooses the part of the line that is shown, and nothing else (K3)', () => {
  const logs = weekly('ex_chest_fly', [100, 100, 100, 100, 102, 104, 106, 108, 110, 112]);

  it('figure and state are the same whatever range is asked for', () => {
    const all = of(viewsOf(logs).views, 'chest');
    for (const from of [ago(6), ago(29), ago(89), null]) {
      const view = of(viewsOf(logs, from).views, 'chest');
      expect(view.delta).toBe(all.delta);
      expect(view.state).toBe(all.state);
      expect(view.observations).toBe(all.observations);
    }
  });

  it('shows the points of the range, and one before them where the line comes from', () => {
    const view = of(viewsOf(logs, ago(15)).views, 'chest');
    expect(view.trend.map((point) => point.date)).toEqual([ago(14), ago(7), TODAY]);
    expect(view.line.map((point) => point.date)).toEqual([ago(21), ago(14), ago(7), TODAY]);
  });

  it('a range that holds the whole line begins on its baseline', () => {
    const view = of(viewsOf(logs, ago(89)).views, 'chest');
    expect(view.line[0]).toEqual({ date: ago(63), value: 0 });
  });

  it('a range the group was not trained in shows no line, and the figure stands', () => {
    const idle = weekly('ex_chest_fly', [100, 100, 100, 105, 105, 105], 12);
    const view = of(viewsOf(idle, ago(6)).views, 'chest');
    expect(view.state).toBe('improved');
    expect(view.delta).toBeCloseTo(5, 9);
    expect(view.trend).toEqual([]);
    expect(view.line).toEqual([]);
  });
});

describe('fromBaseline and windowOf', () => {
  const points = [
    { date: '2026-11-10', value: 2 },
    { date: '2026-11-17', value: 4 },
    { date: '2026-11-24', value: 3 },
  ];

  it('adds the baseline only before the first point, and to nothing', () => {
    expect(fromBaseline(points, '2026-11-03')).toEqual([{ date: '2026-11-03', value: 0 }, ...points]);
    expect(fromBaseline(points, '2026-11-10')).toEqual(points);
    expect(fromBaseline(points, null)).toEqual(points);
    expect(fromBaseline([], '2026-11-03')).toEqual([]);
  });

  it('keeps the points from a day on and the one before them', () => {
    expect(windowOf(points, '2026-11-17')).toEqual(points);
    expect(windowOf(points, '2026-11-18')).toEqual(points.slice(1));
    expect(windowOf(points, '2026-11-01')).toEqual(points);
    expect(windowOf(points, '2026-11-25')).toEqual([]);
    expect(windowOf(points, null)).toEqual(points);
  });
});
