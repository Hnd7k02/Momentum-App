import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';

/** How many groups Home's card shows (contract §8). */
export const HOME_ROWS = 4;

/**
 * The groups Home's card shows (WP4 block 1a, contract §8): the ones that
 * changed most, rising or falling, by the size of the change — at most
 * four, and only groups whose row prints a figure. Of two equal changes the
 * first in the domain's order comes first.
 *
 * It decides no state and rounds nothing: the figure and its state are the
 * row's own (`muscleState.ts`), and this only chooses among the rows the
 * rule has already given a figure, as `strongestOf` chooses the group that
 * rose most.
 */
export function homeRows(views: readonly MuscleAnalyticsView[], count: number = HOME_ROWS): MuscleAnalyticsView[] {
  return views
    .map((view, order) => ({ view, order }))
    .filter((entry) => entry.view.sixPackDone || entry.view.delta !== null)
    .sort((a, b) => Number(!!b.view.sixPackDone) - Number(!!a.view.sixPackDone) || Math.abs(b.view.delta ?? 0) - Math.abs(a.view.delta ?? 0) || a.order - b.order)
    .slice(0, count)
    .map((entry) => entry.view);
}
