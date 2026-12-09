import { sessionWritable, snapshotOn } from '../../core/config/closure';
import type { DateKey } from '../../core/dates';
import { configSnapshotsRepository } from '../repositories';

/**
 * The one write rule, asked of storage (D133): a workout, a set or a
 * weight entry reaches today and as many days back as the day's own
 * snapshot allows, and nothing older, nothing ahead, and no day before the
 * app was set up. The rule itself is `core/config/closure.ts`; no screen
 * and no other service re-implements it.
 */

/** Thrown when a write targets a day the user may no longer change. */
export class EditWindowError extends Error {
  constructor(
    readonly date: DateKey,
    readonly state: 'closed' | 'future',
  ) {
    super(`Day ${date} is ${state} and cannot be edited`);
    this.name = 'EditWindowError';
  }
}

/** Whether a workout, a set or a weight entry may be written for `date`. */
export async function sessionWritableOn(date: DateKey, reference: DateKey): Promise<boolean> {
  const snapshots = await configSnapshotsRepository.list();
  return sessionWritable(date, reference, snapshotOn(snapshots, date));
}

/** Refuses a write the rule does not allow. */
export async function assertSessionWritable(date: DateKey, reference: DateKey): Promise<void> {
  if (!(await sessionWritableOn(date, reference))) {
    throw new EditWindowError(date, date > reference ? 'future' : 'closed');
  }
}
