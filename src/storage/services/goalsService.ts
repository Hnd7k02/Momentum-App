import { nowIso, today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { checks } from '../../core/backup/v5';
import type { SettingsRecord } from '../../core/model';
import { validBody, type BodyProfile } from '../../core/model/body';
import { targetsSince } from '../../core/food/days';
import type { Goals } from '../../core/model/v5';
import { runTransaction, toPromise } from '../db';
import { settingsRepository } from '../repositories/settings';
import { weightEntriesRepository } from '../repositories/weight';

/**
 * What a target is worked out from: the user's answers, his weight in force
 * today with its day, and the weight on the day the targets of `day` began.
 */
export async function loadOwnData(day?: DateKey) {
  const [settings, weight, goals] = await Promise.all([
    settingsRepository.get(),
    weightEntriesRepository.latestOnOrBefore(today()),
    day ? runTransaction(['foodGoals'], 'readonly', (tx) => toPromise<Goals[]>(tx.objectStore('foodGoals').getAll())) : [],
  ]);
  const since = day && targetsSince(goals, day);
  const then = since ? await weightEntriesRepository.latestOnOrBefore(since) : undefined;
  return { body: settings?.body, weight: weight ? { date: weight.date, kg: weight.kg } : null, then: then?.kg ?? null };
}
export type OwnData = Awaited<ReturnType<typeof loadOwnData>>;

/** The targets in force on a day; none before the first ones were set. */
export async function targetsOn(day: DateKey): Promise<Goals['targets'] | undefined> {
  const found = await runTransaction(['foodGoals'], 'readonly', (tx) =>
    toPromise(tx.objectStore('foodGoals').openCursor(IDBKeyRange.upperBound(day), 'prev')),
  );
  return (found?.value as Goals | undefined)?.targets;
}

interface Stand {
  goal: Goals | undefined;
  /** Present only where the answers are written too. */
  body?: BodyProfile | undefined;
}

/**
 * Stores the targets of a day and, where they come from a suggestion, the
 * answers behind them, in one transaction. What it returns puts back what
 * stood there: the day's own row, or none.
 */
export async function setGoals(goal: Goals, body?: BodyProfile): Promise<() => Promise<void>> {
  if (!checks.foodGoals({ ...goal }) || (body && !validBody(body))) throw new Error('Invalid goal');
  const before = await exchange(goal.id, { goal, ...(body && { body }) });
  return async () => {
    await exchange(goal.id, before, goal);
  };
}

/** Puts one stand in the place of another and returns the one before; `expected` guards an undo. */
function exchange(day: DateKey, next: Stand, expected?: Goals): Promise<Stand> {
  return runTransaction(['foodGoals', 'settings'], 'readwrite', async (tx) => {
    const goals = tx.objectStore('foodGoals');
    const settings = tx.objectStore('settings');
    const before: Stand = { goal: await toPromise<Goals | undefined>(goals.get(day)) };
    if (expected && JSON.stringify(before.goal) !== JSON.stringify(expected)) throw new Error('Goal changed since');
    if (next.goal) goals.put(next.goal);
    else goals.delete(day);
    if ('body' in next) {
      const record = await toPromise<SettingsRecord | undefined>(settings.get('settings'));
      if (!record) throw new Error('Missing settings');
      const { body, ...rest } = record;
      before.body = body;
      settings.put({ ...rest, ...(next.body && { body: next.body }), updatedAt: nowIso() });
    }
    return before;
  });
}
