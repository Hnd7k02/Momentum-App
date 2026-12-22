import { diffInDays, toDateKey, type DateKey } from '../dates';
import type { TrainingPlanRecord } from '../model';
import { compareWorkouts, type WorkoutPlace } from './workoutOrder';

/**
 * The plan whose turn it is («Als Nächstes dran», beside D239).
 *
 * Whoever trains a split goes round it, so what comes next is the plan left
 * longest, not the one done last. Only what is in use can have its turn: the
 * plans started within the last three weeks, and the ones made within them
 * that were never started.
 *
 * - **A plan never started comes before the others**, the one made first of
 *   them — but only where another has been started. On a new device nothing
 *   says which of three plans is the first.
 * - Otherwise it is the one started longest ago.
 * - **A turn needs two**: of fewer than two candidates nothing is said, and
 *   the list keeps its order.
 *
 * Read from the plans and the sessions each time it is asked; nothing of it
 * is stored.
 */

/** How long a plan counts as in use: as long as a muscle counts as trained. */
export const PLAN_IN_USE_DAYS = 21;

export function duePlanId(
  plans: readonly Pick<TrainingPlanRecord, 'id' | 'createdAt' | 'exercises'>[],
  /** The workout each plan was last started as (`planLastWorkouts`). */
  last: ReadonlyMap<string, WorkoutPlace>,
  today: DateKey,
): string | null {
  const inUse = (since: DateKey) => diffInDays(since, today) <= PLAN_IN_USE_DAYS;
  const startable = plans.filter((plan) => plan.exercises.length > 0);
  const started = startable.flatMap((plan) => {
    const workout = last.get(plan.id);
    return workout ? [{ id: plan.id, workout }] : [];
  });
  const fresh = startable.filter((plan) => !last.has(plan.id) && inUse(toDateKey(new Date(plan.createdAt))));
  const round = started.filter(({ workout }) => inUse(workout.date));
  if (started.length === 0 || fresh.length + round.length < 2) return null;
  if (fresh.length > 0) return fresh.reduce((first, plan) => (plan.createdAt < first.createdAt ? plan : first)).id;
  return round.reduce((longest, plan) => (compareWorkouts(plan.workout, longest.workout) < 0 ? plan : longest)).id;
}
