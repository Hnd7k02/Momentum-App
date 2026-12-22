import { describe, expect, it } from 'vitest';
import type { MuscleGroup } from '../../core/model';
import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';
import { homeRows } from './homeRows';

/** A row with the fields the choice reads; the rest is the row's own. */
const row = (id: MuscleGroup, delta: number | null) => ({ id, delta }) as MuscleAnalyticsView;
const overdue = (id: MuscleGroup, idleDays: number) => ({ id, delta: null, state: 'overdue', idleDays }) as MuscleAnalyticsView;

describe('the rows on Home (contract §8)', () => {
  it('shows the groups that changed most, rising or falling, by the size of the change', () => {
    const views = [row('chest', 0.042), row('back', 0.026), row('biceps', -0.031), row('core', 0.004), row('calves', 0.05)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['calves', 'chest', 'biceps', 'back']);
  });

  it('shows only groups whose row prints a figure, and never more than four', () => {
    const views = [row('chest', null), row('back', 0.01), row('shoulders', null)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['back']);
    expect(homeRows([])).toEqual([]);
  });

  it('gives the last row to the group that has waited longest', () => {
    const views = [row('chest', 4), overdue('back', 16), row('biceps', -3), overdue('core', 40), row('calves', 5), row('triceps', 2)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['calves', 'chest', 'biceps', 'core']);
  });

  it('shows further overdue groups only where there are no more figures', () => {
    const views = [overdue('back', 16), row('biceps', -3), overdue('core', 40), overdue('shoulders', 20)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['biceps', 'core', 'shoulders', 'back']);
    const all = [overdue('back', 16), overdue('core', 40), overdue('shoulders', 20), overdue('chest', 18), overdue('calves', 17)];
    expect(homeRows(all).map((view) => view.id)).toEqual(['core', 'shoulders', 'chest', 'calves']);
  });

  it('keeps the domain\'s order between two equal changes', () => {
    const views = [row('triceps', -0.02), row('quadriceps', 0.02), row('forearms', 0.02)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['triceps', 'quadriceps', 'forearms']);
  });
});
