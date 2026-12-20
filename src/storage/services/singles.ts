import type { Attempt, V5Data } from '../../core/model/v5';
import type { GymSetRecord } from '../../core/model';
import { today } from '../../core/clock';
import { qualifies, singles } from '../../core/gym/singles';
import { checks } from '../../core/backup/v5';
import { createRepository } from '../repositories/base';
import { gymSetsRepository, gymSessionsRepository } from '../repositories/gym';
import { runTransaction, toPromise } from '../db';
export const attempts = createRepository<Attempt>('prAttempts');
export const pins = createRepository<V5Data['prPin'][number]>('prPin');
export async function loadSingles() {
  const [sets, manual, sessions, pin] = await Promise.all([
    gymSetsRepository.getAll(),
    attempts.getAll(),
    gymSessionsRepository.getAll(),
    pins.get('pin'),
  ]);
  return { rows: singles(sets, manual, sessions, pin?.exerciseId), pin: pin?.exerciseId };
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
export async function insertSet(set: GymSetRecord) {
  if (!qualifies(set) || set.date !== today()) return gymSetsRepository.put(set);
  const previous = await runTransaction(['gymSets', 'prAttempts'], 'readwrite', async (tx) => {
    const store = tx.objectStore('gymSets');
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
  if (set.weightGrams > previous) listeners.forEach((cb) => cb({ set, previous }));
  return set;
}
