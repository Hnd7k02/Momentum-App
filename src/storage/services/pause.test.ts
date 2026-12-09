import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { PAUSE } from '../../core/config/constants';
import { addDays } from '../../core/dates';
import { closeDatabase, deleteDatabase } from '../db';
import { pausePeriodsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';
import { loadGymHistory } from './gymService';
import { createPause, deletePause, endPauseEarly, loadPauses, PauseError, updatePause } from './pauseService';

/**
 * Declaring, moving and ending a pause (D116), through the service.
 *
 * A pause is a stored stretch of days with rules of its own: it begins today
 * or later, has both dates, lasts 28 days at most, overlaps no other, and a
 * pause that has begun may only be ended early. What reads a pause comes
 * with the new core (K3, K4, block 2a); until then it changes nothing
 * derived, and that is held here too.
 */

const START = '2026-03-02';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('declaring a pause', () => {
  beforeEach(async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  });

  it('can begin today', async () => {
    freezeAt(START);
    const record = await createPause({ from: START, to: addDays(START, 6) }, START);
    expect(record.from).toBe(START);
    expect((await loadPauses(START)).pausedToday).toBe(true);
  });

  it('can begin in the future, and is not active yet', async () => {
    freezeAt(START);
    await createPause({ from: addDays(START, 10), to: addDays(START, 15) }, START);
    const overview = await loadPauses(START);
    expect(overview.pausedToday).toBe(false);
    expect(overview.upcoming).not.toBeNull();
  });

  it('cannot begin in the past', async () => {
    freezeAt(addDays(START, 10));
    await expect(
      createPause({ from: START, to: addDays(START, 5) }, addDays(START, 10)),
    ).rejects.toBeInstanceOf(PauseError);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(0);
  });

  it('requires an end date in the normal product flow', async () => {
    freezeAt(START);
    await expect(createPause({ from: START, to: null }, START)).rejects.toBeInstanceOf(PauseError);
  });

  it('accepts 28 days and rejects 29', async () => {
    freezeAt(START);
    await createPause({ from: START, to: addDays(START, PAUSE.MAX_DAYS - 1) }, START);
    await expect(
      createPause(
        { from: addDays(START, 40), to: addDays(START, 40 + PAUSE.MAX_DAYS) },
        START,
      ),
    ).rejects.toBeInstanceOf(PauseError);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(1);
  });

  it('rejects an overlapping pause', async () => {
    freezeAt(START);
    await createPause({ from: addDays(START, 5), to: addDays(START, 10) }, START);
    await expect(
      createPause({ from: addDays(START, 8), to: addDays(START, 12) }, START),
    ).rejects.toBeInstanceOf(PauseError);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(1);
  });

  it('lets a future pause be edited and deleted', async () => {
    freezeAt(START);
    const record = await createPause({ from: addDays(START, 10), to: addDays(START, 15) }, START);
    const moved = await updatePause(
      record.id,
      { from: addDays(START, 12), to: addDays(START, 14), reason: 'Ferien' },
      START,
    );
    expect(moved.from).toBe(addDays(START, 12));
    expect(moved.reason).toBe('Ferien');
    await deletePause(record.id, START);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(0);
  });

  it('refuses to move or delete a pause that has begun', async () => {
    freezeAt(START);
    const record = await createPause({ from: START, to: addDays(START, 10) }, START);
    const later = addDays(START, 3);
    freezeAt(later);
    await expect(
      updatePause(record.id, { from: later, to: addDays(later, 2) }, later),
    ).rejects.toBeInstanceOf(PauseError);
    await expect(deletePause(record.id, later)).rejects.toBeInstanceOf(PauseError);
    expect((await pausePeriodsRepository.getAll())[0]!.from).toBe(START);
  });

  it('ends a running pause early, from today and never earlier', async () => {
    freezeAt(START);
    const record = await createPause({ from: START, to: addDays(START, 20) }, START);
    const later = addDays(START, 5);
    freezeAt(later);
    await expect(
      endPauseEarly(record.id, addDays(START, 2), later),
    ).rejects.toBeInstanceOf(PauseError);
    const ended = await endPauseEarly(record.id, later, later);
    expect(ended.to).toBe(later);
  });
});

describe('a pause and what is derived', () => {
  it('blocks no workout and changes nothing the history shows', async () => {
    await setUpDevice(3);
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(START, 2), [['ex_bench_press', 62.5, 8]]);
    const day = addDays(START, 4);
    freezeAt(day);
    const before = await loadGymHistory(START, addDays(START, 10));

    await createPause({ from: day, to: addDays(day, 6) }, day);
    // A day inside the pause takes a workout like any other.
    await logWorkout(addDays(day, 1), [['ex_bench_press', 65, 8]]);
    freezeAt(addDays(day, 2));
    const during = await loadGymHistory(START, addDays(START, 10));
    expect(during.days.filter((entry) => entry.date <= addDays(START, 2))).toEqual(
      before.days.filter((entry) => entry.date <= addDays(START, 2)),
    );
    expect(during.days.some((entry) => entry.date === addDays(day, 1))).toBe(true);
  });
});
