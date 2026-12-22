import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';

/** How many groups Home's card shows (contract §8). */
export const HOME_ROWS = 4;

/**
 * The groups Home's card shows (WP4 block 1a, contract §8), at most four:
 * the ones that changed most, rising or falling, by the size of the change.
 * **Is a group overdue, the last row is the one that has waited longest** —
 * red on the body has its reason in the card — and further ones only where
 * there are no more figures. Of two equal ones the first in the domain's
 * order comes first.
 *
 * It decides no state and rounds nothing: the figure and its state are the
 * row's own (`muscleState.ts`), and this only chooses among the rows.
 */
export function homeRows(views: readonly MuscleAnalyticsView[], count: number = HOME_ROWS): MuscleAnalyticsView[] {
  // A sort keeps the order of equal ones.
  const figures = views
    .filter((view) => view.sixPackDone || view.delta !== null)
    .sort((a, b) => Number(!!b.sixPackDone) - Number(!!a.sixPackDone) || Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0));
  const overdue = views
    .filter((view) => view.state === 'overdue')
    .sort((a, b) => (b.idleDays ?? 0) - (a.idleDays ?? 0));
  return [...figures.slice(0, overdue.length > 0 ? count - 1 : count), ...overdue].slice(0, count);
}
