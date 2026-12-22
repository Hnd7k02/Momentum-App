import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';

/** How many groups Home's card shows (contract §8). */
export const HOME_ROWS = 4;

/**
 * The groups Home's card shows (contract §8), at most four, so that it
 * answers its three questions: what got better, what fell back, what is
 * overdue. **The strongest rise, the strongest fall and the group that has
 * waited longest always have a row**, where there is one; the places left
 * go to the largest changes, and to further overdue groups only where no
 * figure is left. They stand by the size of the change, the overdue ones
 * last; of two equal ones the first in the domain's order comes first.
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
  const all = [...figures, ...overdue];
  // A set: who has a place already does not take a second one.
  const wanted = new Set([
    figures.find((view) => view.state === 'rising' && !view.sixPackDone),
    figures.find((view) => view.state === 'falling'),
    overdue[0],
    ...all,
  ]);
  const chosen = [...wanted].filter((view) => view !== undefined).slice(0, count);
  return all.filter((view) => chosen.includes(view));
}
