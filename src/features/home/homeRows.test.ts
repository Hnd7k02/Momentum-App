import { describe, expect, it } from 'vitest';
import type { MuscleGroup } from '../../core/model';
import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';
import { homeRows } from './homeRows';

/** A row with the one field the choice reads; the rest is the row's own. */
const row = (id: MuscleGroup, delta: number | null) => ({ id, delta }) as MuscleAnalyticsView;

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

  it('keeps the domain\'s order between two equal changes', () => {
    const views = [row('triceps', -0.02), row('quadriceps', 0.02), row('forearms', 0.02)];
    expect(homeRows(views).map((view) => view.id)).toEqual(['triceps', 'quadriceps', 'forearms']);
  });
});
