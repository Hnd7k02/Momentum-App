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
 * - **A plan never started comes before the others** — but only where
 *   another has been started: on a new device nothing says which of three
 *   plans is the first. Of several it is the one made next after the plan
 *   done last, and round again: whoever begins with Pull goes on with Beine.
 * - Otherwise it is the one started longest ago.
 * - **A plan the user goes round without is let go**: one never started, or
 *   tried once, once another was started twice since. A new device begins
 *   with three plans nobody chose, and whoever alternates two of his own is
 *   not to read «Push» for three weeks. One started twice belongs to the
 *   round, and legs once a week are waited for.
 * - **A turn needs two**: of fewer than two candidates nothing is said, and
 *   the list keeps its order.
 *
 * Read from the plans and the sessions each time it is asked; nothing of it
 * is stored.
 */

/** How long a plan counts as in use: as long as a muscle counts as trained. */
export const PLAN_IN_USE_DAYS = 21;

/** A workout, as the plan it was started from knows it. */
export interface PlanWorkout extends WorkoutPlace {
  planId: string;
}

export function duePlanId(
  plans: readonly Pick<TrainingPlanRecord, 'id' | 'createdAt' | 'exercises'>[],
  workouts: readonly PlanWorkout[],
  today: DateKey,
): string | null {
  const startable = plans.filter((plan) => plan.exercises.length > 0).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const done = workouts.filter(({ planId }) => startable.some(({ id }) => id === planId)).sort(compareWorkouts);
  const latest = done[done.length - 1];
  if (!latest) return null;

  /** Another plan was started twice since. */
  const wentRound = (since: string) => {
    const ids = done.filter(({ createdAt }) => createdAt > since).map(({ planId }) => planId);
    return new Set(ids).size < ids.length;
  };
  const candidates = startable
    .map(({ id, createdAt }) => {
      const starts = done.filter(({ planId }) => planId === id);
      return { id, createdAt, starts: starts.length, last: starts[starts.length - 1] };
    })
    .filter(
      ({ createdAt, starts, last }) =>
        diffInDays(last?.date ?? toDateKey(new Date(createdAt)), today) <= PLAN_IN_USE_DAYS &&
        (starts > 1 || !wentRound(last?.createdAt ?? createdAt)),
    );
  if (candidates.length < 2) return null;

  const waiting = candidates.filter(({ starts }) => starts === 0);
  const before = startable.find(({ id }) => id === latest.planId)!.createdAt;
  const next = waiting.find(({ createdAt }) => createdAt > before) ?? waiting[0];
  return (next ?? candidates.reduce((longest, plan) => (compareWorkouts(plan.last!, longest.last!) < 0 ? plan : longest))).id;
}
