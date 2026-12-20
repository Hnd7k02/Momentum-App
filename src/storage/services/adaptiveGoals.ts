import { today } from '../../core/clock';
import { addDays, startOfWeek, type DateKey } from '../../core/dates';
import { adaptiveLab, assess, type Proposal } from '../../core/food/adaptive';
import { weeklySummary } from '../../core/food/weekly';
import { validReview, type AdaptivePlan, type Review } from '../../core/model/reviews';
import type { Goals, Entry } from '../../core/model/v5';
import type { WeightEntryRecord } from '../../core/model';
import { checks } from '../../core/backup/v5';
import { runTransaction, toPromise } from '../db';

const stores = ['foodGoals', 'foodEntries', 'weightEntries', 'reviews'] as const;
export async function configureAdaptive(
  input: {
    cm: number;
    pace: AdaptivePlan['pace'];
    age: number;
    eligible: boolean;
  } | null,
) {
  return runTransaction(['reviews'], 'readwrite', async (tx) => {
    const reviews = tx.objectStore('reviews');
    if (!input) {
      reviews.delete('adaptive');
      return;
    }
    const { cm, pace, eligible, age } = input;
    const prev = await toPromise<AdaptivePlan | undefined>(reviews.get('adaptive'));
    const plan: AdaptivePlan = {
      id: 'adaptive',
      kind: 'adaptive',
      version: 1,
      checked: today(),
      pace,
      cm,
      kept: prev?.kept ?? null,
    };
    if (!eligible || !Number.isInteger(age) || age < 18 || age > 64 || !validReview(plan))
      throw Error('Ineligible');
    reviews.put({ id: 'weekly', kind: 'weekly' });
    reviews.put(plan);
  });
}

// Resolve the proposal and its evidence under the same transaction that
// accepts it. Two open tabs can never apply the same suggestion twice.
async function read(tx: IDBTransaction, day: DateKey) {
  const monday = startOfWeek(day);
  const range = IDBKeyRange.bound(addDays(monday, -28), addDays(monday, -1));
  const [notes, goals, weights, food] = await Promise.all([
    toPromise<Review[]>(tx.objectStore('reviews').getAll()),
    toPromise<Goals[]>(tx.objectStore('foodGoals').getAll(IDBKeyRange.upperBound(day))),
    toPromise<WeightEntryRecord[]>(tx.objectStore('weightEntries').index('by_date').getAll(range)),
    toPromise<Entry[]>(tx.objectStore('foodEntries').index('by_date').getAll(range)),
  ]);
  const plan = notes.find((n): n is AdaptivePlan => n.kind === 'adaptive');
  if (!plan || !validReview(plan) || !notes.some((n) => n.kind === 'weekly')) return null;
  const goal = goals[goals.length - 1];
  const history = weeklySummary(day, goal?.id, food, weights, notes);
  // The lab must not turn an imported personal history into a recommendation.
  const outsideExample =
    adaptiveLab &&
    (weights.some((w) => w.id !== 'lab-' + w.date) ||
      food.some((e) => e.id !== 'lab-' + e.date || e.food.id !== 'lab'));
  const result = outsideExample ? { kind: 'eligibility' as const } : assess(day, plan, goal, history);
  return { plan, day, history, result };
}

export function reviewGoals(day: DateKey) {
  return runTransaction([...stores], 'readonly', (tx) => read(tx, day));
}
export type ReviewState = NonNullable<Awaited<ReturnType<typeof reviewGoals>>>;

export function decideGoals(shown: ReviewState, action: 'keep' | 'apply' | 'adjustCarbs') {
  return runTransaction([...stores], 'readwrite', async (tx) => {
    const day = today();
    const state = await read(tx, day);
    if (!state || state.result.kind !== 'change' || JSON.stringify(shown) !== JSON.stringify(state))
      throw Error('Review is out of date');
    if (action === 'keep') {
      tx.objectStore('reviews').put({ ...state.plan, kept: startOfWeek(day) });
      return;
    }
    const change: Proposal = state.result;
    if ((change.carbs !== null) !== (action === 'adjustCarbs')) throw Error('Confirm macro change');
    const next: Goals = {
      ...change.from,
      id: day,
      targets: {
        ...change.from.targets,
        kcal: change.kcal,
        ...(change.carbs !== null ? { carbs: change.carbs } : {}),
      },
    };
    if (change.from.id >= day || !checks.foodGoals(next)) throw Error('Invalid target');
    tx.objectStore('foodGoals').add(next);
    return next;
  });
}

export function undoGoals(applied: Goals) {
  return runTransaction(['foodGoals'], 'readwrite', async (tx) => {
    const goals = tx.objectStore('foodGoals');
    const current = await toPromise<Goals | undefined>(goals.get(applied.id));
    if (today() !== applied.id || JSON.stringify(current) !== JSON.stringify(applied))
      throw Error('Goal changed since review');
    goals.delete(applied.id);
  });
}
