import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays, type DateKey } from '../../core/dates';
import { closeDatabase, deleteDatabase } from '../db';
import { pausePeriodsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import { freezeAt, logWorkout, setUpDevice } from './fixtures/device';
import { loadGymOverview } from './gymService';
import { loadWeekStreak } from './trainingWeekService';
import { loadPauseSwitch, PauseError, setPauseBegin, switchPauseOff, switchPauseOn } from './pauseService';

/**
 * The pause as a switch (K10, O10, D240), through the service.
 *
 * On, it runs from today — or from the Monday of last week, chosen on the
 * day it is switched on — with no end and no upper limit. Off, it ends
 * with yesterday. Two things read one: no day of a pause counts towards a
 * muscle fading (K3), and a week with a pause in it neither breaks the
 * streak nor adds to it (K4). Both are derived on the next load; a pause
 * rewrites nothing.
 */

/** A Monday. */
const START = '2026-03-02';

/** A stretch of days as it is stored once a pause is over. */
async function storedPause(from: DateKey, to: DateKey | null): Promise<void> {
  const stamp = `${from}T08:00:00.000Z`;
  await pausePeriodsRepository.put({ id: `pause-${from}`, from, to, reason: null, createdAt: stamp, updatedAt: stamp });
}

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the switch', () => {
  /** The Wednesday of the week after the app was set up. */
  const WEDNESDAY = addDays(START, 9);

  beforeEach(async () => {
    await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
    freezeAt(WEDNESDAY);
  });

  it('is off until it is switched on', async () => {
    expect(await loadPauseSwitch(WEDNESDAY)).toEqual({ running: null, begin: null });
  });

  it('runs from today, without an end', async () => {
    const record = await switchPauseOn('today', WEDNESDAY);
    expect([record.from, record.to]).toEqual([WEDNESDAY, null]);
    const state = await loadPauseSwitch(WEDNESDAY);
    expect(state.running?.id).toBe(record.id);
    expect(state.begin).toBe('today');
  });

  it('runs from the Monday of last week where that is chosen (O10a)', async () => {
    const record = await switchPauseOn('lastWeek', WEDNESDAY);
    expect([record.from, record.to]).toEqual([START, null]);
    expect((await loadPauseSwitch(WEDNESDAY)).begin).toBe('lastWeek');
  });

  it('lets the beginning be changed on the day it was switched on, and on no later day', async () => {
    await switchPauseOn('today', WEDNESDAY);
    expect((await setPauseBegin('lastWeek', WEDNESDAY)).from).toBe(START);
    expect((await setPauseBegin('today', WEDNESDAY)).from).toBe(WEDNESDAY);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(1);

    const thursday = addDays(WEDNESDAY, 1);
    freezeAt(thursday);
    expect((await loadPauseSwitch(thursday)).begin).toBeNull();
    await expect(setPauseBegin('lastWeek', thursday)).rejects.toMatchObject({ problem: 'beginSettled' });
    expect((await pausePeriodsRepository.getAll())[0]?.from).toBe(WEDNESDAY);
  });

  it('has no upper limit (O10b): after a hundred days it still runs', async () => {
    await switchPauseOn('today', WEDNESDAY);
    const later = addDays(WEDNESDAY, 100);
    freezeAt(later);
    expect((await loadPauseSwitch(later)).running?.from).toBe(WEDNESDAY);
  });

  it('ends with yesterday when it is switched off', async () => {
    await switchPauseOn('today', WEDNESDAY);
    const monday = addDays(WEDNESDAY, 5);
    freezeAt(monday);
    await switchPauseOff(monday);
    expect((await pausePeriodsRepository.getAll()).map((pause) => [pause.from, pause.to])).toEqual([[WEDNESDAY, addDays(monday, -1)]]);
    expect((await loadPauseSwitch(monday)).running).toBeNull();
  });

  it('leaves nothing behind when it is switched on and off on one day', async () => {
    await switchPauseOn('today', WEDNESDAY);
    await switchPauseOff(WEDNESDAY);
    expect(await pausePeriodsRepository.getAll()).toEqual([]);
  });

  it('keeps last week as a pause when it is switched on for it and off again', async () => {
    await switchPauseOn('lastWeek', WEDNESDAY);
    await switchPauseOff(WEDNESDAY);
    expect((await pausePeriodsRepository.getAll()).map((pause) => [pause.from, pause.to])).toEqual([[START, addDays(WEDNESDAY, -1)]]);
  });

  it('takes the same pause up again when it is switched on on the day it was switched off', async () => {
    const first = await switchPauseOn('today', WEDNESDAY);
    const friday = addDays(WEDNESDAY, 2);
    freezeAt(friday);
    await switchPauseOff(friday);
    const again = await switchPauseOn('today', friday);
    expect(again.id).toBe(first.id);
    expect([again.from, again.to]).toEqual([WEDNESDAY, null]);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(1);
  });

  it('never opens a second pause beside one that runs', async () => {
    await switchPauseOn('today', WEDNESDAY);
    await expect(switchPauseOn('today', WEDNESDAY)).rejects.toBeInstanceOf(PauseError);
    expect(await pausePeriodsRepository.getAll()).toHaveLength(1);
  });

  it('begins after a pause that ended inside last week: two pauses share no day', async () => {
    await storedPause(addDays(START, -3), addDays(START, 2));
    const record = await switchPauseOn('lastWeek', WEDNESDAY);
    expect(record.from).toBe(addDays(START, 3));
  });

  it('does nothing when it is switched off and none runs', async () => {
    await switchPauseOff(WEDNESDAY);
    expect(await pausePeriodsRepository.getAll()).toEqual([]);
  });
});

