import { nowIso, today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { addDays } from '../../core/dates';
import { createId } from '../../core/ids';
import {
  chosenBegin,
  pauseEndFor,
  pauseFromFor,
  runningPause,
  stampDay,
  type PauseBegin,
} from '../../core/pause';
import type { PausePeriodRecord } from '../../core/model';
import { pausePeriodsRepository } from '../repositories';

/**
 * The pause, as a switch (K10, O10, D240).
 *
 * Every rule lives in `core/pause`; this file is the thin layer that reads
 * and writes them. **What is stored is the pause itself** — one row with
 * its first day and, once it is over, its last. What it means for the
 * streak and for a muscle's fading is read from the rows on every load and
 * stored nowhere.
 *
 * - **On** opens a pause without an end: from today, or — chosen on the
 *   day it is switched on — from the Monday of last week (O10a). It has no
 *   upper limit (O10b); Home says since when it runs.
 * - **Off** ends it with yesterday: today counts again. A pause switched
 *   on and off on the same day, from today, leaves nothing behind.
 * - **On again on the day it was switched off** takes the same pause up
 *   where it ended, rather than opening a second one beside it.
 *
 * A workout logged inside a pause is stored and counts like any other, and
 * ends nothing.
 */

export type PauseSwitchProblem = 'alreadyRunning' | 'notRunning' | 'beginSettled';

export class PauseError extends Error {
  constructor(readonly problem: PauseSwitchProblem) {
    super(`Pause rejected: ${problem}`);
    this.name = 'PauseError';
  }
}

/** What the switch shows. */
export interface PauseSwitch {
  /** The pause that covers today, or `null`: the switch is off. */
  running: PausePeriodRecord | null;
  /**
   * The beginning it was switched on with — only on the day it was
   * switched on, the one day the choice can still be changed. `null` later.
   */
  begin: PauseBegin | null;
}

export async function loadPauseSwitch(reference: DateKey = today()): Promise<PauseSwitch> {
  const running = runningPause(await pausePeriodsRepository.getAll(), reference);
  return { running, begin: running ? chosenBegin(running, reference) : null };
}

/** Switches the pause on. A pause that runs already is left as it is. */
export async function switchPauseOn(
  begin: PauseBegin = 'today',
  reference: DateKey = today(),
): Promise<PausePeriodRecord> {
  const all = await pausePeriodsRepository.getAll();
  if (runningPause(all, reference)) throw new PauseError('alreadyRunning');

  const stamp = nowIso();
  // Switched off today, and on again: the same pause, taken up where it ended.
  const yesterday = addDays(reference, -1);
  const ended = all.find((pause) => pause.to === yesterday && stampDay(pause.updatedAt) === reference);
  if (ended) {
    const reopened: PausePeriodRecord = { ...ended, to: null, updatedAt: stamp };
    await pausePeriodsRepository.put(reopened);
    return reopened;
  }

  const record: PausePeriodRecord = {
    id: createId('pause'),
    from: pauseFromFor(begin, all, reference),
    to: null,
    reason: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  await pausePeriodsRepository.put(record);
  return record;
}

/**
 * Changes where the running pause begins — today, or with last week. Only
 * on the day it was switched on: after that the days it covers are lived.
 */
export async function setPauseBegin(begin: PauseBegin, reference: DateKey = today()): Promise<PausePeriodRecord> {
  const all = await pausePeriodsRepository.getAll();
  const running = runningPause(all, reference);
  if (!running) throw new PauseError('notRunning');
  if (chosenBegin(running, reference) === null) throw new PauseError('beginSettled');
  const from = pauseFromFor(begin, all, reference, running.id);
  if (from === running.from) return running;
  const record: PausePeriodRecord = { ...running, from, updatedAt: nowIso() };
  await pausePeriodsRepository.put(record);
  return record;
}

/**
 * Switches the pause off: it ends with yesterday, and one that began today
 * is taken away whole. Nothing happens where none runs.
 */
export async function switchPauseOff(reference: DateKey = today()): Promise<void> {
  const running = runningPause(await pausePeriodsRepository.getAll(), reference);
  if (!running) return;
  const end = pauseEndFor(running, reference);
  if (end === null) {
    await pausePeriodsRepository.remove(running.id);
    return;
  }
  await pausePeriodsRepository.put({ ...running, to: end, updatedAt: nowIso() });
}
