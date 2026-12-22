import { describe, expect, it } from 'vitest';
import type { MuscleGroup } from '../../core/model';
import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';
import { shownTrendOfChange } from '../gym/muscleState';
import { homeRows } from './homeRows';

/** A row with the fields the choice reads, in the state its change has; the rest is the row's own. */
const row = (id: MuscleGroup, delta: number | null) => ({ id, delta, state: shownTrendOfChange(delta) ?? 'new' }) as MuscleAnalyticsView;
const overdue = (id: MuscleGroup, idleDays: number) => ({ id, delta: null, state: 'overdue', idleDays }) as MuscleAnalyticsView;
const ids = (views: MuscleAnalyticsView[]) => homeRows(views).map((view) => view.id);

describe('the rows on Home (contract §8)', () => {
  it('shows the groups that changed most, rising or falling, by the size of the change', () => {
    expect(ids([row('chest', 4.2), row('back', 2.6), row('biceps', -3.1), row('core', 0.4), row('calves', 5)])).toEqual(['calves', 'chest', 'biceps', 'back']);
  });

  it('shows only groups whose row prints a figure, and never more than four', () => {
    expect(ids([row('chest', null), row('back', 1), row('shoulders', null)])).toEqual(['back']);
    expect(homeRows([])).toEqual([]);
  });

  it('always has the strongest fall, however small beside the rises', () => {
    const views = [row('chest', 7), row('back', 6), row('biceps', 5), row('triceps', 4), row('shoulders', -2.4), row('calves', -2.1)];
    expect(ids(views)).toEqual(['chest', 'back', 'biceps', 'shoulders']);
  });

  it('and the strongest rise, however small beside the falls', () => {
    const views = [row('chest', -7), row('back', -6), row('biceps', -5), row('triceps', -4), row('shoulders', 2)];
    expect(ids(views)).toEqual(['chest', 'back', 'biceps', 'shoulders']);
  });

  it('gives a group that holds no place of its own', () => {
    const views = [row('chest', 7), row('back', 6), row('biceps', 5), row('triceps', 4), row('shoulders', -1.9)];
    expect(ids(views)).toEqual(['chest', 'back', 'biceps', 'triceps']);
  });

  it('gives the last row to the group that has waited longest', () => {
    const views = [row('chest', 4), overdue('back', 16), row('biceps', -3), overdue('core', 40), row('calves', 5), row('triceps', 2)];
    expect(ids(views)).toEqual(['calves', 'chest', 'biceps', 'core']);
  });

  it('answers all three questions at once: better, worse, overdue', () => {
    const views = [row('chest', 7.1), row('biceps', 4.5), row('triceps', 3.1), row('shoulders', -2.4), overdue('core', 42), overdue('quadriceps', 22)];
    expect(ids(views)).toEqual(['chest', 'biceps', 'shoulders', 'core']);
  });

  it('shows further overdue groups only where there are no more figures', () => {
    expect(ids([overdue('back', 16), row('biceps', -3), overdue('core', 40), overdue('shoulders', 20)])).toEqual(['biceps', 'core', 'shoulders', 'back']);
    const all = [overdue('back', 16), overdue('core', 40), overdue('shoulders', 20), overdue('chest', 18), overdue('calves', 17)];
    expect(ids(all)).toEqual(['core', 'shoulders', 'chest', 'calves']);
  });

  it('puts the core first on the day of a Sixpack-Workout, beside the three answers', () => {
    const done = { id: 'core', delta: null, state: 'rising', sixPackDone: true } as MuscleAnalyticsView;
    const views = [row('chest', 7), row('back', 6), row('biceps', 5), row('shoulders', -2.4), done, overdue('calves', 20)];
    expect(ids(views)).toEqual(['core', 'chest', 'shoulders', 'calves']);
  });

  it('keeps the domain\'s order between two equal changes', () => {
    expect(ids([row('triceps', -2.5), row('quadriceps', 2.5), row('forearms', 2.5)])).toEqual(['triceps', 'quadriceps', 'forearms']);
  });
});
