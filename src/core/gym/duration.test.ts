import { describe, expect, it } from 'vitest';
import { GYM_DURATION } from '../config/constants';
import type { DateKey } from '../dates';
import { workoutMinutes } from './duration';

/**
 * How long a workout took (D238, D241): the sittings of its own day.
 *
 * Every stamp is written in local time, as a device writes it — the rule
 * asks which local day a sitting began on.
 */

const MONDAY: DateKey = '2026-11-16';
const at = (day: number, hour: number, minute = 0): string => new Date(2026, 10, day, hour, minute).toISOString();

describe('a workout done in one go', () => {
  it('lasts from its first set to its last', () => {
    expect(workoutMinutes([at(16, 18, 0), at(16, 18, 20), at(16, 19, 0)], MONDAY)).toBe(60);
  });

  it('does not depend on the order its sets are handed over in', () => {
    expect(workoutMinutes([at(16, 19, 0), at(16, 18, 0), at(16, 18, 20)], MONDAY)).toBe(60);
  });

  it('is a minute at least once two sets stand apart', () => {
    const first = new Date(2026, 10, 16, 18, 0, 0).toISOString();
    const second = new Date(2026, 10, 16, 18, 0, 10).toISOString();
    expect(workoutMinutes([first, second], MONDAY)).toBe(1);
  });

  it('counts whole when it runs over midnight: it began on its day', () => {
    expect(workoutMinutes([at(16, 23, 30), at(16, 23, 55), at(17, 0, 30)], MONDAY)).toBe(60);
  });
});

describe('a set that arrives later', () => {
  it('does not stretch the workout over the days between', () => {
    expect(workoutMinutes([at(16, 18, 0), at(16, 19, 0), at(18, 9, 0)], MONDAY)).toBe(60);
  });

  it('adds nothing even where two were typed in a row', () => {
    expect(workoutMinutes([at(16, 18, 0), at(16, 19, 0), at(18, 9, 0), at(18, 9, 2)], MONDAY)).toBe(60);
  });

  it('leaves a workout of one set on its day without a length', () => {
    expect(workoutMinutes([at(16, 18, 0), at(18, 9, 0)], MONDAY)).toBeNull();
    expect(workoutMinutes([at(16, 18, 0), at(18, 9, 0), at(18, 9, 2)], MONDAY)).toBeNull();
  });
});

describe('a pause inside the day', () => {
  it('is left out once it is longer than the gap', () => {
    // A morning of twenty minutes and an evening of forty.
    const stamps = [at(16, 7, 0), at(16, 7, 20), at(16, 18, 0), at(16, 18, 40)];
    expect(workoutMinutes(stamps, MONDAY)).toBe(60);
  });

  it('counts while it is the gap exactly, and no longer beyond it', () => {
    const gap = GYM_DURATION.SITTING_GAP_MINUTES;
    expect(workoutMinutes([at(16, 18, 0), at(16, 18, gap)], MONDAY)).toBe(gap);
    expect(workoutMinutes([at(16, 18, 0), at(16, 18, gap + 1)], MONDAY)).toBeNull();
  });
});

describe('no answer is no number', () => {
  it('has none for no set and for one', () => {
    expect(workoutMinutes([], MONDAY)).toBeNull();
    expect(workoutMinutes([at(16, 18, 0)], MONDAY)).toBeNull();
  });

  it('has none for sets saved in the same instant', () => {
    expect(workoutMinutes([at(16, 18, 0), at(16, 18, 0)], MONDAY)).toBeNull();
  });

  it('has none for a workout written down on another day', () => {
    expect(workoutMinutes([at(18, 9, 0), at(18, 9, 5), at(18, 9, 9)], MONDAY)).toBeNull();
  });

  it('skips a stamp that is no time', () => {
    expect(workoutMinutes(['', at(16, 18, 0), 'gestern', at(16, 18, 30)], MONDAY)).toBe(30);
  });
});
