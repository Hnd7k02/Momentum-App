import type { MuscleAnalyticsView } from '../gym/muscleAnalytics';

/** The three orders of «Alle Muskelgruppen» (mockup 08). */
export const MUSCLE_ORDERS = ['trend', 'name', 'recent'] as const;
export type MuscleOrder = (typeof MUSCLE_ORDERS)[number];

/**
 * The ten rows in the order the list shows them (block 2b, mockup 08).
 *
 * It chooses an order and nothing else: every figure and every state is
 * the row's own, from the one rule.
 *
 * - **trend**: the groups that state a figure, the highest first; then the
 *   ones that are overdue, the longest first; then the ones that are «neu»,
 *   then the ones that are not trained.
 * - **name**: by the name the app shows, in the language it shows it in.
 * - **recent**: the group trained last first; one never trained last.
 *
 * Whatever is equal stands in the domain's own order: a sort never
 * shuffles two rows that say the same.
 */
export function orderMuscles(
  views: readonly MuscleAnalyticsView[],
  order: MuscleOrder,
  /** A group's name as shown, and how two names compare in that language. */
  names: { of(view: MuscleAnalyticsView): string; compare(a: string, b: string): number },
): MuscleAnalyticsView[] {
  const rank = (view: MuscleAnalyticsView): number => {
    if (view.sixPackDone) return -1;
    if (view.delta !== null) return 0;
    return view.state === 'overdue' ? 1 : view.state === 'new' ? 2 : 3;
  };
  const waiting = (view: MuscleAnalyticsView): number => (view.state === 'overdue' ? view.idleDays ?? 0 : 0);
  const rows = views.map((view, at) => ({ view, at }));
  if (order === 'trend') {
    rows.sort(
      (a, b) =>
        rank(a.view) - rank(b.view) ||
        (b.view.delta ?? 0) - (a.view.delta ?? 0) ||
        waiting(b.view) - waiting(a.view) ||
        a.at - b.at,
    );
  } else if (order === 'name') {
    rows.sort((a, b) => names.compare(names.of(a.view), names.of(b.view)) || a.at - b.at);
  } else {
    rows.sort((a, b) => {
      const left = a.view.lastTrainedAt;
      const right = b.view.lastTrainedAt;
      if (left === right) return a.at - b.at;
      if (left === null) return 1;
      if (right === null) return -1;
      return left < right ? 1 : -1;
    });
  }
  return rows.map((row) => row.view);
}
