import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import type { PausePeriodRecord } from '../model';
import {
  chosenBegin,
  coversDate,
  hasPauseBetween,
  isPausedOn,
  pauseBeginDay,
  pauseEndFor,
  pauseFromFor,
  pausedDaysBetween,
  runningPause,
} from './index';

/** A Monday, so nothing here depends on where a week falls. */
const TODAY = '2026-03-02';

const pause = (from: string, to: string | null, id = 'p1'): PausePeriodRecord => ({
  id,
  from,
  to,
  reason: null,
  createdAt: '2026-03-01T09:00:00.000Z',
  updatedAt: '2026-03-01T09:00:00.000Z',
});

describe('which dates a pause covers', () => {
  it('includes both ends', () => {
    const p = pause(TODAY, addDays(TODAY, 6));
    expect(coversDate(p, TODAY)).toBe(true);
    expect(coversDate(p, addDays(TODAY, 6))).toBe(true);
    expect(coversDate(p, addDays(TODAY, -1))).toBe(false);
    expect(coversDate(p, addDays(TODAY, 7))).toBe(false);
  });

  it('treats an open-ended pause as running forever', () => {
    // The schema still permits it so an older file reads back; no product
    // flow creates one, and the reader must not crash on the possibility.
    const p = pause(TODAY, null);
    expect(coversDate(p, addDays(TODAY, 4000))).toBe(true);
  });

  it('says whether any pause covers a day', () => {
    const pauses = [pause(addDays(TODAY, 2), addDays(TODAY, 4), 'a'), pause(addDays(TODAY, 9), addDays(TODAY, 9), 'b')];
    const flags = Array.from({ length: 12 }, (_, index) => isPausedOn(pauses, addDays(TODAY, index)));
    expect(flags).toEqual([false, false, true, true, true, false, false, false, false, true, false, false]);
    expect(isPausedOn([], TODAY)).toBe(false);
  });
});

describe('what the state and the streak read of a pause (K3, K4)', () => {
  const pauses = [pause(addDays(TODAY, 2), addDays(TODAY, 4), 'a'), pause(addDays(TODAY, 9), addDays(TODAY, 9), 'b')];

  it('counts the paused days after one day and up to another', () => {
    expect(pausedDaysBetween(pauses, TODAY, addDays(TODAY, 11))).toBe(4);
    expect(pausedDaysBetween(pauses, TODAY, addDays(TODAY, 3))).toBe(2);
    // The day it counts from is not counted, the day it counts to is.
    expect(pausedDaysBetween(pauses, addDays(TODAY, 2), addDays(TODAY, 4))).toBe(2);
    expect(pausedDaysBetween(pauses, addDays(TODAY, 4), addDays(TODAY, 8))).toBe(0);
    expect(pausedDaysBetween([], TODAY, addDays(TODAY, 30))).toBe(0);
  });

  it('agrees with counting the days one by one', () => {
    for (let until = 0; until <= 14; until += 1) {
      let counted = 0;
      for (let offset = 1; offset <= until; offset += 1) if (isPausedOn(pauses, addDays(TODAY, offset))) counted += 1;
      expect(pausedDaysBetween(pauses, TODAY, addDays(TODAY, until)), `up to day ${until}`).toBe(counted);
    }
  });

  it('counts a day once where two pauses overlap or one lies inside another', () => {
    const overlapping = [pause(addDays(TODAY, 2), addDays(TODAY, 6), 'a'), pause(addDays(TODAY, 4), addDays(TODAY, 8), 'b')];
    expect(pausedDaysBetween(overlapping, TODAY, addDays(TODAY, 20))).toBe(7);
    const nested = [pause(addDays(TODAY, 2), addDays(TODAY, 10), 'a'), pause(addDays(TODAY, 4), addDays(TODAY, 5), 'b')];
    expect(pausedDaysBetween(nested, TODAY, addDays(TODAY, 20))).toBe(9);
  });

  it('lets an open-ended pause reach the day it counts to', () => {
    expect(pausedDaysBetween([pause(addDays(TODAY, 3), null)], TODAY, addDays(TODAY, 10))).toBe(8);
  });

  it('is nought where the second day is not after the first', () => {
    expect(pausedDaysBetween(pauses, addDays(TODAY, 5), addDays(TODAY, 5))).toBe(0);
    expect(pausedDaysBetween(pauses, addDays(TODAY, 5), TODAY)).toBe(0);
  });

  it('says whether a stretch of days holds a day of pause, both ends included', () => {
    expect(hasPauseBetween(pauses, TODAY, addDays(TODAY, 1))).toBe(false);
    expect(hasPauseBetween(pauses, TODAY, addDays(TODAY, 2))).toBe(true);
    expect(hasPauseBetween(pauses, addDays(TODAY, 4), addDays(TODAY, 8))).toBe(true);
    expect(hasPauseBetween(pauses, addDays(TODAY, 5), addDays(TODAY, 8))).toBe(false);
    expect(hasPauseBetween([pause(addDays(TODAY, 3), null)], addDays(TODAY, 50), addDays(TODAY, 56))).toBe(true);
    expect(hasPauseBetween([], TODAY, addDays(TODAY, 6))).toBe(false);
  });
});