describe('a pause and what is derived', () => {
  it('blocks no workout and changes no session that was logged', async () => {
    await setUpDevice(3);
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(START, 2), [['ex_bench_press', 62.5, 8]]);
    const day = addDays(START, 4);
    freezeAt(day);
    const reference = addDays(START, 10);
    const before = await loadGymOverview(reference);

    await switchPauseOn('today', day);
    // A day inside the pause takes a workout like any other.
    await logWorkout(addDays(day, 1), [['ex_bench_press', 65, 8]]);
    freezeAt(addDays(day, 2));
    const during = await loadGymOverview(reference);
    expect(during.days.filter((entry) => entry.date <= addDays(START, 2))).toEqual(before.days);
    expect(during.days.some((entry) => entry.date === addDays(day, 1))).toBe(true);
    expect(during.pauses.map((pause) => [pause.from, pause.to])).toEqual([[day, null]]);
  });

  it('counts no day of a pause towards a muscle being overdue (K3)', async () => {
    await setUpDevice(3);
    // Three workouts, each a little better: the chest rises.
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(START, 2), [['ex_bench_press', 60, 9]]);
    const last = addDays(START, 4);
    await logWorkout(last, [['ex_bench_press', 60, 10]]);
    const day = addDays(last, 4);
    freezeAt(day);
    const reference = addDays(last, 23);
    const chest = async () =>
      (await loadGymOverview(reference)).status.muscles.find((entry) => entry.muscle === 'chest')!;
    expect(await chest()).toMatchObject({ lastTrained: last, idleDays: 23, state: 'overdue', tenths: null });

    // Switched on that day, the pause runs to the day it is read for:
    // twenty days of it, and only the three before it count.
    await switchPauseOn('today', day);
    expect(await chest()).toMatchObject({ lastTrained: last, idleDays: 3, state: 'rising', fade: 0 });

    // Switched off eleven days later, the days from then on count again: the
    // next load says so, and there was nothing to recalculate.
    const back = addDays(day, 11);
    freezeAt(back);
    await switchPauseOff(back);
    expect((await pausePeriodsRepository.getAll()).map((pause) => [pause.from, pause.to])).toEqual([[day, addDays(day, 10)]]);
    expect(await chest()).toMatchObject({ idleDays: 12, state: 'rising', fade: 0.5 });
  });

  it('keeps a week with a pause out of the streak: no break, and no gain (K4)', async () => {
    // Set up on a Monday with a target of three: a week is held from two.
    await setUpDevice(3);
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(START, 2), [['ex_bench_press', 60, 8]]);
    const wednesday = addDays(START, 2);
    const nextMonday = addDays(START, 7);
    const mondayAfter = addDays(START, 14);
    const sunday = addDays(START, 20);

    // Without a pause the empty week in between ends the streak.
    await logWorkout(mondayAfter, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(mondayAfter, 2), [['ex_bench_press', 60, 8]]);
    const broken = await loadWeekStreak(sunday);
    expect(broken.weeks.map((week) => [week.trainings, week.standing, week.paused, week.breaks])).toEqual([
      [2, 'held', false, false],
      [0, 'open', false, true],
      [2, 'held', false, false],
    ]);
    expect(broken.current).toBe(1);

    // The same weeks, the empty one a pause — switched on on its Monday
    // and off on the Monday after: it joins the two held weeks.
    await closeDatabase();
    await deleteDatabase();
    freezeAt(START);
    await setUpDevice(3);
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(wednesday, [['ex_bench_press', 60, 8]]);
    freezeAt(nextMonday);
    await switchPauseOn('today', nextMonday);
    freezeAt(mondayAfter);
    await switchPauseOff(mondayAfter);
    await logWorkout(mondayAfter, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(mondayAfter, 2), [['ex_bench_press', 60, 8]]);
    const kept = await loadWeekStreak(sunday);
    expect(kept.weeks.map((week) => [week.trainings, week.standing, week.paused, week.breaks])).toEqual([
      [2, 'held', false, false],
      [0, 'open', true, false],
      [2, 'held', false, false],
    ]);
    expect(kept.current).toBe(2);
    expect(kept.fullWeeks).toBe(0);
  });

  it('keeps last week out of the streak when the pause is switched on for it afterwards (O10a)', async () => {
    await setUpDevice(3);
    await logWorkout(START, [['ex_bench_press', 60, 8]]);
    await logWorkout(addDays(START, 2), [['ex_bench_press', 60, 8]]);
    // Nothing in the week after. On the Wednesday of the third week the
    // streak is broken — until the pause is switched on for last week.
    const wednesday = addDays(START, 16);
    freezeAt(wednesday);
    await logWorkout(wednesday, [['ex_bench_press', 60, 8]]);
    expect((await loadWeekStreak(wednesday)).weeks.map((week) => week.breaks)).toEqual([false, true, false]);
    expect((await loadWeekStreak(wednesday)).current).toBe(0);

    await switchPauseOn('lastWeek', wednesday);
    const kept = await loadWeekStreak(wednesday);
    expect(kept.weeks.map((week) => [week.standing, week.paused, week.breaks])).toEqual([
      ['held', false, false],
      ['open', true, false],
      ['open', true, false],
    ]);
    // The held week still counts; the paused weeks are neither a break nor a gain.
    expect(kept.current).toBe(1);
    // Nothing but the pause itself was stored.
    expect((await pausePeriodsRepository.getAll()).map((pause) => [pause.from, pause.to])).toEqual([[addDays(START, 7), null]]);
  });
});
