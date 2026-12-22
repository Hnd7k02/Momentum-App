import type { Attempt, V5Data } from '../../core/model/v5';
import type { GymSessionRecord, GymSetRecord } from '../../core/model';
import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { bodyweightOn } from '../../core/gym/load';
import { qualifies, singles } from '../../core/gym/singles';
import { checks } from '../../core/backup/v5';
import { createRepository } from '../repositories/base';
import { gymSetsRepository, gymSessionsRepository } from '../repositories/gym';
import { weightEntriesRepository } from '../repositories/weight';
import { runTransaction, toPromise } from '../db';
export const attempts = createRepository<Attempt>('prAttempts');
export const pins = createRepository<V5Data['prPin'][number]>('prPin');
export async function loadSingles() {
  const [sets, manual, sessions, pin, weights] = await Promise.all([
    gymSetsRepository.getAll(),
    attempts.getAll(),
    gymSessionsRepository.getAll(),
    pins.get('pin'),
    weightEntriesRepository.getAll(),
  ]);
  // Reuse the sets already loaded for the PRs. Several reps are context for
  // the user only, never a second source of records.
  const latest = new Map<string, GymSetRecord>();
  const heaviest = new Map<string, GymSetRecord>();
  for (const set of sets) {
    if (set.warmUp || set.reps < 1 || set.weightGrams <= 0 || (set.loadType ?? 'external') !== 'external')
      continue;
    const old = latest.get(set.exerciseId);
    if (!old || old.date < set.date || (old.date === set.date && old.createdAt < set.createdAt))
      latest.set(set.exerciseId, set);
    const top = heaviest.get(set.exerciseId);
    if (!top || top.weightGrams < set.weightGrams || (top.weightGrams === set.weightGrams && top.reps < set.reps))
      heaviest.set(set.exerciseId, set);
  }
  const recent = [...latest.values()]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map((set) => set.exerciseId);
  const points = weights.map((entry) => ({ date: entry.date, grams: Math.round(entry.kg * 1000) }));
  return {
    rows: singles(sets, manual, sessions, pin?.exerciseId),
    pin: pin?.exerciseId,
    latest,
    heaviest,
    recent,
    /** The bodyweight in force on a day, in grams; `null` before the first weighing. */
    bodyOn: (date: DateKey) => bodyweightOn(points, date),
  };
}
export async function saveAttempt(a: Attempt) {
  if (!checks.prAttempts({ ...a }) || a.date > today()) throw Error();
  await attempts.put(a);
}
type Event = { set: GymSetRecord; previous: number };
const listeners = new Set<(e: Event) => void>();
export function subscribeSingles(listener: (e: Event) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
// Only brand new sets reach this path. Compare and write in the same
// transaction so another tab can't cause two reports of the same record.
// The session is stored with the set where it changes with it or begins with it.
export async function insertSet(set: GymSetRecord, session?: GymSessionRecord) {
  const previous = await runTransaction(['gymSets', 'gymSessions', 'prAttempts'], 'readwrite', async (tx) => {
    const store = tx.objectStore('gymSets');
    if (session) tx.objectStore('gymSessions').put(session);
    if (!qualifies(set) || set.date !== today()) {
      store.put(set);
      return null;
    }
    const [sets, manual] = await Promise.all([
      toPromise<GymSetRecord[]>(store.index('by_exercise').getAll(set.exerciseId)),
      toPromise<Attempt[]>(tx.objectStore('prAttempts').index('by_exercise').getAll(set.exerciseId)),
    ]);
    store.add(set);
    return [...sets.filter(qualifies), ...manual.filter((a) => a.success)].reduce(
      (best, a) => Math.max(best, a.weightGrams),
      0,
    );
  });
  if (previous !== null && set.weightGrams > previous) listeners.forEach((cb) => cb({ set, previous }));
  return set;
}