describe('the switch (K10, O10)', () => {
  /** A Wednesday. */
  const WEDNESDAY = '2026-03-04';
  const stamped = (from: string, to: string | null, day: string, id = 'p1'): PausePeriodRecord => ({
    ...pause(from, to, id),
    createdAt: `${day}T09:00:00.000Z`,
    updatedAt: `${day}T09:00:00.000Z`,
  });

  it('begins today, or on the Monday of the week before — never earlier', () => {
    expect(pauseBeginDay('today', WEDNESDAY)).toBe(WEDNESDAY);
    expect(pauseBeginDay('lastWeek', WEDNESDAY)).toBe('2026-02-23');
    // On a Monday and on a Sunday the week before is the same rule.
    expect(pauseBeginDay('lastWeek', '2026-03-02')).toBe('2026-02-23');
    expect(pauseBeginDay('lastWeek', '2026-03-08')).toBe('2026-02-23');
  });

  it('never shares a day with a pause that ended inside last week', () => {
    const earlier = [pause('2026-02-16', '2026-02-25', 'old')];
    expect(pauseFromFor('lastWeek', earlier, WEDNESDAY)).toBe('2026-02-26');
    expect(pauseFromFor('today', earlier, WEDNESDAY)).toBe(WEDNESDAY);
    // One that ended before last week is out of reach, and changes nothing.
    expect(pauseFromFor('lastWeek', [pause('2026-02-01', '2026-02-20', 'old')], WEDNESDAY)).toBe('2026-02-23');
  });

  it('runs while it covers today, with an end or without', () => {
    expect(runningPause([pause(WEDNESDAY, null)], WEDNESDAY)?.id).toBe('p1');
    expect(runningPause([pause('2026-02-23', null)], WEDNESDAY)?.id).toBe('p1');
    expect(runningPause([pause('2026-02-23', '2026-03-03')], WEDNESDAY)).toBeNull();
    expect(runningPause([pause('2026-03-05', null)], WEDNESDAY)).toBeNull();
    expect(runningPause([], WEDNESDAY)).toBeNull();
  });

  it('says which beginning was chosen on the day it was switched on, and nothing later', () => {
    expect(chosenBegin(stamped(WEDNESDAY, null, WEDNESDAY), WEDNESDAY)).toBe('today');
    expect(chosenBegin(stamped('2026-02-23', null, WEDNESDAY), WEDNESDAY)).toBe('lastWeek');
    // A day later the days it has covered are lived: the choice is settled.
    expect(chosenBegin(stamped(WEDNESDAY, null, WEDNESDAY), addDays(WEDNESDAY, 1))).toBeNull();
  });

  it('ends with yesterday when it is switched off, and leaves nothing where it began today', () => {
    expect(pauseEndFor(pause('2026-02-23', null), WEDNESDAY)).toBe('2026-03-03');
    expect(pauseEndFor(pause(addDays(WEDNESDAY, -1), null), WEDNESDAY)).toBe('2026-03-03');
    expect(pauseEndFor(pause(WEDNESDAY, null), WEDNESDAY)).toBeNull();
  });

  it('has no upper limit: a pause of a year covers every day of it', () => {
    const long = [pause('2026-01-01', null)];
    expect(pausedDaysBetween(long, '2025-12-31', '2026-12-31')).toBe(365);
    expect(isPausedOn(long, '2026-12-31')).toBe(true);
  });
});
